package store

import (
	"context"
	"encoding/json"
	"time"

	"github.com/jackc/pgx/v5"
)

// BookingsTopic คือ topic ของ event การจองทั้งหมด
const BookingsTopic = "bookroom.bookings"

// addBookingEvent เขียน event ลง outbox ใน transaction เดียวกับที่แก้ตาราง bookings
// payload สร้างใน SQL จากแถวจริง จึงตรงกับข้อมูลที่ commit เสมอ
// key = room_id: event ของห้องเดียวกัน (จองแล้วยกเลิก) ไปลง partition เดียวกัน ลำดับไม่สลับ
func addBookingEvent(ctx context.Context, tx pgx.Tx, bookingID int64, typ string) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO outbox (topic, key, type, payload)
		SELECT $2, b.room_id::text, $3, jsonb_build_object(
			'bookingId', b.id, 'roomId', b.room_id, 'roomName', r.name,
			'userId', b.user_id, 'ownerName', u.name, 'title', b.title,
			'start', lower(b.during), 'end', upper(b.during))
		FROM bookings b JOIN rooms r ON r.id = b.room_id JOIN users u ON u.id = b.user_id
		WHERE b.id = $1`, bookingID, BookingsTopic, typ)
	return err
}

type OutboxEvent struct {
	ID        int64
	EventID   string
	Topic     string
	Key       string
	Type      string
	Payload   json.RawMessage
	CreatedAt time.Time
}

// PublishOutbox ดึง event ที่ยังไม่ส่งไม่เกิน limit แถว เรียกให้ publish ส่งเข้า Kafka
// แล้วประทับ published_at เฉพาะเมื่อส่งสำเร็จ (Kafka ยืนยันแล้ว) ทั้งหมดใน transaction เดียว
//
// FOR UPDATE SKIP LOCKED: relay หลายตัวรันพร้อมกันได้ แต่ละตัวได้แถวคนละชุด ไม่ส่งซ้ำกันเอง
// ถ้า relay ตายหลัง Kafka รับแล้วแต่ก่อน commit แถวจะถูกส่งอีกรอบ: consumer จึงต้องกันซ้ำด้วย event_id
func (s *Store) PublishOutbox(ctx context.Context, limit int, publish func(context.Context, []OutboxEvent) error) (int, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx)

	rows, err := tx.Query(ctx, `
		SELECT id, event_id::text, topic, key, type, payload, created_at
		FROM outbox WHERE published_at IS NULL
		ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED`, limit)
	if err != nil {
		return 0, err
	}
	evs, err := pgx.CollectRows(rows, pgx.RowToStructByPos[OutboxEvent])
	if err != nil || len(evs) == 0 {
		return 0, err
	}
	if err := publish(ctx, evs); err != nil {
		return 0, err // rollback: แถวยังเป็น NULL รอบหน้าส่งใหม่
	}
	ids := make([]int64, len(evs))
	for i, e := range evs {
		ids[i] = e.ID
	}
	if _, err := tx.Exec(ctx, `UPDATE outbox SET published_at = now() WHERE id = ANY($1)`, ids); err != nil {
		return 0, err
	}
	return len(evs), tx.Commit(ctx)
}

// RecordNotification บันทึกว่า consumer ทำ event นี้แล้ว และสร้างการแจ้งเตือน ใน transaction เดียว
// คืน duplicate=true ถ้าเคยทำ event นี้ไปแล้ว (Kafka ส่งซ้ำ) โดยไม่สร้างการแจ้งเตือนซ้ำ
func (s *Store) RecordNotification(ctx context.Context, consumer, eventID string, userID int64, message string) (duplicate bool, err error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(ctx)
	tag, err := tx.Exec(ctx, `INSERT INTO processed_events (consumer, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, consumer, eventID)
	if err != nil {
		return false, err
	}
	if tag.RowsAffected() == 0 {
		return true, nil
	}
	if _, err := tx.Exec(ctx, `INSERT INTO notifications (user_id, event_id, message) VALUES ($1, $2, $3)`, userID, eventID, message); err != nil {
		return false, err
	}
	return false, tx.Commit(ctx)
}
