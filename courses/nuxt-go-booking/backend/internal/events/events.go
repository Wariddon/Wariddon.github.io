// Package events คือรูปแบบข้อความที่ BookRoom ส่งผ่าน Kafka และการต่อ Kafka จาก env
package events

import (
	"encoding/json"
	"time"
)

const (
	BookingCreated   = "booking.created"
	BookingCancelled = "booking.cancelled"
)

// Event คือ "ซอง" ที่ห่อข้อมูลทุก event: consumer อ่าน type/version ก่อนตัดสินใจว่าจะแปลง data อย่างไร
// เพิ่ม field ใหม่ใน data ได้โดยไม่ต้องเปลี่ยน version (consumer เก่าไม่สนใจ field ที่ไม่รู้จัก)
// เปลี่ยนความหมายหรือลบ field = version ใหม่
type Event struct {
	ID         string          `json:"id"` // uuid จาก outbox: ใช้กันประมวลผลซ้ำ
	Type       string          `json:"type"`
	Version    int             `json:"version"`
	OccurredAt time.Time       `json:"occurredAt"`
	Data       json.RawMessage `json:"data"`
}

// Booking คือ data ของ booking.created และ booking.cancelled (version 1)
type Booking struct {
	BookingID int64     `json:"bookingId"`
	RoomID    int       `json:"roomId"`
	RoomName  string    `json:"roomName"`
	UserID    int64     `json:"userId"`
	OwnerName string    `json:"ownerName"`
	Title     string    `json:"title"`
	Start     time.Time `json:"start"`
	End       time.Time `json:"end"`
}
