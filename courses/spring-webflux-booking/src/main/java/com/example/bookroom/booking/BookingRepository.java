package com.example.bookroom.booking;

import java.time.Instant;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface BookingRepository extends ReactiveCrudRepository<Booking, Long> {

    // การจองที่ยังไม่ยกเลิกและทับช่วง [from, to)
    @Query("""
        SELECT * FROM bookings
        WHERE cancelled_at IS NULL AND start_at < :to AND end_at > :from
        ORDER BY room_id, start_at""")
    Flux<Booking> findActiveBetween(Instant from, Instant to);

    @Query("""
        SELECT * FROM bookings
        WHERE room_id = :roomId AND cancelled_at IS NULL AND start_at < :to AND end_at > :from
        ORDER BY start_at""")
    Flux<Booking> findActiveForRoom(Long roomId, Instant from, Instant to);

    // ไม่ลบแถว แค่ประทับเวลายกเลิก: คืนจำนวนแถวที่เปลี่ยน (0 = ไม่มี หรือยกเลิกไปแล้ว)
    @Modifying
    @Query("UPDATE bookings SET cancelled_at = now() WHERE id = :id AND cancelled_at IS NULL")
    Mono<Integer> cancel(Long id);
}
