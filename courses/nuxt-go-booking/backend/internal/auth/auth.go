// Package auth: hash รหัสผ่านและสร้าง session token
package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"

	"golang.org/x/crypto/bcrypt"
)

// Cost 12 ≈ 0.2–0.3 วินาทีต่อครั้ง: ช้าพอให้เดารหัสแบบ brute force ไม่คุ้ม
// เป็นตัวแปรเพื่อให้ test ลดลงได้ (ห้ามลดใน production)
var Cost = 12

// bcrypt ใช้แค่ 72 ไบต์แรกของรหัสผ่าน handler ต้องจำกัดความยาวไว้ก่อน
const MaxPasswordBytes = 72

func HashPassword(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), Cost)
	return string(b), err
}

func CheckPassword(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// dummyHash ใช้ตอนไม่พบอีเมล: ยังเสียเวลาตรวจเท่าเดิม คนนอกจึงจับเวลาเดาไม่ได้ว่าอีเมลไหนมีบัญชี
var dummyHash, _ = HashPassword("dummy-password-for-timing")

func CheckDummy(password string) { CheckPassword(dummyHash, password) }

// NewSessionToken คืน token (ส่งให้ browser ใน cookie) และ id (sha256 เก็บในฐานข้อมูล)
func NewSessionToken() (token string, id []byte, err error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", nil, err
	}
	token = base64.RawURLEncoding.EncodeToString(b)
	return token, SessionID(token), nil
}

// SessionID แปลง token จาก cookie เป็น id ในฐานข้อมูล ฐานข้อมูลหลุดก็ย้อนกลับเป็น token ไม่ได้
func SessionID(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}
