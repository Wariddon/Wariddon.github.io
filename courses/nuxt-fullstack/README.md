# FixIt — ระบบแจ้งซ่อม Nuxt 4 Full Stack

โปรเจกต์ประกอบคอร์ส **Nuxt 4 Full Stack** ใน Workspace: Nuxt ทำทั้งหน้าเว็บ (Vue, SSR) และ API (Nitro)
ในโปรเจกต์เดียว เก็บข้อมูลใน SQLite ผ่าน `node:sqlite` ที่มากับ Node 24 (ไม่ต้องลง database server)

ทำได้จริง: สมัคร/เข้าสู่ระบบ (session ในฐานข้อมูล + cookie httpOnly), แจ้งซ่อม, ค้นหา/กรอง/แบ่งหน้า,
เจ้าหน้าที่รับงาน เปลี่ยนสถานะ มอบหมายงาน, ตอบกลับ, ผู้ใช้ทั่วไปเห็นเฉพาะเรื่องของตัวเอง

## เริ่มใช้งาน

ต้องใช้ Node 22.13 ขึ้นไป (แนะนำ 24)

```powershell
npm install
Copy-Item .env.example .env
npm run dev            # http://localhost:3400
```

บัญชีตัวอย่าง (สร้างอัตโนมัติเมื่อฐานข้อมูลว่างและตั้ง `NUXT_SEED_PASSWORD` ไว้): `agent@fixit.local` (เจ้าหน้าที่),
`agent2@fixit.local`, `user@fixit.local` (ผู้แจ้ง) รหัสผ่านตามค่า `NUXT_SEED_PASSWORD` ใน `.env`

## Production + ทดสอบ

```powershell
npm run build
$env:NUXT_DB_PATH = "./data/fixit.db"; $env:NUXT_SEED_PASSWORD = "fixit-demo-123"; $env:PORT = "3400"
npm start              # node .output/server/index.mjs
npm run smoke          # อีกหน้าต่าง: ทดสอบ 26 ข้อผ่าน HTTP จริง
```

`.output/` คือทุกอย่างที่ต้องใช้รันจริง (ไม่ต้องมี node_modules) ใน production อย่าตั้ง `NUXT_SEED_PASSWORD`
และให้ `NUXT_DB_PATH` ชี้ไปดิสก์ที่ไม่หายเมื่อ deploy ใหม่

## โครงสร้าง

```
app/                    ฝั่งหน้าเว็บ (Vue)
  pages/                ไฟล์ = URL: index, login, register, tickets/index, tickets/new, tickets/[id]
  layouts/default.vue   กรอบทุกหน้า (เมนู, ผู้ใช้)
  components/           StatusBadge, AppPager (auto-import)
  composables/useAuth   สถานะผู้ใช้ด้วย useState
  middleware/           auth (ต้อง login), guest (login แล้วไม่ต้องเห็นฟอร์ม)
  plugins/auth.server   โหลดผู้ใช้จาก cookie ตอน SSR
  utils/errors.ts       แปลง error จาก API เป็นข้อความในฟอร์ม
  error.vue             หน้า 404 / 500
server/                 ฝั่ง API (Nitro)
  api/                  ไฟล์ = endpoint: auth/*, tickets/*, agents
  utils/                db (เปิดฐานข้อมูล + migrate), session, password, validate, tickets
  database/migrations   schema แบบเพิ่มเวอร์ชัน
  plugins/seed.ts       ข้อมูลตัวอย่างตอนฐานข้อมูลว่าง
shared/utils/schemas.ts กฎตรวจข้อมูล (zod) ใช้ร่วมกันทั้ง app และ server
scripts/smoke.mjs       ทดสอบทั้งระบบ
```

## API

| Method | Path | สิทธิ์ | หมายเหตุ |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | ทุกคน | 201, 409 อีเมลซ้ำ, 422 ข้อมูลผิด |
| POST | `/api/auth/login` · `/logout` | ทุกคน | 401 ข้อความเดียวกันทั้งอีเมลไม่มีและรหัสผิด |
| GET | `/api/auth/me` | ทุกคน | ผู้ใช้ปัจจุบันหรือ `null` |
| GET | `/api/tickets?q=&status=&page=&mine=1` | login | ผู้แจ้งเห็นของตัวเอง, agent เห็นทั้งหมด |
| POST | `/api/tickets` | login | 201 + Location |
| GET | `/api/tickets/:id` | เจ้าของ / agent | คนอื่นได้ 404 |
| PATCH | `/api/tickets/:id` | เจ้าของ (title/body ตอน open) / agent (status, assigneeId) | 403, 409 |
| POST | `/api/tickets/:id/comments` | เจ้าของ / agent | 409 เมื่อปิดงานแล้ว |
| GET | `/api/agents` | agent | รายชื่อเจ้าหน้าที่ |
