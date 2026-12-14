package com.example.bookroom.web;

import com.example.bookroom.booking.NotFoundException;
import com.example.bookroom.booking.SlotTakenException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// แปลง error ของเราเป็น HTTP status + application/problem+json ที่เดียว controller ไม่ต้อง try/catch
@RestControllerAdvice
public class ErrorHandling {

    @ExceptionHandler(SlotTakenException.class)
    ProblemDetail slotTaken(SlotTakenException e) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
        p.setTitle("Slot already booked");
        return p;
    }

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail notFound(NotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }
}
