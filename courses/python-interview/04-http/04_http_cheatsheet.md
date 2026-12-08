# สรุป HTTP สำหรับสัมภาษณ์

## Method

| Method | ใช้ทำ | Safe | Idempotent |
|---|---|---|---|
| GET | อ่าน | ✓ | ✓ |
| POST | สร้าง / สั่งให้ทำงาน | | |
| PUT | แทนที่ทั้งก้อน | | ✓ |
| PATCH | แก้บางฟิลด์ | | (ขึ้นกับการออกแบบ) |
| DELETE | ลบ | | ✓ |

Idempotent = เรียกซ้ำกี่ครั้งผลลัพธ์บน server เหมือนเรียกครั้งเดียว จึง retry ได้ปลอดภัย
POST ที่ต้อง retry (เช่นจ่ายเงิน) ให้ client ส่ง `Idempotency-Key` แล้ว server จำผลเดิม

## Status code ที่ต้องตอบได้

| Code | ความหมาย |
|---|---|
| 200 OK / 201 Created (+ `Location`) / 204 No Content | สำเร็จ |
| 301 / 302 / 304 Not Modified | redirect / ใช้ cache เดิม |
| 400 Bad Request | รูปแบบผิด เช่น JSON พัง |
| 401 Unauthorized | ยังไม่ยืนยันตัวตน (ไม่มี/ผิด token) |
| 403 Forbidden | รู้ว่าเป็นใคร แต่ไม่มีสิทธิ์ |
| 404 Not Found / 405 Method Not Allowed | |
| 409 Conflict | ชนกับสถานะปัจจุบัน เช่นอีเมลซ้ำ ของหมด |
| 422 Unprocessable Content | รูปแบบถูกแต่ค่าไม่ผ่านกติกา (FastAPI ใช้ตัวนี้) |
| 429 Too Many Requests (+ `Retry-After`) | โดน rate limit |
| 500 / 502 / 503 / 504 | server พัง / gateway ได้คำตอบเสีย / ไม่พร้อม / gateway รอนานเกิน |

## Header ที่เจอบ่อย

`Content-Type`, `Accept`, `Authorization: Bearer ...`, `Cache-Control`, `ETag` + `If-None-Match`,
`Set-Cookie` (`HttpOnly; Secure; SameSite=Lax`), `X-Request-ID` สำหรับตาม log ข้ามระบบ

## CORS

เบราว์เซอร์บล็อกการอ่าน response ข้าม origin (scheme + host + port) เว้นแต่ server ตอบ
`Access-Control-Allow-Origin` ที่ตรงกัน ส่วน request ที่ไม่ใช่แบบ simple (เช่น JSON, มี Authorization)
เบราว์เซอร์จะส่ง `OPTIONS` (preflight) ก่อน — CORS เป็นกติกาของเบราว์เซอร์ ไม่ใช่ระบบความปลอดภัยของ API
(curl หรือ server อื่นเรียกได้เสมอ) FastAPI ตั้งด้วย `CORSMiddleware`

## ออกแบบ REST API

- ใช้คำนามพหูพจน์: `GET /orders`, `GET /orders/42`, `POST /orders/42/cancel` (action ที่ไม่ใช่ CRUD)
- Pagination: `?page=2&limit=20` หรือ cursor `?after=<id>` (เร็วกว่าเมื่อข้อมูลเยอะ)
- Filter / sort: `?status=paid&sort=-created_at`
- Error format เดียวทั้งระบบ: `{"error": "code", "detail": "ข้อความ"}`
- Version: `/v1/...` หรือ header
