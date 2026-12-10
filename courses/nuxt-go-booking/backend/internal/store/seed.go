package store

import (
	"context"
	"log/slog"
	"time"
)

// Seed ใส่ข้อมูลตัวอย่างเมื่อยังไม่มีผู้ใช้เลย (dev/demo เท่านั้น)
// tomorrow10 คือ 10:00 ของวันพรุ่งนี้ตามเวลาไทย ใช้เป็นการจองตัวอย่าง
func (s *Store) Seed(ctx context.Context, passwordHash string, tomorrow10 time.Time, log *slog.Logger) error {
	var n int
	if err := s.pool.QueryRow(ctx, `SELECT count(*) FROM users`).Scan(&n); err != nil || n > 0 {
		return err
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx) // ไม่มีผลถ้า Commit ไปแล้ว

	var somchai int64
	for _, u := range []struct{ email, name, role string }{
		{"admin@bookroom.local", "ผู้ดูแลระบบ", "admin"},
		{"somchai@bookroom.local", "สมชาย", "user"},
		{"suda@bookroom.local", "สุดา", "user"},
	} {
		var id int64
		if err := tx.QueryRow(ctx, `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id`,
			u.email, u.name, passwordHash, u.role).Scan(&id); err != nil {
			return err
		}
		if u.email == "somchai@bookroom.local" {
			somchai = id
		}
	}
	if _, err := tx.Exec(ctx, `INSERT INTO rooms (name, floor, capacity) VALUES
		('ห้องเล็ก A', 'ชั้น 3', 4), ('ห้องกลาง B', 'ชั้น 3', 8), ('ห้องใหญ่ Hall', 'ชั้น 5', 30)`); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO bookings (room_id, user_id, title, during) VALUES (1, $1, 'ประชุมทีมประจำสัปดาห์', tstzrange($2, $3, '[)'))`,
		somchai, tomorrow10, tomorrow10.Add(time.Hour)); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	log.Info("seeded demo data", "users", "admin@, somchai@, suda@bookroom.local", "rooms", 3)
	return nil
}
