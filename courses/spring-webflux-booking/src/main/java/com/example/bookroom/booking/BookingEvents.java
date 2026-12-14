package com.example.bookroom.booking;

import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

// ตัวกลางกระจาย event ไปยังทุกคนที่เปิด stream อยู่ (SSE)
// multicast: ผู้ subscribe หลายคนได้ข้อมูลชุดเดียวกัน, directBestEffort: ใครรับไม่ทัน (backpressure) ข้ามคนนั้นไป ไม่ถ่วงคนอื่น
@Component
public class BookingEvents {
    private final Sinks.Many<BookingEvent> sink = Sinks.many().multicast().directBestEffort();

    public void publish(BookingEvent event) {
        // tryEmitNext ไม่ throw: ถ้าไม่มีใครฟังอยู่ (FAIL_ZERO_SUBSCRIBER) ก็แค่ทิ้งไป
        sink.tryEmitNext(event);
    }

    public Flux<BookingEvent> stream() {
        return sink.asFlux();
    }
}
