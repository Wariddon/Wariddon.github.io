# HTTP Cheatsheet 🎯

## HTTP Methods
| Method | ใช้ทำ | Idempotent* | Safe | มี body |
|---|---|---|---|---|
| GET | อ่านข้อมูล | ✓ | ✓ | ✗ |
| POST | สร้างใหม่ / สั่งให้ทำ action | ✗ | ✗ | ✓ |
| PUT | แทนที่ทั้งก้อน | ✓ | ✗ | ✓ |
| PATCH | แก้บางส่วน | ✗ (โดยหลัก) | ✗ | ✓ |
| DELETE | ลบ | ✓ | ✗ | ปกติไม่มี |
| OPTIONS | CORS preflight / ถามว่ารองรับอะไร | ✓ | ✓ | ✗ |

\* Idempotent = เรียกซ้ำกี่ครั้งผลลัพธ์ฝั่ง server เหมือนเรียกครั้งเดียว → retry ได้ปลอดภัย
(POST จ่ายเงินซ้ำ = อันตราย → ใช้ **Idempotency-Key** header)

## Status Codes
| Code | ความหมาย | ใช้เมื่อ |
|---|---|---|
| 200 OK | สำเร็จ | GET / PATCH |
| 201 Created | สร้างแล้ว | POST (+ header `Location`) |
| 204 No Content | สำเร็จ ไม่มี body | DELETE |
| 301 / 302 | Redirect ถาวร / ชั่วคราว | |
| 304 Not Modified | ใช้ cache เดิมได้ | ETag / If-None-Match |
| 400 Bad Request | input ผิด | validation fail |
| 401 Unauthorized | **ยังไม่ได้ยืนยันตัวตน** | ไม่มี/ผิด token |
| 403 Forbidden | **ยืนยันแล้วแต่ไม่มีสิทธิ์** | user ธรรมดาเรียก admin API |
| 404 Not Found | ไม่เจอ resource | |
| 409 Conflict | ข้อมูลชนกัน | email ซ้ำ, version conflict |
| 422 Unprocessable | format ถูกแต่ business rule ไม่ผ่าน | |
| 429 Too Many Requests | ติด rate limit | + `Retry-After` |
| 500 Internal Server Error | server พัง | bug |
| 502 Bad Gateway | upstream ตอบผิด | proxy/gateway |
| 503 Service Unavailable | ระบบไม่พร้อม | maintenance / overload |
| 504 Gateway Timeout | upstream ตอบช้าเกิน | |

## Headers ที่ต้องรู้
- `Content-Type: application/json` — ชนิดของ body ที่ส่ง
- `Accept: application/json` — ชนิดที่อยากได้กลับ
- `Authorization: Bearer <JWT>` — token
- `Cookie` / `Set-Cookie` (`HttpOnly; Secure; SameSite=Lax`)
- `Cache-Control`, `ETag`, `If-None-Match`
- `X-Request-Id` / `traceparent` — tracing ข้าม service
- `Origin`, `Access-Control-Allow-*` — CORS

## CORS 🎯
- browser บล็อก request ข้าม **origin** (scheme + host + port ต่างกัน) ถ้า server ไม่อนุญาต
- `http://localhost:3000` (Nuxt) → `http://localhost:3001` (Next) = **คนละ origin** (port ต่าง)
- request ที่ไม่ใช่ "simple request" (เช่น `Content-Type: application/json`, มี `Authorization`) → browser ยิง **OPTIONS preflight** ก่อน
- แก้ฝั่ง **server** โดยตอบ `Access-Control-Allow-Origin`, `-Methods`, `-Headers` (ถ้าส่ง cookie ต้อง `-Credentials: true` และห้ามใช้ `*`)
- CORS เป็นกลไกของ **browser** เท่านั้น — curl / server-to-server ไม่โดน
- ทางเลี่ยง: ทำ **proxy** ให้ frontend เรียก origin เดียวกัน (Nuxt `routeRules` proxy / Next `rewrites`)

## REST API design
```
GET    /api/users            list (+ ?page=&limit=&sort=&q=)
GET    /api/users/:id        detail
POST   /api/users            create
PATCH  /api/users/:id        partial update
DELETE /api/users/:id        delete
GET    /api/users/:id/orders nested resource
```
- ใช้คำนาม พหูพจน์, ไม่ใส่กริยาใน URL (`/getUsers` ❌)
- versioning: `/api/v1/...` หรือ header
- error format ให้สม่ำเสมอ: `{ "error": { "code": "NOT_FOUND", "message": "..." } }`

## Auth
| แบบ | หลักการ |
|---|---|
| Session + Cookie | server เก็บ session (เช่นใน Redis), browser ส่ง cookie อัตโนมัติ |
| JWT | token มีข้อมูล + signature, server ไม่ต้องเก็บ state (stateless), revoke ยาก → ใช้ access token อายุสั้น + refresh token |
| OAuth2 / OIDC | login ผ่าน provider (Google, LINE Login) |
| API Key | server-to-server |

## REST vs GraphQL vs gRPC
| | REST | GraphQL | gRPC |
|---|---|---|---|
| รูปแบบ | หลาย endpoint | endpoint เดียว, client เลือก field | RPC บน HTTP/2 + protobuf |
| ข้อดี | ง่าย, cache ง่าย | ไม่ over/under-fetch | เร็ว, strongly typed, streaming |
| เหมาะ | public API ทั่วไป | frontend หลายแบบ | service-to-service ภายใน |

## HTTP/1.1 vs HTTP/2 vs HTTP/3
- HTTP/1.1: 1 request ต่อ connection ในเวลาเดียว (head-of-line blocking)
- HTTP/2: multiplexing หลาย request บน connection เดียว, header compression
- HTTP/3: วิ่งบน QUIC (UDP) แก้ HOL blocking ระดับ TCP
