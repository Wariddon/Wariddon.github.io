package com.example.bookroom.booking;

public class SlotTakenException extends RuntimeException {
    public SlotTakenException() {
        super("ช่วงเวลานี้มีคนจองห้องนี้แล้ว");
    }
}
