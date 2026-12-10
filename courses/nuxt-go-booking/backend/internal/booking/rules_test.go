package booking

import (
	"testing"
	"time"
)

// table-driven test: แต่ละแถวคือหนึ่งกรณี เพิ่มกรณีใหม่ = เพิ่มหนึ่งบรรทัด
func TestValidate(t *testing.T) {
	now := at("2027-03-01 07:30") // จันทร์ 07:30 เวลาไทย
	ok := func(start, end string) Request {
		return Request{RoomID: 1, Title: "ประชุมทีม", Start: at(start), End: at(end)}
	}

	tests := []struct {
		name      string
		req       Request
		wantField string // "" = ต้องผ่าน
	}{
		{"ช่วงปกติ", ok("2027-03-01 09:00", "2027-03-01 10:30"), ""},
		{"เต็มวันพอดี 4 ชม.", ok("2027-03-01 16:00", "2027-03-01 20:00"), ""},
		{"จบก่อนเริ่ม", ok("2027-03-01 10:00", "2027-03-01 09:00"), "end"},
		{"เริ่มเท่ากับจบ", ok("2027-03-01 10:00", "2027-03-01 10:00"), "end"},
		{"ยาวเกิน 4 ชม.", ok("2027-03-01 09:00", "2027-03-01 13:15"), "end"},
		{"นาทีไม่ลงช่อง", ok("2027-03-01 09:10", "2027-03-01 10:00"), "start"},
		{"ย้อนหลัง", ok("2027-02-28 09:00", "2027-02-28 10:00"), "start"},
		{"ก่อนห้องเปิด", ok("2027-03-01 07:45", "2027-03-01 09:00"), "start"},
		{"เลยเวลาปิด", ok("2027-03-01 19:30", "2027-03-01 20:15"), "start"},
		{"ล่วงหน้าเกิน 60 วัน", ok("2027-05-03 09:00", "2027-05-03 10:00"), "start"},
		{"หัวข้อสั้นไป", Request{RoomID: 1, Title: " a ", Start: at("2027-03-01 09:00"), End: at("2027-03-01 10:00")}, "title"},
		{"ไม่เลือกห้อง", Request{Title: "ประชุม", Start: at("2027-03-01 09:00"), End: at("2027-03-01 10:00")}, "roomId"},
		{"ไม่ส่งเวลา", Request{RoomID: 1, Title: "ประชุม"}, "start"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			errs := Validate(tt.req, now)
			if tt.wantField == "" {
				if len(errs) != 0 {
					t.Fatalf("want no errors, got %v", errs)
				}
				return
			}
			if _, ok := errs[tt.wantField]; !ok {
				t.Fatalf("want error on %q, got %v", tt.wantField, errs)
			}
		})
	}
}

// เวลาเดียวกันแต่เขียนด้วย UTC ต้องได้ผลเหมือนกัน (กฎคิดตามเวลาไทยเสมอ)
func TestValidateUsesBangkokTime(t *testing.T) {
	now := at("2027-03-01 07:30")
	req := Request{RoomID: 1, Title: "ประชุม",
		Start: time.Date(2027, 3, 1, 2, 0, 0, 0, time.UTC), // = 09:00 ไทย
		End:   time.Date(2027, 3, 1, 3, 0, 0, 0, time.UTC)}
	if errs := Validate(req, now); len(errs) != 0 {
		t.Fatalf("09:00 Bangkok written in UTC should pass, got %v", errs)
	}
}

func TestDayRange(t *testing.T) {
	from, to, err := DayRange("2027-03-01")
	if err != nil {
		t.Fatal(err)
	}
	if got := to.Sub(from); got != 24*time.Hour {
		t.Fatalf("day length = %v", got)
	}
	if from.UTC().Hour() != 17 { // 00:00 ไทย = 17:00 UTC ของวันก่อน
		t.Fatalf("from = %v", from.UTC())
	}
	if _, _, err := DayRange("1/3/2027"); err == nil {
		t.Fatal("want error for bad date")
	}
}

func at(s string) time.Time {
	t, err := time.ParseInLocation("2006-01-02 15:04", s, Bangkok)
	if err != nil {
		panic(err)
	}
	return t
}
