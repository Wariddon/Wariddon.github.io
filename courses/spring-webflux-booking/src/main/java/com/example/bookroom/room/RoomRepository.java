package com.example.bookroom.room;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;

// ReactiveCrudRepository: findAll() คืน Flux<Room>, findById() คืน Mono<Room> ไม่มีเมธอดไหน block
public interface RoomRepository extends ReactiveCrudRepository<Room, Long> {
}
