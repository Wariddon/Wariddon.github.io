// Package booking เก็บกฎธุรกิจของการจอง เป็น pure function ล้วน:
// ไม่แตะฐานข้อมูล ไม่อ่านนาฬิกาเอง (รับ now เข้ามา) จึงทดสอบได้ครบด้วย unit test ธรรมดา
package booking

import (
	"strings"
	"time"
	_ "time/tzdata" // ฝังข้อมูล timezone ใน binary: Windows/Docker image เล็ก ๆ ไม่มีให้
	"unicode/utf8"
)

var Bangkok = mustLoad("Asia/Bangkok")

const (
	OpenHour    = 8  // ห้องเปิด 08:00
	CloseHour   = 20 // ปิด 20:00
	Step        = 15 * time.Minute
	MaxDuration = 4 * time.Hour
	MaxAhead    = 60 * 24 * time.Hour
)

type Request struct {
	RoomID int       `json:"roomId"`
	Title  string    `json:"title"`
	Start  time.Time `json:"start"` // JSON แบบ RFC 3339 เช่น "2026-12-12T10:00:00+07:00"
	End    time.Time `json:"end"`
}

// Validate คืนช่องที่ผิดพร้อมข้อความ ถ้า map ว่างแปลว่าผ่าน
func Validate(r Request, now time.Time) map[string]string {
	errs := map[string]string{}
	set := func(field, msg string) {
		if _, ok := errs[field]; !ok { // เก็บข้อความแรกของแต่ละช่อง
			errs[field] = msg
		}
	}

	if n := utf8.RuneCountInString(strings.TrimSpace(r.Title)); n < 3 || n > 100 {
		set("title", "หัวข้อ 3–100 ตัวอักษร")
	}
	if r.RoomID <= 0 {
		set("roomId", "เลือกห้อง")
	}
	if r.Start.IsZero() {
		set("start", "ระบุเวลาเริ่ม")
	}
	if r.End.IsZero() {
		set("end", "ระบุเวลาจบ")
	}
	if r.Start.IsZero() || r.End.IsZero() {
		return errs
	}

	start, end := r.Start.In(Bangkok), r.End.In(Bangkok)
	if !end.After(start) {
		set("end", "เวลาจบต้องหลังเวลาเริ่ม")
	} else if end.Sub(start) > MaxDuration {
		set("end", "จองได้ครั้งละไม่เกิน 4 ชั่วโมง")
	}
	if !onStep(start) {
		set("start", "เวลาต้องลงที่นาที 00, 15, 30 หรือ 45")
	}
	if !onStep(end) {
		set("end", "เวลาต้องลงที่นาที 00, 15, 30 หรือ 45")
	}
	if start.Before(now) {
		set("start", "จองย้อนหลังไม่ได้")
	} else if start.Sub(now) > MaxAhead {
		set("start", "จองล่วงหน้าได้ไม่เกิน 60 วัน")
	}
	open := time.Date(start.Year(), start.Month(), start.Day(), OpenHour, 0, 0, 0, Bangkok)
	closing := time.Date(start.Year(), start.Month(), start.Day(), CloseHour, 0, 0, 0, Bangkok)
	if start.Before(open) || end.After(closing) {
		set("start", "ห้องเปิดให้จอง 08:00–20:00")
	}
	return errs
}

// DayRange แปลง "2026-12-12" เป็นช่วง 00:00 ถึง 00:00 วันถัดไป ตามเวลาไทย
func DayRange(date string) (time.Time, time.Time, error) {
	day, err := time.ParseInLocation(time.DateOnly, date, Bangkok)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	return day, day.AddDate(0, 0, 1), nil
}

func onStep(t time.Time) bool { return t.Truncate(Step).Equal(t) }

func mustLoad(name string) *time.Location {
	loc, err := time.LoadLocation(name)
	if err != nil {
		panic(err)
	}
	return loc
}
