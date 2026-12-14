package com.example.bookroom.playground;

import java.time.Duration;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import reactor.blockhound.BlockHound;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;
import reactor.test.StepVerifier;

// บทที่ 7: BlockHound จับการเรียกแบบ blocking บน thread ที่ห้าม block (parallel, event loop ของ Netty)
class BlockHoundTest {
    @BeforeAll
    static void install() {
        BlockHound.install();
    }

    @Test
    void sleepOnParallelThreadIsCaught() {
        Mono<String> bad = Mono.delay(Duration.ofMillis(10)) // ผลออกมาบน thread parallel-*
                .map(i -> {
                    try {
                        Thread.sleep(100); // blocking!
                    } catch (InterruptedException e) {
                        throw new IllegalStateException(e);
                    }
                    return "done";
                });
        StepVerifier.create(bad)
                .expectErrorSatisfies(e -> System.out.println("  จับได้: " + e))
                .verify();
    }

    @Test
    void sameWorkOnBoundedElasticIsAllowed() {
        Mono<String> ok = Mono.delay(Duration.ofMillis(10))
                .publishOn(Schedulers.boundedElastic())
                .map(i -> {
                    try {
                        Thread.sleep(100);
                    } catch (InterruptedException e) {
                        throw new IllegalStateException(e);
                    }
                    return "done on " + Thread.currentThread().getName();
                });
        StepVerifier.create(ok).consumeNextWith(v -> System.out.println("  " + v)).verifyComplete();
    }
}
