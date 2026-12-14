package com.example.bookroom.playground;

import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

// บทที่ 2: สร้าง (assembly) ≠ รัน (subscription)
class LazinessTest {
    static final AtomicInteger calls = new AtomicInteger();

    static String loadFromDb() {
        System.out.println("  loadFromDb() ถูกเรียกครั้งที่ " + calls.incrementAndGet());
        return "room-1";
    }

    @Test
    void nothingHappensUntilSubscribe() {
        System.out.println("== สร้าง pipeline");
        Flux<Integer> f = Flux.range(1, 3)
                .doOnNext(i -> System.out.println("  map เห็น " + i))
                .map(i -> i * 10);
        System.out.println("== ยังไม่มีอะไรรัน จนกว่าจะ subscribe");
        f.subscribe(v -> System.out.println("  ได้ " + v), e -> {}, () -> System.out.println("  complete"));
    }

    @Test
    void justIsEagerButFromCallableIsLazy() {
        calls.set(0);
        System.out.println("== Mono.just(loadFromDb()) แต่ไม่ subscribe เลย");
        Mono<String> eager = Mono.just(loadFromDb());
        System.out.println("== Mono.fromCallable(LazinessTest::loadFromDb) แต่ไม่ subscribe เลย");
        Mono<String> lazy = Mono.fromCallable(LazinessTest::loadFromDb);
        System.out.println("== subscribe ทั้งสองตัว 2 ครั้ง");
        eager.subscribe(); eager.subscribe();
        lazy.subscribe(); lazy.subscribe();
        System.out.println("รวมเรียกจริง " + calls.get() + " ครั้ง");
    }

    @Test
    void logShowsSignals() {
        Flux.just("A", "B").log("demo").map(String::toLowerCase).subscribe();
    }
}
