//! The shared memory every agent reads from and writes to.
//!
//! Agents only know this trait. The same agent code runs against
//! `InMemoryStore` (tests, first runs) and `ScyllaStore` (real database).

use std::collections::HashMap;
use std::future::Future;
use std::sync::Mutex;

use crate::bandit::ArmStats;

pub type Error = Box<dyn std::error::Error + Send + Sync>;

pub trait MemoryStore: Send + Sync + 'static {
    /// Read the counters of every arm for one context, in the same order as `arms`.
    /// Arms that were never written return zero counters.
    fn load(
        &self,
        context: &str,
        arms: &[String],
    ) -> impl Future<Output = Result<Vec<ArmStats>, Error>> + Send;

    /// Add one pull, and one win if `won`, to a single arm.
    /// This is an increment, not "read then write the new total":
    /// two agents recording at the same time must both be counted.
    fn record(
        &self,
        context: &str,
        arm: &str,
        won: bool,
    ) -> impl Future<Output = Result<(), Error>> + Send;
}

/// Process-local store. One mutex is fine here because the critical section
/// is a few nanoseconds and never holds the lock across an `.await`.
#[derive(Default)]
pub struct InMemoryStore {
    counters: Mutex<HashMap<(String, String), ArmStats>>,
}

impl InMemoryStore {
    pub fn new() -> Self {
        Self::default()
    }
}

impl MemoryStore for InMemoryStore {
    async fn load(&self, context: &str, arms: &[String]) -> Result<Vec<ArmStats>, Error> {
        let map = self.counters.lock().expect("store mutex poisoned");
        Ok(arms
            .iter()
            .map(|arm| {
                map.get(&(context.to_string(), arm.clone()))
                    .copied()
                    .unwrap_or_default()
            })
            .collect())
    }

    async fn record(&self, context: &str, arm: &str, won: bool) -> Result<(), Error> {
        let mut map = self.counters.lock().expect("store mutex poisoned");
        let entry = map
            .entry((context.to_string(), arm.to_string()))
            .or_default();
        entry.pulls += 1;
        entry.wins += i64::from(won);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;

    #[tokio::test]
    async fn unknown_arm_reads_as_zero() {
        let store = InMemoryStore::new();
        let stats = store.load("morning", &["sms".into()]).await.unwrap();
        assert_eq!(stats, vec![ArmStats::default()]);
    }

    #[tokio::test(flavor = "multi_thread", worker_threads = 4)]
    async fn concurrent_increments_are_not_lost() {
        let store = Arc::new(InMemoryStore::new());
        let mut tasks = tokio::task::JoinSet::new();
        for i in 0..100 {
            let store = Arc::clone(&store);
            tasks.spawn(async move { store.record("ctx", "push", i % 2 == 0).await });
        }
        while let Some(done) = tasks.join_next().await {
            done.unwrap().unwrap();
        }
        let stats = store.load("ctx", &["push".into()]).await.unwrap();
        assert_eq!(stats[0], ArmStats { pulls: 100, wins: 50 });
    }
}
