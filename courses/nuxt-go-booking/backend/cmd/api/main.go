// API server ของระบบจองห้องประชุม
//
//	$env:DATABASE_URL = "postgres://..."; go run ./cmd/api
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"example.com/bookroom/internal/api"
	"example.com/bookroom/internal/auth"
	"example.com/bookroom/internal/booking"
	"example.com/bookroom/internal/config"
	"example.com/bookroom/internal/store"
)

func main() {
	log := slog.New(slog.NewTextHandler(os.Stdout, nil))
	if err := run(log); err != nil {
		log.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	// ctx ถูกยกเลิกเมื่อกด Ctrl+C หรือระบบส่ง SIGTERM (เช่นตอน deploy เวอร์ชันใหม่)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	st, err := store.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer st.Close()
	if err := st.Migrate(ctx, log); err != nil {
		return err
	}
	if cfg.SeedPassword != "" {
		hash, err := auth.HashPassword(cfg.SeedPassword)
		if err != nil {
			return err
		}
		now := time.Now().In(booking.Bangkok)
		tomorrow10 := time.Date(now.Year(), now.Month(), now.Day()+1, 10, 0, 0, 0, booking.Bangkok)
		if err := st.Seed(ctx, hash, tomorrow10, log); err != nil {
			return err
		}
	}

	srv := &http.Server{
		Addr:    cfg.Addr,
		Handler: api.New(st, cfg, log).Routes(),
		// timeout กัน client ช้า/ค้างกิน connection จนหมด (ค่าเริ่มต้นของ Go คือไม่มี timeout)
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	errCh := make(chan error, 1)
	go func() {
		log.Info("listening", "addr", cfg.Addr)
		errCh <- srv.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
	}
	// graceful shutdown: หยุดรับงานใหม่ รอ request ที่ค้างอยู่ให้จบ (ไม่เกิน 10 วินาที)
	log.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	log.Info("stopped")
	return nil
}
