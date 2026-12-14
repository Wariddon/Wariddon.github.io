# BookRoom — ระบบจองห้องประชุม Nuxt + Go + PostgreSQL

โปรเจกต์ประกอบคอร์ส **Nuxt + Go Full Stack** ใน Workspace: หน้าบ้านเป็น Nuxt 4 (Vue, SSR) หลังบ้านเป็น Go 1.24
(net/http + pgx) และเก็บข้อมูลใน PostgreSQL 16 ฐานข้อมูลเป็นคนกันการจองซ้อนด้วย `EXCLUDE` constraint
แม้มีคนกดจองช่องเดียวกันพร้อมกันเป็นสิบ ๆ คนก็สำเร็จได้แค่คนเดียว

```
browser ──HTTPS──▶ Nuxt :3500 ──/api/* proxy──▶ Go API 127.0.0.1:8088 ──SQL──▶ PostgreSQL
                   (หน้าเว็บ SSR)                (กฎ, สิทธิ์, session)          (ข้อมูล, กันจองซ้อน)
```

## รันบนเครื่อง (3 หน้าต่าง PowerShell)

ต้องมี Go 1.24 ขึ้นไป และ Node 22.13 ขึ้นไป ไม่ต้องมี Docker

```powershell
# 1) PostgreSQL สำหรับพัฒนา (ครั้งแรกดาวน์โหลด binary ~100 MB จาก Maven Central)
cd backend
go run ./cmd/devdb
```

```powershell
# 2) Go API
cd backend
$env:DATABASE_URL = "postgres://bookroom:bookroom-dev@127.0.0.1:55433/bookroom?sslmode=disable"
$env:SEED_PASSWORD = "bookroom-demo-123"; $env:COOKIE_SECURE = "false"
go run ./cmd/api
```

```powershell
# 3) Nuxt
cd frontend
npm install
Copy-Item .env.example .env
npm run dev            # http://localhost:3500
```

บัญชีตัวอย่าง (สร้างเมื่อฐานข้อมูลว่างและตั้ง `SEED_PASSWORD`): `admin@bookroom.local` (ผู้ดูแล),
`somchai@bookroom.local`, `suda@bookroom.local` รหัสผ่านคือค่า `SEED_PASSWORD`

ถ้ามี PostgreSQL อยู่แล้ว (เครื่องตัวเอง, Docker, managed) ข้ามขั้นที่ 1 แล้วชี้ `DATABASE_URL` ไปที่นั่น
ต้องเปิด extension `btree_gist` ได้ (migration สั่ง `CREATE EXTENSION` ให้)

## ทดสอบ

```powershell
cd backend
$env:TEST_DATABASE_URL = "postgres://bookroom:bookroom-dev@127.0.0.1:55433/bookroom?sslmode=disable"
go test ./...          # unit test กฎการจอง + integration test กับ PostgreSQL จริง (สร้างฐานข้อมูลชั่วคราวเอง)
```

```powershell
cd frontend
npm run build; $env:PORT = "3500"; npm start
npm run smoke          # อีกหน้าต่าง: 35 ข้อผ่าน Nuxt → Go → PostgreSQL
```

## Docker และ Kubernetes

```powershell
# ทั้งระบบใน container (PostgreSQL + Go + Nuxt) แล้วเปิด http://localhost:3500
$env:SEED_PASSWORD = "bookroom-demo-123"
docker compose up -d --build
```

```powershell
# Kubernetes บนเครื่อง (k3s / kind / Docker Desktop) ต้องมี Gateway API controller (คอร์สใช้ Traefik)
kubectl apply -k deploy/k8s/overlays/local
```

- `backend/Dockerfile`, `frontend/Dockerfile`: multi-stage, รันเป็น UID ที่ไม่ใช่ root, มี HEALTHCHECK
- `deploy/k8s/base`: Deployment + probe, Service, PDB, HPA, Gateway API, NetworkPolicy
- `deploy/k8s/overlays/{local,aws,azure}`: ส่วนที่ต่างกันในแต่ละที่ · `deploy/aws.md`, `deploy/azure.md`: ขั้นตอนบน cloud (ยังไม่ได้รันบนบัญชีจริง)

## Kafka: event การจอง (คอร์ส Kafka with Go)

```powershell
# เพิ่ม Kafka 4 (KRaft) + relay + notifier ทับบนระบบเดิม
$env:SEED_PASSWORD = "bookroom-demo-123"
docker compose -f compose.yaml -f compose.kafka.yaml up -d --build
```

