# คำถามสัมภาษณ์ Node.js / JavaScript / Data Structures / HTTP / Next / Nuxt

> วิธีซ้อม: ปิดคำตอบ อ่านคำถาม → พูดตอบออกเสียง 30–60 วินาที → เปิดดูเทียบ
> ตัวเลขในวงเล็บ = ไฟล์ที่มีตัวอย่างโค้ด

---

## A. JavaScript Core

**1. var / let / const ต่างกันยังไง?** (01-basics/01)
var = function scope, hoist แล้วเป็น `undefined`, ประกาศซ้ำได้ · let/const = block scope, อยู่ใน TDZ ก่อนประกาศ · const re-assign ไม่ได้ แต่ข้างใน object ยังแก้ได้

**2. `==` กับ `===`?** (02)
`==` แปลงชนิดก่อนเทียบ, `===` เทียบทั้งชนิดและค่า → ใช้ `===` เสมอ (ยกเว้น `x == null` เพื่อเช็คทั้ง null/undefined)

**3. ชนิดข้อมูลมีอะไรบ้าง? primitive กับ reference ต่างกันยังไง?** (02)
primitive 7 ชนิด (string, number, bigint, boolean, undefined, null, symbol) copy by value · object copy by reference → แก้ตัวหนึ่งกระทบอีกตัว · shallow copy `{...obj}` vs deep copy `structuredClone`

**4. Closure คืออะไร ยกตัวอย่างใช้งานจริง** (04)
ฟังก์ชันที่จำตัวแปรจาก scope ที่มันถูกสร้าง แม้ scope นั้นจบไปแล้ว · ใช้ทำ private state (counter), memoize, once, debounce, factory function

**5. `this` ทำงานยังไง? arrow function ต่างจาก function ปกติยังไง?** (04)
function ปกติ: `this` ขึ้นกับวิธีเรียก (`obj.fn()` → obj) · arrow: ไม่มี `this` ของตัวเอง ใช้ของ scope รอบนอก · `call/apply/bind` กำหนด `this` เอง

**6. Hoisting คืออะไร?** (01, 04)
การที่ declaration ถูกยกไปบนสุดของ scope ก่อนรัน · function declaration ถูกยกทั้งตัว · var ยกแต่ค่าเป็น undefined · let/const/class ยกแต่อยู่ใน TDZ

**7. Prototype / prototype chain?** (07)
ทุก object มี link ไป prototype ถ้าหา property ไม่เจอจะไล่ขึ้นไปจนถึง `Object.prototype` → `null` · `class` เป็น syntax sugar ของ prototype

**8. Debounce vs Throttle?** (04)
debounce = รอให้หยุดเรียกก่อนค่อยทำครั้งเดียว (search box) · throttle = ทำได้ไม่เกิน 1 ครั้งต่อช่วงเวลา (scroll, resize)

**9. map / filter / reduce / forEach ต่างกันยังไง?** (06)
map คืน array ใหม่ขนาดเท่าเดิม · filter คืนเฉพาะที่ผ่าน · reduce ยุบเป็นค่าเดียว · forEach ไม่คืนค่า และ await ข้างในไม่รอ

**10. Shallow vs deep copy?** (02, 03-algo/04)
spread/Object.assign = ชั้นเดียว · `structuredClone` / เขียน recursive deepClone (ระวัง circular ref)

---

## B. Node.js

**11. Node.js คืออะไร ทำไม single-thread ถึงรับ request ได้เยอะ?** (00-setup)
JS runtime บน V8 + libuv · โค้ด JS รันบน thread เดียว แต่ I/O (network, file, DB) ถูกส่งให้ OS/thread pool ทำแบบ non-blocking แล้ว callback กลับมาผ่าน event loop → thread หลักไม่ต้องรอ

**12. อธิบาย Event Loop** 🔥 (08)
phases: timers → pending callbacks → poll (I/O) → check (setImmediate) → close · ระหว่างแต่ละ callback จะเคลียร์ `process.nextTick` queue แล้วตามด้วย microtask (Promise) queue จนหมด
ลำดับ: sync → nextTick → Promise.then → setTimeout/setImmediate

**13. setTimeout(fn,0) vs setImmediate vs process.nextTick?** (08)
nextTick = ก่อน microtask ทันทีหลัง operation ปัจจุบัน · setImmediate = check phase · setTimeout 0 = timers phase รอบถัดไป · ใน I/O callback setImmediate มาก่อนเสมอ

