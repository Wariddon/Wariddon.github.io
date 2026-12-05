# 04 — HTTP ใน Node.js

| ไฟล์ | เรื่อง | รัน |
|---|---|---|
| 01-native-http-server.js | สร้าง REST API ด้วย `node:http` ล้วน ๆ (ไม่มี framework) | `npm run http:server` → http://localhost:4000 |
| 02-fetch-client.js | เรียก API ด้วย `fetch` (built-in ตั้งแต่ Node 18) — GET/POST/headers/timeout/retry | `npm run http:client` (ต้องเปิด server ก่อน) |
| 03-axios-client.js | `axios` — instance, interceptor, error handling, cancel | `npm run http:axios` (ต้องเปิด server ก่อน) |
| 04-express-server.js | Express 5 — routing, middleware, validation, error handler, CORS | `npm run http:express` → http://localhost:4001 |
| 05-http-cheatsheet.md | Method, Status code, Header, CORS, REST vs GraphQL, Auth | อ่าน |
| requests.http | ไฟล์ยิง request ด้วย VS Code extension "REST Client" | เปิดใน VS Code |

## เปรียบเทียบ HTTP client 🎯

| | `fetch` (built-in) | `axios` | `node:http` / `https` |
|---|---|---|---|
| ติดตั้ง | ไม่ต้อง (Node 18+) | `npm i axios` | ไม่ต้อง |
| แปลง JSON | ต้อง `await res.json()` เอง | อัตโนมัติ (`res.data`) | ต้องต่อ chunk + `JSON.parse` เอง |
| HTTP 4xx/5xx | **ไม่ throw** ต้องเช็ค `res.ok` | **throw** อัตโนมัติ | ไม่ throw |
| timeout | `AbortSignal.timeout(ms)` | `timeout: ms` | `req.setTimeout` |
| interceptor | ไม่มี (เขียน wrapper เอง) | มี (request/response) | ไม่มี |
| ใช้ใน browser | ได้ | ได้ | ไม่ได้ |

อื่น ๆ ที่ควรรู้ชื่อ: `undici` (engine ของ fetch ใน Node, เร็วมาก), `got`, `ky`, `ofetch` (ตัวที่ Nuxt ใช้ใน `$fetch`)

## เปรียบเทียบ HTTP server framework

| | `node:http` | Express | Fastify | NestJS | Next.js Route Handler |
|---|---|---|---|---|---|
| แนว | ต่ำสุด | minimal + middleware | เร็ว + schema | OOP/DI แบบ Spring Boot | fullstack (React) |
| เหมาะ | เรียนรู้พื้นฐาน | API ทั่วไป | API performance สูง | ระบบใหญ่/ทีมใหญ่ | BFF / API ของเว็บ Next |
