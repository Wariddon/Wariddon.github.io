//! cargo run --example bandit
//!
//! One agent, no database, no async. Watch epsilon-greedy and UCB1 learn
//! which of three arms pays best, and how much reward each loses while
//! exploring ("regret").

use agent_memory::bandit::{ArmStats, Policy};
use agent_memory::rng::Rng;

fn simulate(policy: Policy, truth: &[f64], steps: usize, seed: u64) -> (Vec<ArmStats>, f64) {
    let mut stats = vec![ArmStats::default(); truth.len()];
    let mut rng = Rng::new(seed);
    let best = truth.iter().cloned().fold(f64::MIN, f64::max);
    let mut regret = 0.0;
    for _ in 0..steps {
        let i = policy.choose(&stats, &mut rng);
        stats[i].pulls += 1;
        if rng.next_f64() < truth[i] {
            stats[i].wins += 1;
        }
        // Expected reward we gave up by not choosing the best arm.
        regret += best - truth[i];
    }
    (stats, regret)
}

fn main() {
    let truth = [0.04, 0.10, 0.22];
    let steps = 5_000;
    for policy in [
        Policy::EpsilonGreedy { epsilon: 0.0 },
        Policy::EpsilonGreedy { epsilon: 0.1 },
        Policy::EpsilonGreedy { epsilon: 0.3 },
        Policy::Ucb1,
    ] {
        let (stats, regret) = simulate(policy, &truth, steps, 7);
        let pulls: Vec<i64> = stats.iter().map(|s| s.pulls).collect();
        let name = format!("{policy:?}");
        println!("{name:<36} pulls per arm {pulls:?}  regret {regret:>6.1}");
    }
}
