package com.example.bookroom.booking;

import jakarta.validation.Valid;
import java.time.Duration;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;
    private final BookingEvents events;

    public BookingController(BookingService service, BookingEvents events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public Flux<Booking> forDay(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.forDay(date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Booking> create(@Valid @RequestBody BookingRequest in) {
        return service.create(in);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> cancel(@PathVariable long id) {
        return service.cancel(id);
    }

    // Server-Sent Events: connection เปิดค้างไว้ ส่ง event ทุกครั้งที่มีการจอง/ยกเลิก
    // ping ทุก 15 วินาทีกัน proxy ตัด connection ที่เงียบนาน
    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<Object>> stream() {
        Flux<ServerSentEvent<Object>> changes = events.stream()
                .map(e -> ServerSentEvent.builder((Object) e.booking()).event(e.type()).build());
        Flux<ServerSentEvent<Object>> pings = Flux.interval(Duration.ofSeconds(15))
                .map(i -> ServerSentEvent.builder().comment("ping").build());
        return Flux.merge(changes, pings);
    }
}
