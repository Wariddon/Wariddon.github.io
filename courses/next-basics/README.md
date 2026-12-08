# Next.js App Router Fundamentals (Next 16) — ร้าน Baan Coffee

โปรเจกต์ประกอบบทเรียน Workspace หัวข้อ **Next.js App Router Fundamentals**
→ https://wariddon.github.io/workspace.html#shelf-27

ครอบคลุมพื้นฐานที่ทุกคอร์ส Next.js สอน (routing, Link, Server/Client Component, dynamic route,
data fetching, loading/error, Route Handler, metadata) แล้วเติมส่วนที่งานจริงต้องใช้แต่มักถูกข้าม:
caching + revalidate, Server Actions + validation, `proxy.ts` + session, security headers,
ฐานข้อมูลจริง (SQLite ที่มากับ Node 24), smoke test และเช็คลิสต์ตรวจโค้ดที่ AI เขียน

## เริ่มต้น

ต้องมี Node.js 24 ขึ้นไป (ใช้ `node:sqlite`)

```powershell
cd courses/next-basics
npm install
Copy-Item .env.example .env.local     # แล้วแก้ ADMIN_PASSWORD
npm run dev                           # http://localhost:3200
```

ทดสอบแบบ production:

```powershell
npm run build                         # ดูตาราง route: ○ static / ● SSG / ƒ dynamic
npm start
npm run smoke                         # อีกหน้าต่าง: ตรวจ 16 ข้อ
```

## โครงสร้าง

```
app/
  layout.tsx                 root layout + metadata template + เมนู
  page.tsx                   หน้าแรก (Server Component, ISR 60 วินาที)
  about/page.tsx             /about (static)
  (shop)/products/           route group — ไม่โผล่ใน URL
    page.tsx                 /products ค้นหาด้วย searchParams
    loading.tsx error.tsx    สถานะโหลด / error boundary
    [slug]/page.tsx          /products/latte (SSG + generateMetadata + notFound)
    [slug]/actions.ts        Server Action ส่งรีวิว
  api/products/route.ts      Route Handler GET/POST
  login/ admin/              เข้าสู่ระบบ + หน้าหลังร้าน
  sitemap.ts robots.ts       /sitemap.xml /robots.txt
proxy.ts                     (Next 16: เดิมชื่อ middleware.ts) กัน /admin
lib/db.ts                    SQLite (data/shop.db สร้างเองตอนรันครั้งแรก)
lib/products.ts              ทุก query ของร้านอยู่ที่นี่ (server-only)
lib/session.ts               session ใน cookie httpOnly
components/                  Client Components (nav-link, add-to-cart, review-form)
scripts/smoke.mjs            ทดสอบแอปที่รันอยู่ ไม่ต้องลงไลบรารีเพิ่ม
```

แรงบันดาลใจหัวข้อ: วิดีโอ "พื้นฐาน NextJS ในยุค AI ปี 2026" ของช่อง MilerDev
https://www.youtube.com/watch?v=m2-KKOlF4ZM
