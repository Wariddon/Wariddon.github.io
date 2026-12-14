package com.example.bookroom.demo;

import java.time.Duration;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

// สำหรับทดลองในคอร์สเท่านั้น: งานที่ใช้เวลา 1 วินาที เขียนได้ 3 แบบ ผลต่างกันมากเมื่อมีคนเรียกพร้อมกัน
@RestController
public class BlockingDemoController {

    @GetMapping("/demo/wait/{mode}")
    public Mono<String> waitOneSecond(@PathVariable String mode) {
        return switch (mode) {
            // ผิด: Thread.sleep บน event loop = thread ของ Netty ทั้งตัวหยุดรับงาน 1 วินาที
            case "blocking" -> Mono.fromCallable(BlockingDemoController::sleep);
            // แก้: ย้ายงาน blocking ไป thread pool ที่มีไว้สำหรับงานแบบนี้ (boundedElastic)
            case "elastic" -> Mono.fromCallable(BlockingDemoController::sleep).subscribeOn(Schedulers.boundedElastic());
            // ดีที่สุด: ใช้ API ที่ไม่ block ตั้งแต่ต้น (timer) ไม่ใช้ thread ระหว่างรอเลย
            case "delay" -> Mono.delay(Duration.ofSeconds(1)).thenReturn("waited");
            default -> Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND));
        };
    }

    private static String sleep() throws InterruptedException {
        Thread.sleep(1000);
        return "slept on " + Thread.currentThread().getName();
    }
}
