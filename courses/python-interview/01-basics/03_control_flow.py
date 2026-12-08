# =============================================================
# 03 — if / match / loop / comprehension
# =============================================================
from _check import check

# ---------- 1) if/elif และ chained comparison ----------
def grade(score):
    if not 0 <= score <= 100:          # เขียนต่อกันได้แบบคณิตศาสตร์
        raise ValueError("score must be 0-100")
    if score >= 80:
        return "A"
    elif score >= 70:
        return "B"
    return "C"

check("grade", [grade(85), grade(70), grade(10)], ["A", "B", "C"])
check("ternary", "adult" if 20 >= 18 else "child", "adult")

# ---------- 2) match (3.10+) — ดีกว่า if ยาว ๆ เมื่อแยกตาม "รูปร่าง" ข้อมูล ----------
def handle(event):
    match event:
        case {"type": "click", "x": x, "y": y}:
            return f"click at {x},{y}"
        case {"type": "key", "key": "Enter" | "Return"}:
            return "submit"
        case [first, *rest]:
            return f"list starting {first}, {len(rest)} more"
        case str() as s if s.strip() == "":
            return "blank"
        case _:
            return "unknown"

check("match dict", handle({"type": "click", "x": 1, "y": 2}), "click at 1,2")
check("match OR", handle({"type": "key", "key": "Return"}), "submit")
check("match list", handle([1, 2, 3]), "list starting 1, 2 more")
check("match guard", handle("   "), "blank")

# ---------- 3) loop ----------
total = 0
for i in range(1, 6):            # 1..5 (ไม่รวม 6)
    total += i
check("sum 1..5", total, 15)

check("enumerate", list(enumerate("ab", start=1)), [(1, "a"), (2, "b")])
check("zip", list(zip([1, 2], ["x", "y"])), [(1, "x"), (2, "y")])
try:
    list(zip([1, 2], ["x"], strict=True))   # 3.10+: ความยาวไม่เท่ากันให้ error แทนตัดทิ้งเงียบ ๆ
except ValueError:
    check("zip strict", "error", "error")

# 🎯 for ... else: else ทำเมื่อ loop จบโดย "ไม่เจอ break"
def find_first_even(nums):
    for n in nums:
        if n % 2 == 0:
            break
    else:
        return None
    return n

check("for-else เจอ", find_first_even([1, 3, 4]), 4)
check("for-else ไม่เจอ", find_first_even([1, 3]), None)

n, steps = 27, 0
while n != 1:                    # Collatz
    n = n // 2 if n % 2 == 0 else 3 * n + 1
    steps += 1
check("while", steps, 111)

# ---------- 4) comprehension 🎯 ----------
check("list comp", [x * x for x in range(5) if x % 2 == 0], [0, 4, 16])
check("dict comp", {w: len(w) for w in ["hi", "hello"]}, {"hi": 2, "hello": 5})
check("set comp", {c.lower() for c in "AaB"}, {"a", "b"})
check("nested", [(r, c) for r in range(2) for c in range(2)], [(0, 0), (0, 1), (1, 0), (1, 1)])
check("generator expr (ไม่สร้าง list)", sum(x for x in range(1_000_001)), 500000500000)

# ---------- 5) walrus := (3.8+) ----------
data = [3, 8, 12, 5]
if (big := [x for x in data if x > 7]):
    check("walrus", big, [8, 12])
