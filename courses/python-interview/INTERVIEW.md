# คำถามสัมภาษณ์ Python / DS / HTTP / FastAPI พร้อมคำตอบสั้น

ตอบให้ได้ในประโยคแรก แล้วค่อยขยายด้วยตัวอย่างจากงานจริง

## Python

1. **list กับ tuple ต่างกันอย่างไร** — list แก้ได้ (mutable), tuple แก้ไม่ได้ จึง hash ได้และใช้เป็น key ของ dict หรือสมาชิก set ได้ tuple ใช้กับข้อมูลที่มีโครงคงที่ เช่นพิกัด (x, y)
2. **`==` กับ `is`** — `==` เทียบค่า, `is` เทียบว่าเป็น object เดียวกัน ใช้ `is` กับ `None` เท่านั้น
3. **ทำไม default argument เป็น `[]` แล้วพัง** — default ถูกสร้างครั้งเดียวตอน `def` ทุกการเรียกจึงใช้ list เดียวกัน ใช้ `None` แล้วสร้างข้างใน
4. **shallow copy กับ deep copy** — shallow คัดลอกเปลือกนอก ของข้างในยังแชร์กัน; `copy.deepcopy` คัดลอกทุกชั้น
5. **GIL คืออะไร มีผลอะไร** — ล็อกที่ให้รัน Python bytecode ได้ทีละ thread ต่อ process งาน I/O ใช้ thread/asyncio ได้ดีเพราะ GIL ถูกปล่อยตอนรอ งาน CPU ต้องใช้ multiprocessing (3.13 มี build free-threaded ทดลอง)
6. **asyncio ต่างจาก thread อย่างไร** — asyncio ใช้ thread เดียว สลับงานเฉพาะจุด `await` จึงไม่มี race ระหว่างบรรทัดธรรมดา แต่ถ้าเรียกโค้ดที่ block (time.sleep, requests) จะหยุดทุกงาน
7. **generator คืออะไร ใช้ตอนไหน** — function ที่ `yield` ค่าทีละตัว คำนวณเมื่อถูกขอ ใช้หน่วยความจำคงที่ เหมาะกับไฟล์ใหญ่หรือ stream
8. **decorator ทำงานอย่างไร** — function ที่รับ function แล้วคืน function ใหม่ที่ห่อของเดิม `@d` บน `def f` เท่ากับ `f = d(f)` ใช้ `functools.wraps` เก็บชื่อเดิม
9. **`*args` / `**kwargs`** — รับ positional ที่เหลือเป็น tuple และ keyword ที่เหลือเป็น dict; ตอนเรียกใช้ `*` / `**` แตกค่าออก
10. **dataclass ช่วยอะไร** — สร้าง `__init__`, `__repr__`, `__eq__` ให้ `frozen=True` ทำให้แก้ไม่ได้และ hash ได้
11. **context manager** — object ที่มี `__enter__`/`__exit__` ใช้กับ `with` รับประกันการคืนทรัพยากร (ปิดไฟล์, commit/rollback) แม้มี exception
12. **EAFP vs LBYL** — Python นิยมลองทำแล้วจับ exception (EAFP) เพราะไม่มีช่องว่างระหว่างเช็คกับใช้
13. **dict เร็วเพราะอะไร** — hash table ค้น/ใส่เฉลี่ย O(1) ตั้งแต่ 3.7 รักษาลำดับการใส่
14. **type hints บังคับตอนรันไหม** — ไม่ ใช้กับ mypy/pyright/IDE ถ้าต้องตรวจตอนรันใช้ Pydantic
15. **`__name__ == "__main__"`** — จริงเมื่อไฟล์ถูกรันตรง ๆ ไม่จริงเมื่อถูก import ใช้กันโค้ดทดลองไม่ให้รันตอน import
16. **memory leak ใน Python เกิดได้อย่างไร** — ถือ reference ไว้นาน เช่น cache ไม่จำกัดขนาด, list global ที่โตเรื่อย ๆ, closure ที่จับ object ใหญ่ ตรวจด้วย `tracemalloc`

## Data structures / algorithms

