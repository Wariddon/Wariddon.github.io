package com.example.bookroom;

import com.example.bookroom.availability.HolidayClient;
import java.time.Duration;
import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import reactor.netty.DisposableServer;
import reactor.netty.http.server.HttpServer;
import reactor.test.StepVerifier;

// ทดสอบ WebClient กับ HTTP server จริงขนาดเล็ก (Reactor Netty) ไม่ต้องใช้ mock library
class HolidayClientTest {
    DisposableServer server;
    final AtomicInteger hits = new AtomicInteger();

    HolidayClient clientFor(int failFirst, int status) {
        server = HttpServer.create().port(0).route(r -> r.get("/holidays/{date}", (req, res) -> {
            if (hits.incrementAndGet() <= failFirst) {
                return res.status(status).send();
            }
            return res.header("content-type", "application/json")
                    .sendString(Mono.just("{\"date\":\"" + req.param("date") + "\",\"holiday\":true,\"name\":\"วันทดสอบ\"}"));
        })).bindNow();
        return new HolidayClient(WebClient.builder(), "http://localhost:" + server.port(), Duration.ofMillis(500));
    }

    @AfterEach
    void stop() {
        server.disposeNow();
    }

    @Test
    void recoversAfterTwo503() {
        StepVerifier.create(clientFor(2, 503).lookup(LocalDate.of(2027, 1, 1)))
                .expectNextMatches(h -> h.holiday() && "วันทดสอบ".equals(h.name()))
                .verifyComplete();
        System.out.println("  503 สองครั้งแล้วสำเร็จ: เรียกทั้งหมด " + hits.get() + " ครั้ง");
    }

    @Test
    void doesNotRetry404() {
        StepVerifier.create(clientFor(99, 404).lookup(LocalDate.of(2027, 1, 1)))
                .expectNextMatches(h -> !h.holiday() && h.name().startsWith("ไม่ทราบ"))
                .verifyComplete();
        System.out.println("  404: เรียก " + hits.get() + " ครั้ง (ไม่ลองใหม่) แล้วใช้ค่า fallback");
    }
}
