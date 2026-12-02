//! Decision loops (agents) that share one memory.
//!
//! Each agent repeats: read counters -> choose an arm -> observe a reward ->
//! add to counters. Agents never talk to each other directly. They learn from
//! each other only through the store.

use std::sync::Arc;
use std::time::{Duration, Instant};

use tokio::sync::Semaphore;
use tokio::task::JoinSet;
use tokio::time::timeout;

use crate::bandit::Policy;
use crate::metrics::LatencyRecorder;
use crate::rng::Rng;
use crate::store::MemoryStore;

/// The hidden world the agents are trying to learn. In production this is
/// real user behaviour; here it is a success probability per (context, arm).
pub struct Environment {
    pub contexts: Vec<String>,
    pub arms: Vec<String>,
    /// truth[context][arm] = probability that choosing `arm` succeeds.
    pub truth: Vec<Vec<f64>>,
}

impl Environment {
    /// A notification example: which channel gets a reply, by time of day.
    pub fn notification_demo() -> Self {
        Self {
            contexts: vec!["morning".into(), "evening".into()],
            arms: vec!["sms".into(), "email".into(), "push".into()],
            truth: vec![vec![0.04, 0.10, 0.22], vec![0.15, 0.03, 0.08]],
        }
    }

    pub fn best_arm(&self, context: usize) -> usize {
        let row = &self.truth[context];
        (0..row.len())
            .max_by(|&a, &b| row[a].total_cmp(&row[b]))
            .expect("at least one arm")
    }
}

#[derive(Clone)]
pub struct FleetConfig {
    pub agents: usize,
    pub steps_per_agent: usize,
    pub policy: Policy,
    /// Upper bound on store calls in flight across all agents (backpressure).
    pub max_in_flight: usize,
    /// Deadline for a single store call. A decision loop must not hang.
    pub call_timeout: Duration,
    pub seed: u64,
}