17. **ทำ queue ด้วย list ได้ไหม** — ได้แต่ `pop(0)` เป็น O(n) ใช้ `collections.deque`
18. **heapq เป็น min หรือ max** — min-heap ทำ max ด้วยการใส่ค่าติดลบ หรือ tuple `(-priority, ...)`
19. **LRU cache ออกแบบอย่างไร** — dict + doubly linked list ได้ get/put O(1) ใน Python ใช้ `OrderedDict.move_to_end` หรือ `functools.lru_cache`
20. **BFS กับ DFS ต่างกันตรงไหน** — BFS ใช้ queue ได้เส้นทางสั้นสุด (จำนวนขอบ), DFS ใช้ stack/recursion เหมาะกับหาทุกทาง ตรวจวงวน topological sort
21. **sort ของ Python ใช้อัลกอริทึมอะไร** — Timsort: O(n log n), stable, เร็วกับข้อมูลที่เรียงบางส่วน

## HTTP / API

22. **PUT กับ PATCH** — PUT แทนที่ทั้งก้อนและ idempotent, PATCH แก้บางฟิลด์
23. **401 กับ 403** — 401 ยังไม่รู้ว่าเป็นใคร, 403 รู้แล้วแต่ไม่มีสิทธิ์
24. **CORS คืออะไร** — กติกาของเบราว์เซอร์ที่บล็อกการอ่าน response ข้าม origin เว้นแต่ server อนุญาต ไม่ได้ป้องกัน API จาก client ที่ไม่ใช่เบราว์เซอร์
25. **pagination แบบ offset กับ cursor** — offset ง่ายแต่ช้าเมื่อหน้าลึกและข้อมูลเลื่อนเมื่อมีแถวใหม่; cursor (`WHERE id < last_id`) เร็วและคงที่
26. **ทำ retry อย่างไรให้ปลอดภัย** — retry เฉพาะ error ชั่วคราว (timeout, 5xx), ใช้ exponential backoff + jitter, จำกัดจำนวนครั้ง, และ endpoint ต้อง idempotent หรือมี idempotency key

## FastAPI / Django

27. **FastAPI ต่างจาก Flask/Django อย่างไร** — FastAPI: async, ตรวจข้อมูลด้วย type hints/Pydantic, สร้าง OpenAPI ให้เอง; Flask: เล็ก เลือกเองทุกอย่าง; Django: ครบชุด (ORM, admin, auth, migration) เหมาะกับระบบใหญ่ที่มีหลังบ้าน
28. **Depends ใช้ทำอะไร** — dependency injection: แยก logic ที่ใช้ซ้ำ (DB session, ผู้ใช้ปัจจุบัน, pagination) และ override ได้ในเทสต์
29. **`def` กับ `async def` ใน FastAPI** — `async def` รันบน event loop ห้ามเรียกโค้ดที่ block; `def` ธรรมดาถูกส่งไปรันใน thread pool ให้เอง ถ้าใช้ไลบรารี sync (เช่น sqlite3, requests) ให้ใช้ `def`
30. **N+1 query คืออะไร** — ดึงรายการ 1 ครั้งแล้ว query ลูกทีละแถวอีก N ครั้ง แก้ด้วย JOIN หรือ `select_related`/`prefetch_related` (Django), `selectinload` (SQLAlchemy)
31. **กัน SQL injection อย่างไร** — ส่งค่าผ่าน parameter (`?`, `%s`) ห้ามต่อ string; ชื่อคอลัมน์/ORDER BY ที่มาจากผู้ใช้ให้เลือกจาก whitelist
32. **เก็บรหัสผ่านอย่างไร** — hash แบบช้าและมี salt: argon2/bcrypt/scrypt ห้าม MD5/SHA-256 ตรง ๆ; เทียบด้วย `hmac.compare_digest`

## คำถามที่ควรถามกลับ

- ทีมใช้ Python เวอร์ชันไหน deploy ด้วยอะไร (Docker, K8s, serverless)
- มี code review / CI / test coverage แบบไหน
- งานสัปดาห์แรกของตำแหน่งนี้คืออะไร
