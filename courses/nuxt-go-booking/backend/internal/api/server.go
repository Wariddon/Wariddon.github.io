// Package api คือชั้น HTTP: แปลง request เป็นการเรียก store/booking แล้วแปลงผลกลับเป็น JSON
package api

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"runtime/debug"
	"time"

	"example.com/bookroom/internal/config"
	"example.com/bookroom/internal/store"
)

type Server struct {
	store *store.Store
	cfg   config.Config
	log   *slog.Logger
	now   func() time.Time // ฉีดนาฬิกาเข้ามา: test กำหนดเวลาเองได้
}

func New(st *store.Store, cfg config.Config, log *slog.Logger) *Server {
	return &Server{store: st, cfg: cfg, log: log, now: time.Now}
}

// SetClock ใช้ใน test เท่านั้น
func (s *Server) SetClock(now func() time.Time) { s.now = now }

// Routes ใช้ ServeMux ของ Go 1.22+ ที่รู้จัก method และ {id} ในตัว ไม่ต้องพึ่ง router ภายนอก
func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.handle(s.health))

	mux.HandleFunc("POST /api/auth/register", s.handle(s.register))
	mux.HandleFunc("POST /api/auth/login", s.handle(s.login))
	mux.HandleFunc("POST /api/auth/logout", s.handle(s.logout))
	mux.HandleFunc("GET /api/auth/me", s.handle(s.me))

	mux.HandleFunc("GET /api/rooms", s.handle(s.requireUser(s.listRooms)))
	mux.HandleFunc("POST /api/rooms", s.handle(s.requireAdmin(s.createRoom)))

	mux.HandleFunc("GET /api/schedule", s.handle(s.requireUser(s.schedule)))
	mux.HandleFunc("POST /api/bookings", s.handle(s.requireUser(s.createBooking)))
	mux.HandleFunc("GET /api/bookings/mine", s.handle(s.requireUser(s.myBookings)))
	mux.HandleFunc("DELETE /api/bookings/{id}", s.handle(s.requireUser(s.cancelBooking)))

	// middleware ห่อจากในออกนอก: request วิ่งผ่าน recover → log → loadUser → mux
	return s.recoverPanic(s.logRequests(s.loadUser(mux)))
}

// handlerFunc คืน error แทนการเขียน response เอง: ทุก handler จัดการ error ที่เดียว
type handlerFunc func(w http.ResponseWriter, r *http.Request) error

func (s *Server) handle(h handlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		err := h(w, r)
		if err == nil {
			return
		}
		var apiErr *Error
		if errors.As(err, &apiErr) {
			writeJSON(w, apiErr.Status, map[string]any{"error": apiErr})
			return
		}
		s.log.Error("internal error", "method", r.Method, "path", r.URL.Path, "err", err)
		writeJSON(w, http.StatusInternalServerError, map[string]any{"error": errorf(500, "internal", "ระบบขัดข้อง ลองใหม่อีกครั้ง")})
	}
}

func (s *Server) health(w http.ResponseWriter, r *http.Request) error {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := s.store.Ping(ctx); err != nil {
		s.log.Error("health: database down", "err", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]any{"ok": false})
		return nil
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	return nil
}

// ---- middleware ----

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(code int) {
	r.status = code
	r.ResponseWriter.WriteHeader(code)
}

func (s *Server) logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)
		s.log.Info("request", "method", r.Method, "path", r.URL.Path, "status", rec.status, "ms", time.Since(start).Milliseconds())
	})
}

// recoverPanic: bug ใน handler หนึ่งไม่ทำให้ทั้ง server ล่ม ตอบ 500 แล้ว log stack ไว้
func (s *Server) recoverPanic(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				s.log.Error("panic", "value", v, "stack", string(debug.Stack()))
				writeJSON(w, http.StatusInternalServerError, map[string]any{"error": errorf(500, "internal", "ระบบขัดข้อง")})
			}
		}()
		next.ServeHTTP(w, r)
	})
}
