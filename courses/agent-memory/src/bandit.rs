//! Online learning with a multi-armed bandit.
//!
//! "Learning" here is not training a neural network. Each arm keeps two
//! counters: how many times it was tried (`pulls`) and how many times it
//! succeeded (`wins`). Every decision reads the counters, every outcome adds
//! to them. That is why counters in the database are enough to share learning
//! between many agents.

use crate::rng::Rng;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct ArmStats {
    pub pulls: i64,
    pub wins: i64,
}

impl ArmStats {
    /// Observed success rate. An arm that was never tried returns `None`
    /// rather than pretending its rate is zero.
    pub fn rate(&self) -> Option<f64> {
        (self.pulls > 0).then(|| self.wins as f64 / self.pulls as f64)
    }
}

#[derive(Debug, Clone, Copy)]
pub enum Policy {
    /// With probability `epsilon` pick a random arm (explore),
    /// otherwise pick the arm with the best observed rate (exploit).
    EpsilonGreedy { epsilon: f64 },
    /// Upper Confidence Bound: rate + bonus for arms with few pulls.
    /// No randomness: uncertainty itself drives exploration.
    Ucb1,
}

impl Policy {
    pub fn choose(&self, stats: &[ArmStats], rng: &mut Rng) -> usize {
        assert!(!stats.is_empty(), "a bandit needs at least one arm");

        // Any arm never tried is tried first, for both policies.
        if let Some(untried) = stats.iter().position(|s| s.pulls == 0) {
            return untried;
        }

        match *self {
            Policy::EpsilonGreedy { epsilon } => {
                if rng.next_f64() < epsilon {
                    rng.below(stats.len())
                } else {
                    best_by(stats, |s| s.rate().unwrap_or(0.0))
                }
            }
            Policy::Ucb1 => {
                let total: i64 = stats.iter().map(|s| s.pulls).sum();
                let ln_total = (total as f64).ln();
                best_by(stats, |s| {
                    let rate = s.rate().unwrap_or(0.0);
                    rate + (2.0 * ln_total / s.pulls as f64).sqrt()
                })
            }
        }
    }
}

/// Index of the arm with the highest score. Ties go to the lowest index so
/// results stay deterministic.
fn best_by(stats: &[ArmStats], score: impl Fn(&ArmStats) -> f64) -> usize {
    let mut best = 0;
    let mut best_score = f64::NEG_INFINITY;
    for (i, s) in stats.iter().enumerate() {
        let value = score(s);
        if value > best_score {
            best = i;
            best_score = value;
        }
    }
    best
}

#[cfg(test)]
mod tests {
    use super::*;

    fn arm(pulls: i64, wins: i64) -> ArmStats {
        ArmStats { pulls, wins }
    }

    #[test]
    fn untried_arm_goes_first() {
        let mut rng = Rng::new(1);
        let stats = [arm(10, 9), arm(0, 0), arm(5, 1)];
        assert_eq!(Policy::Ucb1.choose(&stats, &mut rng), 1);
        assert_eq!(Policy::EpsilonGreedy { epsilon: 0.0 }.choose(&stats, &mut rng), 1);
    }

    #[test]
    fn greedy_without_exploration_picks_best_rate() {
        let mut rng = Rng::new(1);
        let stats = [arm(100, 10), arm(100, 30), arm(100, 20)];
        let policy = Policy::EpsilonGreedy { epsilon: 0.0 };
        assert_eq!(policy.choose(&stats, &mut rng), 1);
    }

    #[test]
    fn ucb_gives_a_rarely_tried_arm_a_chance() {
        let mut rng = Rng::new(1);
        // Arm 0 looks slightly better but arm 1 has been tried only twice.
        let stats = [arm(1000, 520), arm(2, 1)];
        assert_eq!(Policy::Ucb1.choose(&stats, &mut rng), 1);
    }

    #[test]
    fn learns_the_best_arm_in_simulation() {
        let truth = [0.05, 0.12, 0.30];
        let mut stats = [ArmStats::default(); 3];
        let mut rng = Rng::new(42);
        let policy = Policy::EpsilonGreedy { epsilon: 0.1 };
        for _ in 0..5_000 {
            let i = policy.choose(&stats, &mut rng);
            stats[i].pulls += 1;
            if rng.next_f64() < truth[i] {
                stats[i].wins += 1;
            }
        }
        let most_pulled = (0..3).max_by_key(|&i| stats[i].pulls).unwrap();
        assert_eq!(most_pulled, 2, "stats: {stats:?}");
    }
}
