//! cargo run -- [agents] [steps_per_agent] [policy]
//!   policy: greedy (default) or ucb
//!
//! cargo run --features scylla -- 64 200 ucb
//!   uses ScyllaDB at SCYLLA_URI (default 127.0.0.1:9042)

use std::sync::Arc;
use std::time::Instant;

use agent_memory::agent::{Environment, FleetConfig, Shared, run_fleet};
use agent_memory::bandit::Policy;
use agent_memory::metrics::Summary;
use agent_memory::store::{Error, MemoryStore};

#[tokio::main]
async fn main() -> Result<(), Error> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let mut cfg = FleetConfig::default();
    if let Some(n) = args.first() {
        cfg.agents = n.parse()?;
    }
    if let Some(n) = args.get(1) {
        cfg.steps_per_agent = n.parse()?;
    }
    if args.get(2).map(String::as_str) == Some("ucb") {
        cfg.policy = Policy::Ucb1;
    }

    #[cfg(feature = "scylla")]
    {
        let uri = std::env::var("SCYLLA_URI").unwrap_or_else(|_| "127.0.0.1:9042".into());
        println!("store: ScyllaDB at {uri}");
        let store = agent_memory::scylla_store::ScyllaStore::connect(&uri).await?;
        run(store, cfg).await
    }
    #[cfg(not(feature = "scylla"))]
    {
        println!("store: in-memory (add --features scylla to use ScyllaDB)");
        run(agent_memory::store::InMemoryStore::new(), cfg).await
    }
}

async fn run<S: MemoryStore>(store: S, cfg: FleetConfig) -> Result<(), Error> {
    println!(
        "agents: {}, steps each: {}, policy: {:?}, max in flight: {}",
        cfg.agents, cfg.steps_per_agent, cfg.policy, cfg.max_in_flight
    );
    let shared = Shared::new(store, Environment::notification_demo(), cfg.max_in_flight);

    let started = Instant::now();
    let report = run_fleet(Arc::clone(&shared), cfg).await;
    let elapsed = started.elapsed();

    println!(
        "\n{} decisions in {:.2?} ({:.0}/s), win rate {:.3}, store errors {}",
        report.decisions,
        elapsed,
        report.decisions as f64 / elapsed.as_secs_f64(),
        report.wins as f64 / report.decisions.max(1) as f64,
        report.store_errors
    );

    let env = &shared.env;
    for (ctx, context) in env.contexts.iter().enumerate() {
        println!("\ncontext {context} (true best: {})", env.arms[env.best_arm(ctx)]);
        let stats = shared.store.load(context, &env.arms).await?;
        for (arm, s) in env.arms.iter().zip(&stats) {
            let rate = s.rate().map_or("-".to_string(), |r| format!("{r:.3}"));
            println!("  {arm:<6} pulls {:>6}  wins {:>5}  observed {rate}", s.pulls, s.wins);
        }
    }

    print_latency("load  ", shared.load_latency.summary());
    print_latency("record", shared.record_latency.summary());
    Ok(())
}

fn print_latency(name: &str, summary: Option<Summary>) {
    if let Some(s) = summary {
        println!(
            "{name} latency  n={:<6} p50 {:>9.2?}  p99 {:>9.2?}  max {:>9.2?}",
            s.count, s.p50, s.p99, s.max
        );
    }
}
