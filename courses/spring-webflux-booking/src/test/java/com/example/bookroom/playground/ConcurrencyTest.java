package com.example.bookroom.playground;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

// บทที่ 3: flatMap / concatMap / flatMapSequential ต่างกันที่ "ลำดับ" และ "ทำพร้อมกันกี่ตัว"
class ConcurrencyTest {
    // จำลองเรียก API ภายนอก: ห้อง 1 ช้า 300ms, ห้อง 2 เร็ว 100ms, ห้อง 3 ปานกลาง 200ms
    static final Map<Integer, Long> LATENCY = Map.of(1, 300L, 2, 100L, 3, 200L);

    static Mono<String> fetch(int room) {
        return Mono.delay(Duration.ofMillis(LATENCY.get(room))).thenReturn("room-" + room);
    }

    // วัด 3 รอบเอาค่าน้อยสุด: รอบแรกมีเวลาโหลดคลาส/JIT ปนอยู่
    static void run(String name, Function<Flux<Integer>, Flux<String>> op) {
        long best = Long.MAX_VALUE;
        List<String> out = null;
        for (int i = 0; i < 3; i++) {
            long t0 = System.nanoTime();
            out = op.apply(Flux.just(1, 2, 3)).collectList().block();
            best = Math.min(best, (System.nanoTime() - t0) / 1_000_000);
        }
        System.out.printf("%-26s %-28s %4d ms%n", name, out, best);
    }

    @Test
    void compare() {
        fetch(1).block(); // อุ่นเครื่อง scheduler ไม่ให้นับเวลาเริ่มต้นครั้งแรก
        run("flatMap", f -> f.flatMap(ConcurrencyTest::fetch));
        run("concatMap", f -> f.concatMap(ConcurrencyTest::fetch));
        run("flatMapSequential", f -> f.flatMapSequential(ConcurrencyTest::fetch));
        run("flatMap(concurrency = 2)", f -> f.flatMap(ConcurrencyTest::fetch, 2));
        run("Mono.zip (3 งานต่างชนิด)", f -> Mono.zip(fetch(1), fetch(2), fetch(3))
                .flatMapMany(t -> Flux.just(t.getT1(), t.getT2(), t.getT3())));
    }
}
