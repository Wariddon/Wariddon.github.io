package com.example.bookroom.room;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {
    private final RoomRepository rooms;

    public RoomController(RoomRepository rooms) {
        this.rooms = rooms;
    }

    // คืน Flux ทั้งก้อน: Spring subscribe เอง แล้วเขียนเป็น JSON array เมื่อครบ
    @GetMapping
    public Flux<Room> list() {
        return rooms.findAll();
    }
}
