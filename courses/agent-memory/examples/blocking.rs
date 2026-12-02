//! cargo run --example blocking
//!
//! Tokio tasks are cooperative: a task gives its worker thread back only at an
//! `.await`. A task that blocks (std::thread::sleep, a CPU-heavy loop, a
//! blocking driver call) stalls every other task on that thread.
//!
//! A "heartbeat" task wants to tick every 10 ms. We measure the largest gap
//! between ticks while another task does 300 ms of blocking work.

use std::time::{Duration, Instant};

fn blocking_work() -> u64 {
    // Stands in for a CPU-heavy model call, file parsing, or a blocking client.
    std::thread::sleep(Duration::from_millis(300));
    42
}

async fn largest_heartbeat_gap(use_spawn_blocking: bool) -> Duration {
    let heartbeat = tokio::spawn(async {
        let mut last = Instant::now();
        let mut worst = Duration::ZERO;
        for _ in 0..40 {
            tokio::time::sleep(Duration::from_millis(10)).await;
            worst = worst.max(last.elapsed());
            last = Instant::now();
        }
        worst
    });

    // Let the heartbeat start ticking first.
    tokio::time::sleep(Duration::from_millis(20)).await;

    let result = if use_spawn_blocking {
        // Runs on Tokio's separate blocking thread pool.
        tokio::task::spawn_blocking(blocking_work).await.unwrap()
    } else {
        // Runs right here, on the async worker thread. Wrong.
        blocking_work()
    };
    assert_eq!(result, 42);

    heartbeat.await.unwrap()
}

// One worker thread makes the effect easy to see. With more threads the stall
// still happens, it just hits whichever tasks share the blocked thread.
#[tokio::main(flavor = "current_thread")]
async fn main() {
    let bad = largest_heartbeat_gap(false).await;
    let good = largest_heartbeat_gap(true).await;
    println!("blocking inside the task : largest gap {bad:?}");
    println!("spawn_blocking           : largest gap {good:?}");
}