impl Default for FleetConfig {
    fn default() -> Self {
        Self {
            agents: 64,
            steps_per_agent: 200,
            policy: Policy::EpsilonGreedy { epsilon: 0.1 },
            max_in_flight: 32,
            call_timeout: Duration::from_millis(200),
            seed: 2026,
        }
    }
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct AgentReport {
    pub decisions: u64,
    pub wins: u64,
    pub store_errors: u64,
}

impl AgentReport {
    fn merge(&mut self, other: AgentReport) {
        self.decisions += other.decisions;
        self.wins += other.wins;
        self.store_errors += other.store_errors;
    }
}

pub struct Shared<S> {
    pub store: S,
    pub env: Environment,
    pub limiter: Semaphore,
    pub load_latency: LatencyRecorder,
    pub record_latency: LatencyRecorder,
}

impl<S: MemoryStore> Shared<S> {
    pub fn new(store: S, env: Environment, max_in_flight: usize) -> Arc<Self> {
        Arc::new(Self {
            store,
            env,
            limiter: Semaphore::new(max_in_flight),
            load_latency: LatencyRecorder::new(),
            record_latency: LatencyRecorder::new(),
        })
    }
}

/// One decision loop.
pub async fn run_agent<S: MemoryStore>(
    id: usize,
    shared: Arc<Shared<S>>,
    cfg: FleetConfig,
) -> AgentReport {
    let mut rng = Rng::new(cfg.seed ^ (id as u64).wrapping_mul(0x9E37_79B9));
    let mut report = AgentReport::default();
    let env = &shared.env;

    for _ in 0..cfg.steps_per_agent {
        let ctx = rng.below(env.contexts.len());
        let context = &env.contexts[ctx];

        // 1. Read shared memory. The permit is dropped at the end of the block,
        //    so it is held only while the call is in flight.
        let stats = {
            let _permit = shared.limiter.acquire().await.expect("semaphore closed");
            let started = Instant::now();
            let result = timeout(cfg.call_timeout, shared.store.load(context, &env.arms)).await;
            shared.load_latency.record(started.elapsed());
            match result {
                Ok(Ok(stats)) => stats,
                // Timed out or failed: skip this decision instead of crashing the loop.
                _ => {
                    report.store_errors += 1;
                    continue;
                }
            }
        };

        // 2. Decide. Pure CPU work, microseconds, no await.
        let arm = cfg.policy.choose(&stats, &mut rng);

        // 3. Observe the outcome.
        let won = rng.next_f64() < env.truth[ctx][arm];
        report.decisions += 1;
        report.wins += u64::from(won);

        // 4. Write back as an increment.
        let _permit = shared.limiter.acquire().await.expect("semaphore closed");
        let started = Instant::now();
        let result = timeout(
            cfg.call_timeout,
            shared.store.record(context, &env.arms[arm], won),
        )
        .await;
        shared.record_latency.record(started.elapsed());
        if !matches!(result, Ok(Ok(()))) {
            report.store_errors += 1;
        }
    }
    report
}

/// Start `cfg.agents` loops as Tokio tasks and wait for all of them.
pub async fn run_fleet<S: MemoryStore>(shared: Arc<Shared<S>>, cfg: FleetConfig) -> AgentReport {
    let mut tasks = JoinSet::new();
    for id in 0..cfg.agents {
        tasks.spawn(run_agent(id, Arc::clone(&shared), cfg.clone()));
    }
    let mut total = AgentReport::default();
    while let Some(joined) = tasks.join_next().await {
        // A panic inside one agent surfaces here instead of being silently lost.
        total.merge(joined.expect("agent task panicked"));
    }
    total
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::{Error, InMemoryStore};
    use std::sync::atomic::{AtomicU64, Ordering};

    #[tokio::test(flavor = "multi_thread", worker_threads = 4)]
    async fn fleet_learns_best_arm_per_context() {
        let shared = Shared::new(InMemoryStore::new(), Environment::notification_demo(), 16);
        let cfg = FleetConfig { agents: 32, steps_per_agent: 300, ..FleetConfig::default() };
        let report = run_fleet(Arc::clone(&shared), cfg).await;
        assert_eq!(report.decisions, 32 * 300);
        assert_eq!(report.store_errors, 0);

        for (ctx, name) in shared.env.contexts.iter().enumerate() {
            let stats = shared.store.load(name, &shared.env.arms).await.unwrap();
            let most_pulled = (0..stats.len()).max_by_key(|&i| stats[i].pulls).unwrap();
            assert_eq!(most_pulled, shared.env.best_arm(ctx), "{name}: {stats:?}");
        }
    }

    /// A store whose writes sometimes never answer. Agents must keep going.
    struct FlakyStore {
        inner: InMemoryStore,
        calls: AtomicU64,
    }

    impl MemoryStore for FlakyStore {
        async fn load(&self, c: &str, a: &[String]) -> Result<Vec<crate::bandit::ArmStats>, Error> {
            self.inner.load(c, a).await
        }
        async fn record(&self, c: &str, arm: &str, won: bool) -> Result<(), Error> {
            if self.calls.fetch_add(1, Ordering::Relaxed).is_multiple_of(10) {
                std::future::pending::<()>().await; // hangs forever
            }
            self.inner.record(c, arm, won).await
        }
    }

    #[tokio::test(start_paused = true)]
    async fn hung_calls_hit_the_timeout_and_the_loop_continues() {
        let store = FlakyStore { inner: InMemoryStore::new(), calls: AtomicU64::new(0) };
        let shared = Shared::new(store, Environment::notification_demo(), 4);
        let cfg = FleetConfig { agents: 2, steps_per_agent: 50, ..FleetConfig::default() };
        let report = run_fleet(shared, cfg).await;
        assert_eq!(report.decisions, 100);
        assert_eq!(report.store_errors, 10, "every 10th write hangs and times out");
    }
}