**14. Callback → Promise → async/await วิวัฒนาการยังไง?** (08)
callback hell + error-first → Promise (chain, `.catch` จุดเดียว) → async/await (อ่านเหมือน sync, ใช้ try/catch)

**15. Promise.all / allSettled / race / any?** (08)
all = รอทุกตัว พังตัวเดียวพังหมด · allSettled = รอทุกตัวคืนสถานะ · race = ตัวแรกที่จบ (ทำ timeout) · any = ตัวแรกที่สำเร็จ

**16. ทำงาน CPU หนักใน Node ยังไงไม่ให้ block?** (11)
`worker_threads`, แยกเป็น service อื่น, ใช้ queue (Kafka/BullMQ) ให้ worker process ทำ, หรือแบ่งงานเป็นชิ้นด้วย `setImmediate`

**17. Stream คืออะไร ทำไมต้องใช้?** (11)
ประมวลผลข้อมูลทีละ chunk ไม่ต้องโหลดทั้งก้อนเข้า memory · 4 แบบ Readable/Writable/Duplex/Transform · มี backpressure · ใช้กับไฟล์ใหญ่, upload/download, proxy

**18. EventEmitter?** (11, 03-algo/06)
pattern pub/sub ในตัว Node (`on`, `once`, `emit`, `off`) · http server, stream ล้วน extend จากมัน · ระวัง memory leak ถ้า add listener ไม่ลบ

**19. CommonJS vs ES Modules?** (09)
require/module.exports (sync, runtime) vs import/export (static, async, tree-shaking, top-level await) · เปิด ESM ด้วย `"type": "module"` หรือ `.mjs`

**20. จัดการ error ใน Node ยังไง?** (10)
try/catch กับ async/await · custom Error class มี status/code · error middleware รวมศูนย์ · `unhandledRejection` / `uncaughtException` → log แล้ว exit ให้ orchestrator restart

**21. package.json / package-lock / semver?** (00-setup)
`^1.2.3` = <2.0.0 · `~1.2.3` = <1.3.0 · lock file ล็อคเวอร์ชันทั้ง tree ต้อง commit · `npm ci` ใน CI

**22. Graceful shutdown?** (04-http/01)
ฟัง SIGTERM → `server.close()` หยุดรับ request ใหม่ → รอ request เดิมเสร็จ → ปิด DB/Kafka/Redis connection → exit · สำคัญบน Kubernetes (rolling update)

**23. Memory leak ใน Node เกิดจากอะไร?**
global variable/cache ที่โตไม่หยุด (ใช้ LRU+TTL), event listener ไม่ถูกลบ, closure จับ object ใหญ่, timer ไม่ clear · debug ด้วย `--inspect` + heap snapshot

**24. Scale Node app ยังไง?**
cluster/PM2 ใช้หลาย core · บน K8s นิยม 1 process/pod แล้ว HPA · stateless (session ไป Redis) · cache (Redis) · queue แยกงานหนัก

---

## C. Data Structures & Algorithms

**25. Big-O ของ operation ต่าง ๆ?** (03-algo/01, 02-ds/README)

**26. Array vs Linked List?** (02-ds/01, 04)
Array: index O(1), insert หัว/กลาง O(n), memory ต่อกัน (cache-friendly) · Linked List: insert/delete หัว O(1), access O(n), ใช้ memory เก็บ pointer เพิ่ม

**27. Stack vs Queue + ตัวอย่างใช้งาน?** (02, 03)
Stack LIFO: call stack, undo, ตรวจวงเล็บ, DFS · Queue FIFO: job queue, BFS, message broker · ทำไมไม่ใช้ `shift()` → O(n)

**28. Hash table ทำงานยังไง? collision แก้ยังไง?** (06)
hash(key) → index · collision: chaining / open addressing · load factor สูง → rehash · เฉลี่ย O(1) แย่สุด O(n)

**29. Map vs Object?** (05, 06)
Map: key อะไรก็ได้, เรียงตามลำดับใส่, มี `.size`, เพิ่ม/ลบบ่อยเร็วกว่า · Object: key เป็น string/symbol, ใช้เป็น record/JSON

**30. BFS vs DFS?** (08, 10)
BFS ใช้ queue ไปทีละชั้น → shortest path (unweighted) · DFS ใช้ stack/recursion ลงลึก → หา path, cycle, topological sort

**31. Heap ใช้ทำอะไร?** (09)
priority queue, top-K, merge K sorted, Dijkstra, scheduler · push/pop O(log n), peek O(1)

