package com.example.bookroom.booking;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

// ตรวจรูปแบบด้วย Bean Validation ก่อนเข้า service (ผิด = 400 อัตโนมัติ)
public record BookingRequest(
        @NotNull Long roomId,
        @NotBlank @Size(max = 40) String owner,
        @NotBlank @Size(max = 120) String title,
        @NotNull Instant startAt,
        @NotNull Instant endAt) {
}
