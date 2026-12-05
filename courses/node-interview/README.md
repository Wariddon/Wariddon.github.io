# คอร์ส Node.js + Data Structures + Fullstack (Nuxt ⇄ Next) สำหรับเตรียมสัมภาษณ์

```
C:\Nodejs
├── 00-setup/            วิธีติดตั้ง / สร้างโปรเจค / รันโปรเจค / npm
├── 01-basics/           ตัวแปร → type → function → object/array → class → async → module → error → node core
├── 02-data-structures/  Array, Stack, Queue, Linked List, Doubly LL, Hash Map, Set, BST, Heap, Graph, Trie
├── 03-algorithms/       Big-O, Sorting, Searching, Recursion, Two Pointers, Sliding Window, โจทย์สัมภาษณ์ยอดฮิต
├── 04-http/             node:http, fetch, axios, express, http status/headers/CORS
├── 05-fullstack/
│   ├── backend-next/    Next.js (API Route Handlers) — พอร์ต 3001
│   └── frontend-nuxt/   Nuxt (หน้าเว็บ) — พอร์ต 3000 เรียก API ไปที่ backend
└── INTERVIEW.md         คำถามสัมภาษณ์ Node/JS/DS/HTTP/Next/Nuxt พร้อมคำตอบ
```

## ⚠️ ขั้นแรกสุด: เช็คเวอร์ชัน Node

เครื่องคุณใช้ **nvm-windows** และเหมือนจะมี Node เวอร์ชันเก่ามาก (v9.9.0) ค้างอยู่
Next.js 16 / Nuxt 4 ต้องใช้ **Node 20.9 ขึ้นไป** (แนะนำ 22 LTS)

```powershell
node -v              # ดูเวอร์ชันปัจจุบัน
nvm list             # ดูเวอร์ชันที่ติดตั้งไว้
nvm install 22       # ติดตั้ง Node 22 LTS
nvm use 22           # สลับไปใช้ (ต้องเปิด PowerShell แบบ Administrator)
node -v              # ควรได้ v22.x.x
```

## วิธีเรียน (ทำตามลำดับ)

```powershell
cd C:\Nodejs
npm install                          # ติดตั้ง axios / express ที่บทที่ 04 ใช้

node 01-basics/01-variables.js       # รันทีละไฟล์ อ่าน comment แล้วลองแก้โค้ดเล่น
npm run basics                       # หรือรันทั้งหมวดรวดเดียว
npm run ds                           # รันหมวด Data Structures
npm run algo                         # รันหมวด Algorithms
npm test                             # รันทุกไฟล์ในหมวด 01-03 เช็คว่าไม่มีอะไรพัง
```

แต่ละไฟล์ออกแบบให้ **อ่านจากบนลงล่าง** — comment ภาษาไทยอธิบาย, `console.log` แสดงผลให้ดู
หัวข้อที่มี 🎯 = มักถูกถามตอนสัมภาษณ์

ทิป: ใช้ `node --watch 01-basics/01-variables.js` แล้วแก้ไฟล์ จะรันใหม่ให้อัตโนมัติทุกครั้งที่ save

## Fullstack (Nuxt ⇄ Next)

```powershell
# Terminal 1 — Backend
cd C:\Nodejs\05-fullstack\backend-next
npm install
npm run dev          # http://localhost:3001/api/health

# Terminal 2 — Frontend
cd C:\Nodejs\05-fullstack\frontend-nuxt
npm install
npm run dev          # http://localhost:3000
```

รายละเอียดอยู่ใน `05-fullstack/README.md`

## แผนเรียนแนะนำ (ประมาณ 7 วัน)

| วัน | หัวข้อ |
|---|---|
| 1 | 00-setup + 01-basics ไฟล์ 01–05 |
| 2 | 01-basics ไฟล์ 06–11 (เน้น async / event loop 🎯) |
| 3 | 02-data-structures 01–05 (Array, Stack, Queue, Linked List) |
| 4 | 02-data-structures 06–11 (Hash, Tree, Heap, Graph, Trie) |
| 5 | 03-algorithms ทั้งหมด + ฝึกเขียนเองโดยไม่ดูเฉลย |
| 6 | 04-http + 05-fullstack |
| 7 | INTERVIEW.md — ซ้อมตอบออกเสียง |
