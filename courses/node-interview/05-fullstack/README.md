# 05 — Fullstack: Nuxt (หน้าบ้าน) ⇄ Next.js (หลังบ้าน)

```
 Browser
   │  http://localhost:3000
   ▼
┌─────────────────────────┐   วิธีที่ 1: เรียกตรง (ต้องมี CORS)    ┌──────────────────────────┐
│  frontend-nuxt  :3000   │ ─────────────────────────────────────▶ │  backend-next  :3001     │
│  Vue 3 + Nuxt 4 (SSR)   │                                        │  Next.js Route Handlers  │
│                         │   วิธีที่ 2: /backend/** proxy          │  /api/todos  /api/health │
│  routeRules proxy ──────┼───────────────────────────────────────▶│  lib/db.js (in-memory)   │
└─────────────────────────┘                                        └──────────────────────────┘
```

## วิธีรัน (เปิด 2 terminal)

> ต้องใช้ Node 20.9+ (`nvm use 22`)

```powershell
# Terminal 1 — Backend
cd C:\Nodejs\05-fullstack\backend-next
npm install
npm run dev
# ทดสอบ: เปิด http://localhost:3001/api/todos

# Terminal 2 — Frontend
cd C:\Nodejs\05-fullstack\frontend-nuxt
npm install
npm run dev
# เปิด http://localhost:3000
```

Production build:
```powershell
cd backend-next;  npm run build; npm start          # :3001
cd frontend-nuxt; npm run build; node .output/server/index.mjs   # :3000
```

## โครงสร้างไฟล์

### backend-next (Next.js 16, App Router, JavaScript)
```
backend-next/
├── app/
│   ├── layout.js                 root layout (React)
│   ├── page.js                   หน้าแรก — รายการ endpoint
│   └── api/
│       ├── health/route.js       GET /api/health
│       └── todos/
│           ├── route.js          GET, POST   /api/todos
│           └── [id]/route.js     GET, PATCH, DELETE /api/todos/:id  (dynamic route)
├── lib/
│   ├── cors.js                   ตอบ CORS header + OPTIONS preflight
│   └── db.js                     in-memory repository (เปลี่ยนเป็น DB จริงได้)
├── jsconfig.json                 alias @/ → root
└── next.config.mjs
```
- **Route Handler**: export ฟังก์ชันชื่อ `GET/POST/PATCH/DELETE/OPTIONS` จากไฟล์ `route.js` → ได้ endpoint เลย
- ใช้ Web standard `Request` / `Response` (`request.json()`, `Response.json()`)
- Next 15+: `params` เป็น Promise → `const { id } = await params`

### frontend-nuxt (Nuxt 4)
```
frontend-nuxt/
├── app/
│   ├── app.vue                   layout หลัก + <NuxtPage/>
│   ├── composables/useApi.js     $fetch.create(baseURL) + todo API layer (auto-import)
│   └── pages/
│       ├── index.vue             /               CRUD todo — เรียก :3001 ตรง (CORS)
│       ├── proxy.vue             /proxy          เรียกผ่าน /backend/** proxy
│       └── fetch-methods.vue     /fetch-methods  useFetch vs useAsyncData vs $fetch
└── nuxt.config.ts                runtimeConfig.public.apiBase + routeRules proxy
```

## Flow ของ request (index.vue)
1. เปิด `/` → **Nuxt server** รัน `useFetch('/api/todos')` → ยิงไป Next :3001 (server-to-server ไม่มี CORS)
2. Nuxt render HTML พร้อมข้อมูล ส่งให้ browser (SSR) + แนบ payload ให้ Vue hydrate ไม่ต้องยิงซ้ำ
3. ผู้ใช้กด "เพิ่ม" → **browser** ยิง `POST http://localhost:3001/api/todos`
   - คนละ origin + `Content-Type: application/json` → browser ส่ง **OPTIONS preflight** ก่อน
   - Next ตอบ `Access-Control-Allow-Origin: http://localhost:3000` → browser ยอมส่ง POST จริง
4. `refresh()` → โหลด list ใหม่

ลองปิด CORS ดู: แก้ `.env.local` ของ backend เป็น `CORS_ORIGIN=http://example.com` แล้ว restart → หน้า `/` จะโหลดได้ (SSR) แต่กดเพิ่มไม่ได้ (ดู error ใน DevTools Console) ส่วนหน้า `/proxy` ยังใช้ได้ปกติ — เข้าใจ CORS ทันที

## แบบฝึกหัดต่อยอด
1. เพิ่ม field `priority` (low/medium/high) ทั้ง backend validation และ dropdown ฝั่ง Nuxt
2. เพิ่ม `GET /api/todos?page=1&limit=5` (pagination) แล้วทำปุ่ม next/prev
3. เพิ่ม auth: backend เช็ค `Authorization: Bearer xxx`, Nuxt แนบ header ใน `onRequest` ของ `useApi`
4. เปลี่ยน `lib/db.js` ไปใช้ Redis (`ioredis`) หรือ PostgreSQL + Prisma
5. เขียน `Dockerfile` ให้ทั้งสองตัว แล้วทำ `docker-compose.yml`

## Next vs Nuxt 🎯
| | Next.js | Nuxt |
|---|---|---|
| UI library | React | Vue |
| Routing | `app/` (App Router) | `app/pages/` |
| API ฝั่ง server | `app/api/**/route.js` | `server/api/**.ts` (Nitro) |
| ดึงข้อมูล | Server Components + `fetch`, `use` | `useFetch`, `useAsyncData`, `$fetch` |
| Rendering | SSR, SSG, ISR, RSC | SSR, SSG, SWR/ISR ผ่าน routeRules |
| Server engine | Node / Edge runtime | Nitro (deploy ได้หลาย platform) |

ในงานจริงมักใช้ framework เดียวทำทั้งหน้าบ้าน+API ได้ แต่การแยกแบบนี้เจอบ่อยเมื่อ backend เป็นทีมอื่น หรือเป็น microservice (Spring Boot / Go) — Nuxt ก็ต่อแบบเดียวกันเป๊ะ แค่เปลี่ยน `apiBase`
