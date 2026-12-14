package store

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

type Room struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Floor    string `json:"floor"`
	Capacity int    `json:"capacity"`
}

type Booking struct {
	ID        int64     `json:"id"`
	RoomID    int       `json:"roomId"`
	RoomName  string    `json:"roomName"`
	UserID    int64     `json:"userId"`
	OwnerName string    `json:"ownerName"`
	Title     string    `json:"title"`
	Start     time.Time `json:"start"`
	End       time.Time `json:"end"`
}

func (s *Store) ListRooms(ctx context.Context) ([]Room, error) {
	rows, err := s.pool.Query(ctx, `SELECT id, name, floor, capacity FROM rooms ORDER BY id`)
	if err != nil {
		return nil, err
	}
	// CollectRows + RowToStructByPos: map แต่ละแถวเข้า struct ตามลำดับคอลัมน์
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Room])
}

func (s *Store) CreateRoom(ctx context.Context, name, floor string, capacity int) (Room, error) {
	r := Room{Name: name, Floor: floor, Capacity: capacity}
	err := s.pool.QueryRow(ctx, `INSERT INTO rooms (name, floor, capacity) VALUES ($1, $2, $3) RETURNING id`,
		name, floor, capacity).Scan(&r.ID)
	if pgCode(err) == codeUniqueViolation {
		return Room{}, ErrConflict
	}
	return r, err
}

const bookingSelect = `
	SELECT b.id, b.room_id, r.name, b.user_id, u.name, b.title, lower(b.during), upper(b.during)
	FROM bookings b JOIN rooms r ON r.id = b.room_id JOIN users u ON u.id = b.user_id
	WHERE b.cancelled_at IS NULL`

// CreateBooking ไม่ต้องเช็คก่อนว่าว่างไหม: ใส่เลย แล้วให้ EXCLUDE constraint ตัดสิน
// (เช็คก่อนแล้วค่อยใส่ = race condition: สอง request เช็คผ่านพร้อมกันแล้วใส่ทั้งคู่)
func (s *Store) CreateBooking(ctx context.Context, roomID int, userID int64, title string, start, end time.Time) (Booking, error) {
	// การจองกับ event อยู่ใน transaction เดียว: สำเร็จพร้อมกัน หรือไม่เกิดทั้งคู่
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Booking{}, err
	}
	defer tx.Rollback(ctx) // หลัง Commit แล้วไม่มีผล

	var id int64
	err = tx.QueryRow(ctx,
		`INSERT INTO bookings (room_id, user_id, title, during) VALUES ($1, $2, $3, tstzrange($4, $5, '[)')) RETURNING id`,
		roomID, userID, title, start, end).Scan(&id)
	switch pgCode(err) {
	case codeExclusionViolation:
		return Booking{}, ErrSlotTaken
	case codeForeignKey:
		return Booking{}, ErrNotFound // ไม่มีห้องนี้
	}
	if err != nil {
		return Booking{}, err
	}
	if err := addBookingEvent(ctx, tx, id, "booking.created"); err != nil {
		return Booking{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Booking{}, err
	}
	return s.GetBooking(ctx, id)
}

func (s *Store) GetBooking(ctx context.Context, id int64) (Booking, error) {
	rows, err := s.pool.Query(ctx, bookingSelect+` AND b.id = $1`, id)
	if err != nil {
		return Booking{}, err
	}
	b, err := pgx.CollectOneRow(rows, pgx.RowToStructByPos[Booking])
	if errors.Is(err, pgx.ErrNoRows) {
		return Booking{}, ErrNotFound
	}
	return b, err
}

// BookingsBetween คืนการจองที่ทับช่วง [from, to) ทุกห้อง ใช้วาดตารางรายวัน
func (s *Store) BookingsBetween(ctx context.Context, from, to time.Time) ([]Booking, error) {
	rows, err := s.pool.Query(ctx, bookingSelect+` AND b.during && tstzrange($1, $2, '[)') ORDER BY b.room_id, lower(b.during)`, from, to)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Booking])
}

// UpcomingForUser คืนการจองของผู้ใช้ที่ยังไม่จบ เรียงจากใกล้สุด
func (s *Store) UpcomingForUser(ctx context.Context, userID int64, now time.Time) ([]Booking, error) {
	rows, err := s.pool.Query(ctx, bookingSelect+` AND b.user_id = $1 AND upper(b.during) > $2 ORDER BY lower(b.during)`, userID, now)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Booking])
}

// CancelBooking ไม่ลบแถวทิ้ง แค่ประทับเวลายกเลิก: เก็บประวัติไว้ และช่วงเวลานั้นว่างทันที
// (EXCLUDE มี WHERE cancelled_at IS NULL)
func (s *Store) CancelBooking(ctx context.Context, id int64) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	tag, err := tx.Exec(ctx, `UPDATE bookings SET cancelled_at = now() WHERE id = $1 AND cancelled_at IS NULL`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	if err := addBookingEvent(ctx, tx, id, "booking.cancelled"); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
