package api

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"example.com/bookroom/internal/booking"
	"example.com/bookroom/internal/store"
)

func (s *Server) listRooms(w http.ResponseWriter, r *http.Request) error {
	rooms, err := s.store.ListRooms(r.Context())
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, rooms)
	return nil
}

func (s *Server) createRoom(w http.ResponseWriter, r *http.Request) error {
	var in store.Room
	if err := decodeJSON(w, r, &in); err != nil {
		return err
	}
	in.Name, in.Floor = strings.TrimSpace(in.Name), strings.TrimSpace(in.Floor)
	fields := map[string]string{}
	if n := utf8.RuneCountInString(in.Name); n < 2 || n > 60 {
		fields["name"] = "ชื่อห้อง 2–60 ตัวอักษร"
	}
	if in.Floor == "" {
		fields["floor"] = "ระบุชั้น"
	}
	if in.Capacity < 1 || in.Capacity > 500 {
		fields["capacity"] = "จำนวนที่นั่ง 1–500"
	}
	if len(fields) > 0 {
		return invalid(fields)
	}
	room, err := s.store.CreateRoom(r.Context(), in.Name, in.Floor, in.Capacity)
	if errors.Is(err, store.ErrConflict) {
		return &Error{Status: http.StatusConflict, Code: "room_exists", Message: "มีห้องชื่อนี้แล้ว", Fields: map[string]string{"name": "มีห้องชื่อนี้แล้ว"}}
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, room)
	return nil
}

type bookingView struct {
	store.Booking
	Mine bool `json:"mine"`
}

type roomSchedule struct {
	store.Room
	Bookings []bookingView `json:"bookings"`
}

// schedule คืนตารางของทุกห้องในวันที่เลือก ในหนึ่ง request (หน้าเว็บไม่ต้องยิงทีละห้อง)
func (s *Server) schedule(w http.ResponseWriter, r *http.Request) error {
	date := r.URL.Query().Get("date")
	from, to, err := booking.DayRange(date)
	if err != nil {
		return invalid(map[string]string{"date": "รูปแบบวันที่ต้องเป็น YYYY-MM-DD"})
	}
	rooms, err := s.store.ListRooms(r.Context())
	if err != nil {
		return err
	}
	bookings, err := s.store.BookingsBetween(r.Context(), from, to)
	if err != nil {
		return err
	}
	u, _ := currentUser(r)
	byRoom := map[int][]bookingView{}
	for _, b := range bookings {
		byRoom[b.RoomID] = append(byRoom[b.RoomID], bookingView{Booking: b, Mine: b.UserID == u.ID})
	}
	out := make([]roomSchedule, 0, len(rooms))
	for _, room := range rooms {
		list := byRoom[room.ID]
		if list == nil {
			list = []bookingView{} // ส่ง [] ไม่ใช่ null ฝั่งหน้าเว็บจะได้ไม่ต้องเช็ค
		}
		out = append(out, roomSchedule{Room: room, Bookings: list})
	}
	writeJSON(w, http.StatusOK, map[string]any{"date": date, "rooms": out})
	return nil
}

func (s *Server) createBooking(w http.ResponseWriter, r *http.Request) error {
	var in booking.Request
	if err := decodeJSON(w, r, &in); err != nil {
		return err
	}
	if fields := booking.Validate(in, s.now()); len(fields) > 0 {
		return invalid(fields)
	}
	u, _ := currentUser(r)
	b, err := s.store.CreateBooking(r.Context(), in.RoomID, u.ID, strings.TrimSpace(in.Title), in.Start, in.End)
	switch {
	case errors.Is(err, store.ErrSlotTaken):
		return errorf(http.StatusConflict, "slot_taken", "ช่วงเวลานี้มีคนจองห้องนี้แล้ว")
	case errors.Is(err, store.ErrNotFound):
		return invalid(map[string]string{"roomId": "ไม่พบห้องนี้"})
	case err != nil:
		return err
	}
	w.Header().Set("Location", fmt.Sprintf("/api/bookings/%d", b.ID))
	writeJSON(w, http.StatusCreated, bookingView{Booking: b, Mine: true})
	return nil
}

func (s *Server) myBookings(w http.ResponseWriter, r *http.Request) error {
	u, _ := currentUser(r)
	list, err := s.store.UpcomingForUser(r.Context(), u.ID, s.now())
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, list)
	return nil
}

func (s *Server) cancelBooking(w http.ResponseWriter, r *http.Request) error {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return errNotFound
	}
	u, _ := currentUser(r)
	b, err := s.store.GetBooking(r.Context(), id)
	if errors.Is(err, store.ErrNotFound) {
		return errNotFound
	}
	if err != nil {
		return err
	}
	// ไม่ใช่ของตัวเองและไม่ใช่ admin → ตอบเหมือนไม่มี (ไม่บอกว่ามีการจองเลขนี้อยู่)
	if b.UserID != u.ID && u.Role != "admin" {
		return errNotFound
	}
	if !b.End.After(s.now()) {
		return errorf(http.StatusConflict, "already_finished", "การจองนี้จบไปแล้ว ยกเลิกไม่ได้")
	}
	if err := s.store.CancelBooking(r.Context(), id); err != nil {
		if errors.Is(err, store.ErrNotFound) {
			return errNotFound
		}
		return err
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}
