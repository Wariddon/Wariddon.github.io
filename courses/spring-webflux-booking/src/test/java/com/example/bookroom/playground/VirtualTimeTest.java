package com.example.bookroom.playground;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;
import reactor.util.retry.Retry;

// บทที่ 11: ทดสอบโค้ดที่รอนาน ๆ (retry ทุก 10 นาที) ได้ในเสี้ยววินาทีด้วยเวลาเสมือน
class VirtualTimeTest {
    @Test
    void retryEveryTenMinutesInstantly() {
        AtomicInteger attempts = new AtomicInteger();
        long t0 = System.nanoTime();
        StepVerifier.withVirtualTime(() -> Mono.fromCallable(() -> {
                            if (attempts.incrementAndGet() < 3) {
                                throw new IllegalStateException("ยังไม่พร้อม");
                            }
                            return "สำเร็จรอบที่ " + attempts.get();
                        })
                        .retryWhen(Retry.fixedDelay(5, Duration.ofMinutes(10))))
                .expectSubscription()
                .expectNoEvent(Duration.ofMinutes(10)) // 10 นาทีแรกต้องเงียบ
                .thenAwait(Duration.ofMinutes(10))
                .expectNext("สำเร็จรอบที่ 3")
                .verifyComplete();
        System.out.printf("  เวลาเสมือน 20 นาที ใช้เวลาจริง %d ms%n", (System.nanoTime() - t0) / 1_000_000);
    }
}
