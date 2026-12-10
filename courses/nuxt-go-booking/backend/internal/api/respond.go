package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
)

// Error คือ error ที่ตั้งใจส่งให้ client: มี status, code ให้โปรแกรมอ่าน และข้อความให้คนอ่าน
// error อื่นทั้งหมดถือเป็น bug → 500 และไม่ส่งรายละเอียดออกไป
type Error struct {
	Status  int               `json:"-"`
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

func (e *Error) Error() string { return fmt.Sprintf("%d %s: %s", e.Status, e.Code, e.Message) }

func errorf(status int, code, message string) *Error {
	return &Error{Status: status, Code: code, Message: message}
}

func invalid(fields map[string]string) *Error {
	return &Error{Status: http.StatusUnprocessableEntity, Code: "validation", Message: "ข้อมูลไม่ถูกต้อง", Fields: fields}
}

var (
	errUnauthorized = errorf(http.StatusUnauthorized, "unauthorized", "กรุณาเข้าสู่ระบบ")
	errNotFound     = errorf(http.StatusNotFound, "not_found", "ไม่พบข้อมูล")
)

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

// decodeJSON อ่าน body แบบเข้มงวด: จำกัดขนาด, ไม่รับ field ที่ไม่รู้จัก, ไม่รับข้อมูลต่อท้าย
func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10) // 64 KB พอสำหรับทุก request ของระบบนี้
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			return errorf(http.StatusRequestEntityTooLarge, "too_large", "ข้อมูลใหญ่เกินไป")
		}
		return errorf(http.StatusBadRequest, "bad_json", "อ่าน JSON ไม่ได้: "+err.Error())
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		return errorf(http.StatusBadRequest, "bad_json", "มีข้อมูลเกินมาหลัง JSON")
	}
	return nil
}
