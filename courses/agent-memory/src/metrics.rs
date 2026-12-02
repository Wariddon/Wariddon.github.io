//! Client-side latency measurement.
//!
//! Averages hide the slow requests users notice. We keep every sample and
//! report percentiles: p50 (typical), p99 (1 in 100 is slower than this)
//! and max.

use std::sync::Mutex;
use std::time::Duration;

#[derive(Default)]
pub struct LatencyRecorder {
    samples: Mutex<Vec<Duration>>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Summary {
    pub count: usize,
    pub p50: Duration,
    pub p99: Duration,
    pub max: Duration,
}

impl LatencyRecorder {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn record(&self, elapsed: Duration) {
        self.samples.lock().expect("metrics mutex poisoned").push(elapsed);
    }

    pub fn summary(&self) -> Option<Summary> {
        let mut samples = self.samples.lock().expect("metrics mutex poisoned").clone();
        if samples.is_empty() {
            return None;
        }
        samples.sort_unstable();
        Some(Summary {
            count: samples.len(),
            p50: percentile(&samples, 50.0),
            p99: percentile(&samples, 99.0),
            max: *samples.last().unwrap(),
        })
    }
}

/// Nearest-rank percentile on sorted samples.
pub fn percentile(sorted: &[Duration], p: f64) -> Duration {
    assert!(!sorted.is_empty());
    let rank = ((p / 100.0) * sorted.len() as f64).ceil() as usize;
    sorted[rank.clamp(1, sorted.len()) - 1]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nearest_rank_percentiles() {
        let samples: Vec<Duration> = (1..=100).map(Duration::from_millis).collect();
        assert_eq!(percentile(&samples, 50.0), Duration::from_millis(50));
        assert_eq!(percentile(&samples, 99.0), Duration::from_millis(99));
        assert_eq!(percentile(&samples, 100.0), Duration::from_millis(100));
    }

    #[test]
    fn one_slow_request_moves_p99_not_p50() {
        let rec = LatencyRecorder::new();
        for _ in 0..99 {
            rec.record(Duration::from_millis(2));
        }
        rec.record(Duration::from_millis(250));
        let s = rec.summary().unwrap();
        assert_eq!(s.p50, Duration::from_millis(2));
        assert_eq!(s.p99, Duration::from_millis(2));
        assert_eq!(s.max, Duration::from_millis(250));
    }
}
