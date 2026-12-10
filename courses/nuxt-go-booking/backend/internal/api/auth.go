package api

import (
	"context"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"

	"example.com/bookroom/internal/auth"
	"example.com/bookroom/internal/store"
)

const cookieName = "br_session"

type ctxKey struct{}

// loadUser อ่าน cookie แล้วใส่ผู้ใช้ลงใน context ของ request (ไม่มี/หมดอายุ = ไม่ใส่)
func (s *Server) loadUser(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if c, err := r.Cookie(cookieName); err == nil && c.Value != "" {
			u, err := s.store.UserBySession(r.Context(), auth.SessionID(c.Value))
			if err == nil {
				r = r.WithContext(context.WithValue(r.Context(), ctxKey{}, u))
			} else if !errors.Is(err, store.ErrNotFound) {
				s.log.Error("load session", "err", err)
			}
		}
		next.ServeHTTP(w, r)
	})
}

func currentUser(r *http.Request) (store.User, bool) {
	u, ok := r.Context().Value(ctxKey{}).(store.User)
	return u, ok
}

func (s *Server) requireUser(h handlerFunc) handlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		if _, ok := currentUser(r); !ok {
			return errUnauthorized
		}
		return h(w, r)
	}
}

func (s *Server) requireAdmin(h handlerFunc) handlerFunc {
	return s.requireUser(func(w http.ResponseWriter, r *http.Request) error {
		if u, _ := currentUser(r); u.Role != "admin" {
			return errorf(http.StatusForbidden, "forbidden", "เฉพาะผู้ดูแลระบบ")
		}
		return h(w, r)
	})
}

type credentials struct {
	Email    string `json:"email"`
	Name     string `json:"name,omitempty"`
	Password string `json:"password"`
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) error {
	var in credentials
	if err := decodeJSON(w, r, &in); err != nil {
		return err
	}
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	in.Name = strings.TrimSpace(in.Name)
	fields := map[string]string{}
	if addr, err := mail.ParseAddress(in.Email); err != nil || addr.Address != in.Email {
		fields["email"] = "อีเมลไม่ถูกต้อง"
	}
	if n := utf8.RuneCountInString(in.Name); n < 2 || n > 60 {
		fields["name"] = "ชื่อ 2–60 ตัวอักษร"
	}
	if len(in.Password) < 10 || len(in.Password) > auth.MaxPasswordBytes {
		fields["password"] = "รหัสผ่าน 10–72 ตัวอักษร"
	}
	if len(fields) > 0 {
		return invalid(fields)
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		return err
	}
	// role กำหนดโดย server เสมอ ไม่รับจาก body (และ decodeJSON ปฏิเสธ field แปลก ๆ อยู่แล้ว)
	u, err := s.store.CreateUser(r.Context(), in.Email, in.Name, hash, "user")
	if errors.Is(err, store.ErrConflict) {
		return &Error{Status: http.StatusConflict, Code: "email_taken", Message: "อีเมลนี้มีบัญชีแล้ว", Fields: map[string]string{"email": "อีเมลนี้มีบัญชีแล้ว"}}
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, u)
	return nil
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) error {
	var in credentials
	if err := decodeJSON(w, r, &in); err != nil {
		return err
	}
	u, hash, err := s.store.UserByEmail(r.Context(), strings.TrimSpace(in.Email))
	if errors.Is(err, store.ErrNotFound) {
		auth.CheckDummy(in.Password) // ใช้เวลาเท่ากับกรณีมีบัญชี
		return errorf(http.StatusUnauthorized, "invalid_credentials", "อีเมลหรือรหัสผ่านไม่ถูกต้อง")
	}
	if err != nil {
		return err
	}
	if !auth.CheckPassword(hash, in.Password) {
		return errorf(http.StatusUnauthorized, "invalid_credentials", "อีเมลหรือรหัสผ่านไม่ถูกต้อง")
	}
	token, id, err := auth.NewSessionToken()
	if err != nil {
		return err
	}
	expires := s.now().Add(s.cfg.SessionTTL)
	if err := s.store.CreateSession(r.Context(), id, u.ID, expires); err != nil {
		return err
	}
	http.SetCookie(w, &http.Cookie{
		Name:     cookieName,
		Value:    token,
		Path:     "/",
		Expires:  expires,
		HttpOnly: true,                 // JavaScript ในหน้าเว็บอ่านไม่ได้ XSS ขโมยไม่ได้
		Secure:   s.cfg.CookieSecure,   // production: ส่งผ่าน HTTPS เท่านั้น
		SameSite: http.SameSiteLaxMode, // เว็บอื่นส่ง POST มาพร้อม cookie ไม่ได้ (กัน CSRF)
	})
	writeJSON(w, http.StatusOK, u)
	return nil
}

func (s *Server) logout(w http.ResponseWriter, r *http.Request) error {
	if c, err := r.Cookie(cookieName); err == nil {
		if err := s.store.DeleteSession(r.Context(), auth.SessionID(c.Value)); err != nil {
			return err
		}
	}
	http.SetCookie(w, &http.Cookie{Name: cookieName, Value: "", Path: "/", Expires: time.Unix(0, 0), MaxAge: -1,
		HttpOnly: true, Secure: s.cfg.CookieSecure, SameSite: http.SameSiteLaxMode})
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// me ตอบ 200 เสมอ: ผู้ใช้ หรือ null ถ้ายังไม่ login (หน้าเว็บเรียกทุกครั้งตอนโหลด ไม่ควรเป็น error)
func (s *Server) me(w http.ResponseWriter, r *http.Request) error {
	if u, ok := currentUser(r); ok {
		writeJSON(w, http.StatusOK, u)
	} else {
		writeJSON(w, http.StatusOK, nil)
	}
	return nil
}
