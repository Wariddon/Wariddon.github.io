# คอร์ส Python + Data Structures + HTTP + FastAPI สำหรับเตรียมสัมภาษณ์

```
python-interview
├── 00-setup/            ติดตั้ง Python, venv, pip/uv, รันไฟล์
├── 01-basics/           ตัวแปร → type → control flow → function → collection → iterator → class → error → module → typing → async → stdlib
├── 02-data-structures/  List, Stack, Queue/Deque, Linked List, Hash Map/Set, BST, Heap, Graph, Trie + LRU
├── 03-algorithms/       Big-O + Sorting + Searching, Recursion/DP, Two Pointers/Sliding Window, โจทย์ยอดฮิต
├── 04-http/             http.server + urllib, httpx, FastAPI พื้นฐาน, สรุป HTTP
├── 05-fullstack/        FastAPI + SQLite: CRUD, pagination, CORS, error format + pytest
├── 06-mock-tests/       ข้อสอบจำลอง: coding test มีตัวตรวจ, SQL, code review
└── INTERVIEW.md         คำถามสัมภาษณ์ Python/DS/HTTP/FastAPI พร้อมคำตอบ
```

บทเรียนฉบับอ่านง่าย (มีคำอธิบาย แบบฝึกหัด และเฉลย) อยู่ที่
https://wariddon.github.io/workspace.html#shelf-26

## เริ่มต้น (Windows PowerShell)

```powershell
py --version                         # ต้องได้ 3.12 ขึ้นไป
cd courses\python-interview
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt

python 01-basics/01_variables.py     # รันทีละไฟล์ อ่าน comment แล้วลองแก้
python scripts/run_all.py            # รันทุกไฟล์ในหมวด 01–04 ว่าผ่านหมด
python -m pytest 05-fullstack -q     # เทสต์ของ FastAPI app
```

แต่ละไฟล์อ่านจากบนลงล่าง comment ภาษาไทยอธิบาย และใช้ `check(label, ได้, ควรได้)` ตรวจผลทุกจุด
ถ้าผลไม่ตรงจะหยุดทันทีพร้อมบอกว่าได้อะไร หัวข้อที่มี 🎯 คือคำถามที่เจอบ่อยตอนสัมภาษณ์
