package com.example.bookroom;

import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.WebTestClient;

// เทสต์ทั้งระบบ: เปิดแอปจริงบนพอร์ตสุ่ม ต่อ PostgreSQL จริง (ต้องรัน container ตาม README ก่อน)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
class BookingApiTest {
    @Autowired
    WebTestClient web;

    // ช่วงเวลาสุ่มตามเวลาที่รัน (ปี 2030+) ไม่ชนกับข้อมูลเดิมในฐานข้อมูล
    final Instant start = Instant.parse("2030-01-01T00:00:00Z").plusSeconds((System.currentTimeMillis() / 1000 % 1_000_000) * 3600);

    Map<String, Object> booking(long roomId, Instant s, Instant e) {
        return Map.of("roomId", roomId, "owner", "เทสต์", "title", "ประชุมเทสต์", "startAt", s.toString(), "endAt", e.toString());
    }

    @Test
    void createThenOverlapIsConflict() {
        web.post().uri("/api/bookings").bodyValue(booking(1, start, start.plusSeconds(3600)))
                .exchange()
                .expectStatus().isCreated()
                .expectBody().jsonPath("$.id").isNumber().jsonPath("$.owner").isEqualTo("เทสต์");

        web.post().uri("/api/bookings").bodyValue(booking(1, start.plusSeconds(1800), start.plusSeconds(5400)))
                .exchange()
                .expectStatus().isEqualTo(409)
                .expectHeader().contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .expectBody().jsonPath("$.title").isEqualTo("Slot already booked");
    }

    @Test
    void backToBackIsAllowed() {
        Instant s = start.plusSeconds(86_400);
        web.post().uri("/api/bookings").bodyValue(booking(2, s, s.plusSeconds(3600))).exchange().expectStatus().isCreated();
        // [start, end): จบ 10:00 กับเริ่ม 10:00 ไม่ทับกัน
        web.post().uri("/api/bookings").bodyValue(booking(2, s.plusSeconds(3600), s.plusSeconds(7200))).exchange().expectStatus().isCreated();
    }

    @Test
    void requestIdComesBack() {
        web.get().uri("/api/rooms").header("X-Request-Id", "test-123")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("X-Request-Id", "test-123")
                .expectBody().jsonPath("$.length()").isEqualTo(3);
    }
}
