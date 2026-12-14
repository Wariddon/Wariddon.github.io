package com.example.bookroom.playground;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.logging.Level;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.publisher.SignalType;
import reactor.core.scheduler.Schedulers;

// บทที่ 4: ผู้รับเป็นคนบอกว่า "ขอเพิ่มอีกกี่ตัว" (request(n)) ผู้ส่งห้ามส่งเกิน
class BackpressureTest {

    @Test
    void limitRateRequestsInBatches() {
        // ดูเฉพาะสัญญาณ request: limitRate(10) ขอทีละ 10 แล้วเติมอีก 8 (75%) เมื่อใช้ไปถึงเกณฑ์
        Flux.range(1, 30)
                .log("source", Level.INFO, SignalType.REQUEST)
                .limitRate(10)
                .blockLast();
    }

    static void slowConsumer(String name, Flux<Long> source) {
        AtomicInteger got = new AtomicInteger();
        try {
            source.publishOn(Schedulers.single(), 16) // buffer ระหว่างสอง thread 16 ช่อง
                    .doOnNext(i -> sleep(5)) // ผู้รับช้า: 5ms ต่อชิ้น
                    .doOnNext(i -> got.incrementAndGet())
                    .take(Duration.ofMillis(500))
                    .blockLast();
            System.out.printf("%-22s ประมวลผลได้ %d ชิ้นใน 500ms ไม่มี error%n", name, got.get());
        } catch (Exception e) {
            System.out.printf("%-22s ประมวลผลได้ %d ชิ้นแล้วล้ม: %s%n", name, got.get(), e.getMessage());
        }
    }

    @Test
    void fastProducerSlowConsumer() {
        // Flux.interval ผลิตตามนาฬิกา (ทุก 1ms) ไม่สนว่าผู้รับขอหรือยัง
        slowConsumer("ไม่มีกลยุทธ์", Flux.interval(Duration.ofMillis(1)));
        AtomicInteger dropped = new AtomicInteger();
        slowConsumer("onBackpressureDrop", Flux.interval(Duration.ofMillis(1)).onBackpressureDrop(i -> dropped.incrementAndGet()));
        System.out.println("  ทิ้งไป " + dropped.get() + " ชิ้น");
        slowConsumer("onBackpressureLatest", Flux.interval(Duration.ofMillis(1)).onBackpressureLatest());
    }

    static void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