**32. ออกแบบ LRU Cache** 🔥 (12)
HashMap + Doubly Linked List → get/put O(1) · หรือ JS Map (จำลำดับ insert)

**33. โจทย์ที่ควรเขียนได้ภายใน 10–15 นาที**
Two Sum · Valid Parentheses · Reverse Linked List · Merge Two Sorted Lists · Detect Cycle · Binary Search · Max Subarray (Kadane) · Best Time to Buy Stock · Longest Substring w/o Repeat · Group Anagrams · Merge Intervals · Number of Islands · Level Order Traversal · Validate BST · Implement Promise.all · Debounce · Deep Clone · Flatten array

---

## D. HTTP / API

**34. HTTP method ต่าง ๆ, idempotent คืออะไร?** (04-http/05)
**35. 401 vs 403?** — ยังไม่ login vs login แล้วไม่มีสิทธิ์
**36. CORS คืออะไร แก้ยังไง?** 🔥 (04-http/05, 05-fullstack)
browser บล็อก cross-origin · server ตอบ `Access-Control-Allow-*` · preflight OPTIONS · หรือใช้ proxy ให้เป็น same-origin
**37. fetch vs axios?** (04-http/README)
fetch ไม่ throw เมื่อ 4xx/5xx, ต้อง `.json()` เอง · axios throw อัตโนมัติ, มี interceptor, timeout config
**38. Middleware ใน Express คืออะไร?** (04-http/04)
ฟังก์ชัน `(req,res,next)` ที่ต่อกันเป็น pipeline · error middleware มี 4 parameter
**39. JWT vs Session?**
JWT stateless, scale ง่าย, revoke ยาก · Session stateful (เก็บใน Redis), revoke ง่าย
**40. ทำ retry ยังไงให้ปลอดภัย?** (08, 04-http/02)
retry เฉพาะ 5xx/429/timeout, exponential backoff + jitter, จำกัดจำนวน, request ที่ไม่ idempotent ต้องมี idempotency key
**41. REST vs GraphQL vs gRPC?** (04-http/05)

---

## E. Next.js / Nuxt / Fullstack

**42. SSR / SSG / CSR / ISR ต่างกันยังไง?**
CSR = browser render (SEO แย่, โหลดแรกช้า) · SSR = server render ทุก request · SSG = render ตอน build · ISR = SSG แล้ว revalidate เป็นระยะ

**43. Hydration คืออะไร?**
server ส่ง HTML มาก่อน แล้ว JS ฝั่ง browser "เกาะ" เข้ากับ HTML นั้นให้ interactive · hydration mismatch = HTML server กับ client ไม่ตรงกัน (เช่นใช้ `Date.now()` / `window` ตอน render)

**44. Next.js Route Handler คืออะไร?** (05-fullstack/backend-next)
ไฟล์ `app/api/**/route.js` export ฟังก์ชันตามชื่อ HTTP method ใช้ Web `Request`/`Response`

**45. React Server Component vs Client Component?**
RSC render บน server เท่านั้น ไม่ส่ง JS ไป browser, เข้าถึง DB ได้ตรง · Client Component (`'use client'`) ใช้ state/effect/event ได้

**46. useFetch vs $fetch vs useAsyncData ใน Nuxt?** (05-fullstack/frontend-nuxt/fetch-methods.vue)

**47. ต่อ frontend กับ backend คนละ origin มีกี่วิธี?** (05-fullstack)
CORS ฝั่ง backend · proxy ฝั่ง frontend (Nuxt routeRules / Next rewrites) · API gateway / reverse proxy (nginx) ให้อยู่ใต้ domain เดียว

**48. เก็บ secret / config ยังไง?**
env variable (`.env.local` ไม่ commit) · Nuxt `runtimeConfig` (public = ส่งไป browser ได้ / private = server เท่านั้น) · Next: `NEXT_PUBLIC_` prefix = ไป browser · production ใช้ K8s Secret / Azure Key Vault

---

## F. เชื่อมกับประสบการณ์ตัวเอง (เตรียมไว้พูด)
- ระบบ notification/chatbot: เล่าว่าถ้าทำด้วย Node จะใช้ EventEmitter/stream, Kafka consumer (kafkajs), Redis (ioredis) ยังไง
- idempotent consumer (Set/Redis), retry + backoff, rate limit OTP (sliding window), priority queue ของ notification (heap) — มีตัวอย่างในคอร์สนี้แล้ว
- เปรียบเทียบ Node กับ Java/Spring Boot และ Go ที่ใช้อยู่: thread-per-request vs event loop vs goroutine
