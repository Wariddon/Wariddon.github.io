// Package store คือชั้นเดียวที่คุยกับ PostgreSQL: SQL ทั้งหมดอยู่ที่นี่
// ชั้นอื่นเห็นแค่ฟังก์ชันและ error ที่มีความหมาย (ErrNotFound, ErrSlotTaken) ไม่เห็นรหัส error ของ Postgres
package store

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound  = errors.New("not found")
	ErrConflict  = errors.New("already exists")
	ErrSlotTaken = errors.New("slot already booked")
)

// รหัส SQLSTATE ของ PostgreSQL ที่เราแปลงเป็น error ของเราเอง
const (
	codeUniqueViolation    = "23505"
	codeForeignKey         = "23503"
	codeExclusionViolation = "23P01"
)

type Store struct {
	pool *pgxpool.Pool
}

// Open สร้าง connection pool: เปิด connection ไว้ใช้ซ้ำ ไม่ต้องต่อใหม่ทุก request
func Open(ctx context.Context, url string) (*Store, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, fmt.Errorf("parse DATABASE_URL: %w", err)
	}
	cfg.MaxConns = 10
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("connect database: %w", err)
	}
	return &Store{pool: pool}, nil
}

func (s *Store) Close()                         { s.pool.Close() }
func (s *Store) Ping(ctx context.Context) error { return s.pool.Ping(ctx) }

func pgCode(err error) string {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		return pgErr.Code
	}
	return ""
}
