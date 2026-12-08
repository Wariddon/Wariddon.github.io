# =============================================================
# 05 — list, tuple, dict, set, copy, collections, json
# =============================================================
import copy
import json
from collections import Counter, defaultdict, namedtuple
from _check import check

# ---------- 1) list (dynamic array) ----------
xs = [3, 1, 2]
xs.append(4)            # O(1) เฉลี่ย
xs.insert(0, 0)         # O(n) ต้องเลื่อนทุกตัว
check("list", xs, [0, 3, 1, 2, 4])
check("sorted ไม่แก้ของเดิม", (sorted(xs), xs[:2]), ([0, 1, 2, 3, 4], [0, 3]))
xs.sort(reverse=True)   # แก้ในที่เดิม คืน None
check("sort ในที่", xs, [4, 3, 2, 1, 0])
check("slice step", list(range(10))[::3], [0, 3, 6, 9])

# ---------- 2) tuple: immutable, ใช้เป็น key ของ dict ได้ ----------
point = (3, 4)
check("tuple เป็น key", {point: "A"}[(3, 4)], "A")
check("tuple 1 ตัวต้องมี comma", type((1,)).__name__, "tuple")

Point = namedtuple("Point", "x y")
p = Point(1, 2)
check("namedtuple", (p.x, p[1]), (1, 2))

# ---------- 3) dict (hash map, เรียงตามลำดับที่ใส่ตั้งแต่ 3.7) ----------
user = {"name": "ann", "age": 30}
check("get พร้อมค่า default", user.get("email", "-"), "-")
user |= {"age": 31, "city": "BKK"}                # merge (3.9+)
check("merge", list(user.items()), [("name", "ann"), ("age", 31), ("city", "BKK")])
check("setdefault", user.setdefault("tags", []), [])

by_len = defaultdict(list)                          # ไม่ต้องเช็คว่ามี key หรือยัง
for w in ["hi", "yo", "hey"]:
    by_len[len(w)].append(w)
check("defaultdict", dict(by_len), {2: ["hi", "yo"], 3: ["hey"]})

votes = Counter("abracadabra")
check("Counter.most_common", votes.most_common(2), [("a", 5), ("b", 2)])

# ---------- 4) set ----------
a, b = {1, 2, 3}, {2, 3, 4}
check("intersection", a & b, {2, 3})
check("union", a | b, {1, 2, 3, 4})
check("difference", a - b, {1})
check("ลบตัวซ้ำแต่คงลำดับ", list(dict.fromkeys([3, 1, 3, 2, 1])), [3, 1, 2])

# ---------- 5) shallow vs deep copy 🎯 ----------
grid = [[0, 0], [0, 0]]
shallow = grid.copy()
deep = copy.deepcopy(grid)
grid[0][0] = 9
check("shallow ยังแชร์ list ข้างใน", shallow[0][0], 9)
check("deep แยกขาด", deep[0][0], 0)

bad_grid = [[0] * 2] * 2            # 🎯 ได้ list ข้างในตัวเดียวกันซ้ำ 2 ครั้ง
bad_grid[0][0] = 1
check("[[0]*2]*2 กับดัก", bad_grid, [[1, 0], [1, 0]])
good_grid = [[0] * 2 for _ in range(2)]
good_grid[0][0] = 1
check("ใช้ comprehension", good_grid, [[1, 0], [0, 0]])

# ---------- 6) sort ด้วยหลาย key ----------
people = [("bo", 25), ("ann", 30), ("cat", 25)]
check("อายุมาก→น้อย แล้วชื่อ ก→ฮ", sorted(people, key=lambda p: (-p[1], p[0])),
      [("ann", 30), ("bo", 25), ("cat", 25)])

# ---------- 7) JSON ----------
payload = {"name": "สมชาย", "tags": ("a",), "ok": True, "n": None}
text = json.dumps(payload, ensure_ascii=False)       # ไม่แปลงไทยเป็น \uXXXX
check("dumps", text, '{"name": "สมชาย", "tags": ["a"], "ok": true, "n": null}')
check("loads (tuple กลายเป็น list)", json.loads(text)["tags"], ["a"])
