package com.example.bookroom.availability;

import com.example.bookroom.booking.Booking;
import com.example.bookroom.booking.BookingRepository;
import com.example.bookroom.booking.BookingService;
import com.example.bookroom.booking.NotFoundException;
import com.example.bookroom.room.RoomRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
public class AvailabilityController {
    private final RoomRepository rooms;
    private final BookingRepository bookings;
    private final HolidayClient holidays;

    public AvailabilityController(RoomRepository rooms, BookingRepository bookings, HolidayClient holidays) {
        this.rooms = rooms;
        this.bookings = bookings;
        this.holidays = holidays;
    }

    public record Slot(LocalTime start, LocalTime end, boolean free) {
    }

    public record Availability(long roomId, String room, LocalDate date, HolidayClient.Holiday holiday, List<Slot> slots) {
    }

    // สามงานที่ไม่ขึ้นต่อกัน (ห้อง, การจอง, วันหยุด) ยิงพร้อมกันด้วย Mono.zip: เวลารวม ≈ งานที่ช้าที่สุด ไม่ใช่ผลบวก
    @GetMapping("/api/rooms/{id}/availability")
    public Mono<Availability> availability(@PathVariable long id,
                                           @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        Instant from = date.atStartOfDay(BookingService.BANGKOK).toInstant();
        return Mono.zip(
                        rooms.findById(id).switchIfEmpty(Mono.error(new NotFoundException("ห้อง " + id))),
                        bookings.findActiveForRoom(id, from, from.plusSeconds(86_400)).collectList(),
                        holidays.lookup(date))
                .map(t -> new Availability(id, t.getT1().name(), date, t.getT3(), slots(date, t.getT2())));
    }

    // ช่องละ 1 ชั่วโมง 08:00–18:00 ช่องไหนทับการจอง = ไม่ว่าง
    static List<Slot> slots(LocalDate date, List<Booking> booked) {
        List<Slot> out = new ArrayList<>();
        for (int h = 8; h < 18; h++) {
            Instant s = date.atTime(h, 0).atZone(BookingService.BANGKOK).toInstant();
            Instant e = s.plusSeconds(3600);
            boolean taken = booked.stream().anyMatch(b -> b.startAt().isBefore(e) && b.endAt().isAfter(s));
            out.add(new Slot(LocalTime.of(h, 0), LocalTime.of(h + 1, 0), !taken));
        }
        return out;
    }
}
