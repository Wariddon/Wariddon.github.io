package com.example.bookroom.booking;

import com.example.bookroom.room.RoomRepository;
import io.r2dbc.spi.R2dbcException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ServerWebInputException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
public class BookingService {
    public static final ZoneId BANGKOK = ZoneId.of("Asia/Bangkok");
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookings;
    private final RoomRepository rooms;
    private final BookingEvents events;

    public BookingService(BookingRepository bookings, RoomRepository rooms, BookingEvents events) {
        this.bookings = bookings;
        this.rooms = rooms;
        this.events = events;
    }

    public Flux<Booking> forDay(LocalDate day) {
        Instant from = day.atStartOfDay(BANGKOK).toInstant();
        return bookings.findActiveBetween(from, from.plus(Duration.ofDays(1)));
    }

    // ทุกขั้นเป็น Mono ต่อกัน: ไม่มีบรรทัดไหนรอผลแบบ block
    // ทั้งหมดนี้เป็นแค่ "แผน" จนกว่า WebFlux จะ subscribe ตอนมี request
    public Mono<Booking> create(BookingRequest in) {
        return Mono.just(in)
                .filter(r -> r.endAt().isAfter(r.startAt()))
                .switchIfEmpty(Mono.error(new ServerWebInputException("endAt ต้องหลัง startAt")))
                .filter(r -> Duration.between(r.startAt(), r.endAt()).compareTo(Duration.ofHours(4)) <= 0)
                .switchIfEmpty(Mono.error(new ServerWebInputException("จองได้ไม่เกิน 4 ชั่วโมง")))
                .flatMap(r -> rooms.existsById(r.roomId()))
                .filter(Boolean::booleanValue)
                .switchIfEmpty(Mono.error(new NotFoundException("ห้อง " + in.roomId())))
                .flatMap(ok -> bookings.save(new Booking(null, in.roomId(), in.owner().strip(),
                        in.title().strip(), in.startAt(), in.endAt(), null)))
                // EXCLUDE constraint ปฏิเสธ (SQLSTATE 23P01) → แปลงเป็น error ของเราเอง
                .onErrorMap(BookingService::isOverlap, e -> new SlotTakenException())
                .doOnNext(b -> {
                    log.info("booking created id={} room={}", b.id(), b.roomId());
                    events.publish(new BookingEvent("created", b));
                });
    }

    // @Transactional ใช้กับ Mono/Flux ได้: Spring ผูก transaction ไว้กับ subscription (ใน Reactor Context ไม่ใช่ ThreadLocal)
    @Transactional
    public Mono<Void> cancel(long id) {
        return bookings.cancel(id)
                .filter(n -> n > 0)
                .switchIfEmpty(Mono.error(new NotFoundException("การจอง " + id)))
                .then(bookings.findById(id))
                .doOnNext(b -> events.publish(new BookingEvent("cancelled", b)))
                .then();
    }

    static boolean isOverlap(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof R2dbcException r && "23P01".equals(r.getSqlState())) {
                return true;
            }
        }
        return false;
    }
}
