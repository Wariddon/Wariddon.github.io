package com.example.bookroom.booking;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Table("bookings")
public record Booking(@Id Long id, Long roomId, String owner, String title,
                      Instant startAt, Instant endAt, Instant cancelledAt) {
}
