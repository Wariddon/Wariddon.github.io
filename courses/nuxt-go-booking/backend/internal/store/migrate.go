package store

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"log/slog"
	"strconv"
	"strings"
)

// ไฟล์ .sql ถูกฝังเข้าไปใน binary ตอน build: deploy ไฟล์เดียวก็มี migration ครบ
//
//go:embed migrations/*.sql
var migrationFS embed.FS

// เลขสุ่มคงที่สำหรับ advisory lock ของ migration
const migrateLockID = 727001

// Migrate รัน migration ที่ยังไม่เคยรัน ตามลำดับชื่อไฟล์ (001_, 002_, ...)
func (s *Store) Migrate(ctx context.Context, log *slog.Logger) error {
	conn, err := s.pool.Acquire(ctx)
	if err != nil {
		return err
	}
	defer conn.Release()

	// ถ้ามี API หลายเครื่องเริ่มพร้อมกัน ให้ migrate ได้ทีละเครื่อง เครื่องอื่นรอ
	if _, err := conn.Exec(ctx, "SELECT pg_advisory_lock($1)", migrateLockID); err != nil {
		return err
	}
	defer conn.Exec(context.Background(), "SELECT pg_advisory_unlock($1)", migrateLockID)

	if _, err := conn.Exec(ctx, `CREATE TABLE IF NOT EXISTS schema_migrations (
		version    int PRIMARY KEY,
		name       text NOT NULL,
		applied_at timestamptz NOT NULL DEFAULT now())`); err != nil {
		return err
	}

	files, err := fs.ReadDir(migrationFS, "migrations") // เรียงตามชื่อให้แล้ว
	if err != nil {
		return err
	}
	for _, f := range files {
		prefix, rest, ok := strings.Cut(f.Name(), "_")
		version, err := strconv.Atoi(prefix)
		if !ok || err != nil {
			return fmt.Errorf("bad migration file name %q (want 001_name.sql)", f.Name())
		}
		name := strings.TrimSuffix(rest, ".sql")

		var done bool
		if err := conn.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE version = $1)", version).Scan(&done); err != nil {
			return err
		}
		if done {
			continue
		}
		sql, err := migrationFS.ReadFile("migrations/" + f.Name())
		if err != nil {
			return err
		}
		// DDL ของ PostgreSQL อยู่ใน transaction ได้: พังกลางทาง = ไม่มีอะไรเปลี่ยน
		tx, err := conn.Begin(ctx)
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, string(sql)); err != nil {
			tx.Rollback(ctx)
			return fmt.Errorf("migration %s: %w", f.Name(), err)
		}
		if _, err := tx.Exec(ctx, "INSERT INTO schema_migrations (version, name) VALUES ($1, $2)", version, name); err != nil {
			tx.Rollback(ctx)
			return err
		}
		if err := tx.Commit(ctx); err != nil {
			return err
		}
		log.Info("migrated", "version", version, "name", name)
	}
	return nil
}
