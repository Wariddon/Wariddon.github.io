package com.example.bookroom.booking;

public class NotFoundException extends RuntimeException {
    public NotFoundException(String what) {
        super("ไม่พบ" + what);
    }
}
