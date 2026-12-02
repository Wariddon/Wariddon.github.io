//! ScyllaDB implementation of the shared memory.
//!
//! Data model (see schema.cql):
//!   one row per (context, arm), and that row is its own partition.
//!   pulls and wins are COUNTER columns, so agents add to them with
//!   `SET pulls = pulls + 1` instead of read-modify-write.

use std::time::Duration;

use scylla::client::session::Session;
use scylla::client::session_builder::SessionBuilder;
use scylla::statement::Consistency;
use scylla::statement::prepared::PreparedStatement;
use scylla::value::Counter;

use crate::bandit::ArmStats;
use crate::store::{Error, MemoryStore};

const SCHEMA: &[&str] = &[
    // Counter tables need a vNode keyspace on ScyllaDB 2025.x, where
    // tablets (the default) do not support counters yet.
    "CREATE KEYSPACE IF NOT EXISTS agent_memory \
     WITH replication = {'class': 'NetworkTopologyStrategy', 'replication_factor': 1} \
     AND tablets = {'enabled': false}",
    "CREATE TABLE IF NOT EXISTS agent_memory.arm_stats ( \
        context text, \
        arm     text, \
        pulls   counter, \
        wins    counter, \
        PRIMARY KEY ((context, arm)) \
     )",
];

pub struct ScyllaStore {
    session: Session,
    load_one: PreparedStatement,
    record_one: PreparedStatement,
}

impl ScyllaStore {
    pub async fn connect(uri: &str) -> Result<Self, Error> {
        let session = SessionBuilder::new()
            .known_node(uri)
            .connection_timeout(Duration::from_secs(5))
            .build()
            .await?;

        for cql in SCHEMA {
            session.query_unpaged(*cql, &[]).await?;
        }
        // Wait until every node agrees on the new schema before preparing.
        session.await_schema_agreement().await?;

        // Prepared once, executed many times: the driver learns the partition
        // key, so it can route each request straight to a replica that owns it
        // (token-aware) and to the right CPU shard on that node (shard-aware).
        let mut load_one = session
            .prepare("SELECT pulls, wins FROM agent_memory.arm_stats WHERE context = ? AND arm = ?")
            .await?;
        load_one.set_consistency(Consistency::LocalOne);
        // Reading is safe to repeat, so the driver may retry it or send a
        // speculative second request if the first replica is slow.
        load_one.set_is_idempotent(true);

        let mut record_one = session
            .prepare(
                "UPDATE agent_memory.arm_stats SET pulls = pulls + 1, wins = wins + ? \
                 WHERE context = ? AND arm = ?",
            )
            .await?;
        record_one.set_consistency(Consistency::LocalOne);
        // Counter increments are NOT idempotent: replaying one after a timeout
        // can count the same decision twice. Keep the driver from retrying it.
        record_one.set_is_idempotent(false);

        Ok(Self { session, load_one, record_one })
    }

    async fn load_arm(&self, context: &str, arm: &str) -> Result<ArmStats, Error> {
        let rows = self
            .session
            .execute_unpaged(&self.load_one, (context, arm))
            .await?
            .into_rows_result()?;
        // A counter row that was never incremented does not exist at all.
        let row = rows.maybe_first_row::<(Option<Counter>, Option<Counter>)>()?;
        Ok(match row {
            Some((pulls, wins)) => ArmStats {
                pulls: pulls.map_or(0, |c| c.0),
                wins: wins.map_or(0, |c| c.0),
            },
            None => ArmStats::default(),
        })
    }
}

impl MemoryStore for ScyllaStore {
    async fn load(&self, context: &str, arms: &[String]) -> Result<Vec<ArmStats>, Error> {
        // One single-partition read per arm, issued concurrently.
        // Total latency is roughly the slowest of the reads, not the sum.
        // (tokio::spawn would need 'static data, so the reads run in this task.)
        let futures = arms.iter().map(|arm| self.load_arm(context, arm));
        let mut out = Vec::with_capacity(arms.len());
        for result in join_all(futures).await {
            out.push(result?);
        }
        Ok(out)
    }

    async fn record(&self, context: &str, arm: &str, won: bool) -> Result<(), Error> {
        self.session
            .execute_unpaged(&self.record_one, (Counter(i64::from(won)), context, arm))
            .await?;
        Ok(())
    }
}

/// Minimal `join_all` so the course does not need the `futures` crate:
/// polls every future in the same task and returns results in input order.
async fn join_all<F: std::future::Future>(futures: impl IntoIterator<Item = F>) -> Vec<F::Output> {
    use std::pin::Pin;
    use std::task::Poll;

    let mut pending: Vec<Pin<Box<F>>> = futures.into_iter().map(Box::pin).collect();
    let mut results: Vec<Option<F::Output>> = pending.iter().map(|_| None).collect();
    std::future::poll_fn(|cx| {
        let mut all_done = true;
        for (i, fut) in pending.iter_mut().enumerate() {
            if results[i].is_none() {
                match fut.as_mut().poll(cx) {
                    Poll::Ready(v) => results[i] = Some(v),
                    Poll::Pending => all_done = false,
                }
            }
        }
        if all_done { Poll::Ready(()) } else { Poll::Pending }
    })
    .await;
    results.into_iter().map(|r| r.expect("all futures completed")).collect()
}
