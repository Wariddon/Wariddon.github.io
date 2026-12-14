package com.example.bookroom.playground;

import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.scheduler.Schedulers;

// บทที่ 7: publishOn เปลี่ยน thread ของ "operator ที่อยู่หลังมัน", subscribeOn เปลี่ยน thread ของ "ต้นทาง"
class SchedulersTest {
    static void at(String step, Object v) {
        System.out.printf("  %-10s %-4s %s%n", step, v, Thread.currentThread().getName());
    }

    @Test
    void publishOnVsSubscribeOn() {
        System.out.println("== ไม่มี scheduler: ทุกขั้นรันบน thread ที่ subscribe (main)");
        Flux.just(1).doOnNext(v -> at("source", v)).map(v -> v * 2).doOnNext(v -> at("map", v)).blockLast();

        System.out.println("== publishOn(parallel) ตรงกลาง");
        Flux.just(1).doOnNext(v -> at("source", v))
                .publishOn(Schedulers.parallel())
                .map(v -> v * 2).doOnNext(v -> at("map", v)).blockLast();

        System.out.println("== subscribeOn(boundedElastic) จะวางตรงไหนก็มีผลกับต้นทาง");
        Flux.just(1).doOnNext(v -> at("source", v))
                .map(v -> v * 2).doOnNext(v -> at("map", v))
                .subscribeOn(Schedulers.boundedElastic()).blockLast();
    }
}