```
POST /api/bookings ──▶ bookings + outbox (transaction เดียว)
relay   : outbox ──▶ topic bookroom.bookings (3 partition, key = room_id)
notifier: consumer group bookroom-notifier ──▶ notifications (กันซ้ำด้วย processed_events)
          ข้อความเสีย ──▶ bookroom.bookings.dlq
```

- `backend/internal/store/outbox.go`: เขียน event ใน transaction เดียวกับการจอง, `FOR UPDATE SKIP LOCKED` ให้ relay หลายตัวไม่ชนกัน
- `backend/cmd/relay`: producer (idempotent, acks=all) · `backend/cmd/notifier`: consumer (commit เอง, retry, DLQ, ปิดอย่างนุ่มนวล)
- `backend/internal/events`: รูปแบบ event และการต่อ Kafka จาก env (`KAFKA_BROKERS`, `KAFKA_TLS`, `KAFKA_SASL_MECHANISM`,
  `KAFKA_USERNAME`, `KAFKA_PASSWORD`, `KAFKA_LOG_LEVEL`) ใช้ได้ทั้งบนเครื่อง, Amazon MSK และ Azure Event Hubs
- โปรแกรมบนเครื่องต่อ Kafka ที่ `localhost:29092` ส่วน container ใน compose ใช้ `kafka:9092`

## โครงสร้าง

```
backend/                         Go
  cmd/api/main.go                เริ่มระบบ: config → DB pool → migrate → seed → HTTP server + graceful shutdown
  cmd/devdb/main.go              PostgreSQL สำหรับพัฒนาโดยไม่ต้องมี Docker
  cmd/relay, cmd/notifier        outbox → Kafka และ Kafka consumer (คอร์ส Kafka)
  internal/events                รูปแบบ event + การต่อ Kafka
  internal/config                อ่าน env
  internal/store                 SQL ทั้งหมด + migration (embed) + แปลง error ของ Postgres
  internal/booking               กฎการจอง (pure function) + unit test
  internal/auth                  bcrypt, session token
  internal/api                   routes, middleware, handlers, integration test
frontend/                        Nuxt 4
  server/api/[...path].ts        proxy ทุก /api ไป Go (BFF)
  shared/types/api.ts            รูปร่าง JSON ที่ตกลงกับ Go
  app/pages                      schedule (ตารางห้อง), bookings, admin/rooms, login, register
  app/components/ScheduleGrid    ตารางเวลาแบบ CSS grid
  app/utils                      เวลาไทย, แปลง error ของ Go
  scripts/smoke.mjs              ทดสอบทั้งระบบ
```

## API (Go)

| Method | Path | สิทธิ์ | ผล |
| --- | --- | --- | --- |
| POST | `/api/auth/register` · `/login` · `/logout` | ทุกคน | 201 / 200 + cookie / 204 |
| GET | `/api/auth/me` | ทุกคน | ผู้ใช้ หรือ `null` |
| GET | `/api/rooms` | login | รายการห้อง |
| POST | `/api/rooms` | admin | 201, 409 ชื่อซ้ำ |
| GET | `/api/schedule?date=YYYY-MM-DD` | login | ทุกห้องพร้อมการจองของวันนั้น |
| POST | `/api/bookings` | login | 201, 422 ผิดกฎ, 409 `slot_taken` |
| GET | `/api/bookings/mine` | login | การจองที่ยังไม่จบ |
| DELETE | `/api/bookings/{id}` | เจ้าของ / admin | 204, 404, 409 จบไปแล้ว |
| GET | `/healthz` | (ภายใน) | 200 / 503 |

error ทุกตัวมีรูปแบบเดียว: `{"error": {"code": "...", "message": "...", "fields": {...}}}`

## Production

- `go build -o bookroom-api ./cmd/api` ได้ไฟล์เดียว (migration ฝังอยู่ข้างใน) ให้ฟังที่ `127.0.0.1` หรือเครือข่ายภายใน
- `npm run build` ได้ `frontend/.output/` รันด้วย `node .output/server/index.mjs` ตั้ง `NUXT_API_BASE` ชี้ไป Go
- วาง Caddy หรือ Nginx ทำ HTTPS ด้านหน้า Nuxt, ตั้ง `COOKIE_SECURE=true`, ไม่ตั้ง `SEED_PASSWORD`, สำรองฐานข้อมูลด้วย `pg_dump`
