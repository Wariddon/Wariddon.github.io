# =============================================================
# 04 — โจทย์ coding test ยอดฮิต (ทำทีละข้อ จับเวลา 15–20 นาที)
# =============================================================
from collections import Counter
from _check import check

# ---------- 1) FizzBuzz (ข้อวอร์มอัพ ต้องเขียนได้ใน 2 นาที) ----------
def fizzbuzz(n):
    return ["FizzBuzz" if i % 15 == 0 else "Fizz" if i % 3 == 0 else "Buzz" if i % 5 == 0 else str(i)
            for i in range(1, n + 1)]

check("fizzbuzz", fizzbuzz(15)[-5:], ["11", "Fizz", "13", "14", "FizzBuzz"])

# ---------- 2) Merge intervals 🎯 ----------
def merge_intervals(intervals):
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out

check("merge_intervals", merge_intervals([[8, 10], [1, 3], [2, 6], [15, 18]]), [[1, 6], [8, 10], [15, 18]])

# ---------- 3) Maximum subarray (Kadane) 🎯 ----------
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)          # เริ่มใหม่ หรือ ต่อจากเดิม
        best = max(best, cur)
    return best

check("max_subarray", max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]), 6)

# ---------- 4) Best time to buy and sell stock ----------
def max_profit(prices):
    low, best = float("inf"), 0
    for p in prices:
        low = min(low, p)
        best = max(best, p - low)
    return best

check("max_profit", max_profit([7, 1, 5, 3, 6, 4]), 5)

# ---------- 5) Valid anagram / ตัวอักษรเหมือนกันไหม ----------
check("anagram", (Counter("listen") == Counter("silent"), Counter("rat") == Counter("car")), (True, False))

# ---------- 6) Roman to integer ----------
def roman_to_int(s):
    v = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
    total = 0
    for i, ch in enumerate(s):
        if i + 1 < len(s) and v[ch] < v[s[i + 1]]:
            total -= v[ch]             # เช่น IV: I อยู่หน้า V ให้ลบ
        else:
            total += v[ch]
    return total

check("roman_to_int", [roman_to_int(s) for s in ["III", "LVIII", "MCMXCIV"]], [3, 58, 1994])

# ---------- 7) String compression ----------
def compress(s):
    out, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append(s[i] + (str(j - i) if j - i > 1 else ""))
        i = j
    result = "".join(out)
    return result if len(result) < len(s) else s

check("compress", (compress("aabcccccaaa"), compress("abc")), ("a2bc5a3", "abc"))

# ---------- 8) Rotate matrix 90° ตามเข็ม ----------
def rotate_matrix(m):
    return [list(row) for row in zip(*m[::-1])]

check("rotate_matrix", rotate_matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), [[7, 4, 1], [8, 5, 2], [9, 6, 3]])

# ---------- 9) Spiral order ----------
def spiral(m):
    out = []
    while m:
        out += m.pop(0)                         # แถวบนสุด
        m = [list(r) for r in zip(*m)][::-1]    # หมุนทวนเข็มที่เหลือ
    return out

check("spiral", spiral([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), [1, 2, 3, 6, 9, 8, 7, 4, 5])

# ---------- 10) Flatten nested dict เป็น key แบบจุด (งานจริงเจอบ่อย) ----------
def flatten_dict(d, prefix=""):
    out = {}
    for k, v in d.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict) and v:
            out |= flatten_dict(v, key)
        else:
            out[key] = v
    return out

check("flatten_dict", flatten_dict({"db": {"host": "x", "port": 5432}, "debug": True}),
      {"db.host": "x", "db.port": 5432, "debug": True})

# ---------- 11) จัดกลุ่มคำสั่งซื้อแล้วสรุปยอด (แบบงานรายงาน) ----------
orders = [
    {"customer": "ann", "total": 120, "status": "paid"},
    {"customer": "bo", "total": 80, "status": "paid"},
    {"customer": "ann", "total": 50, "status": "refunded"},
    {"customer": "ann", "total": 30, "status": "paid"},
]

def revenue_by_customer(orders):
    totals = Counter()
    for o in orders:
        if o["status"] == "paid":
            totals[o["customer"]] += o["total"]
    return sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))

check("revenue_by_customer", revenue_by_customer(orders), [("ann", 150), ("bo", 80)])

# ---------- 12) ตรวจเลขบัตรประชาชนไทย ----------
def valid_thai_id(text):
    digits = "".join(ch for ch in str(text) if ch not in " -")
    if len(digits) != 13 or not digits.isdigit():
        return False
    total = sum(int(d) * (13 - i) for i, d in enumerate(digits[:12]))
    return (11 - total % 11) % 10 == int(digits[12])

check("valid_thai_id", [valid_thai_id(x) for x in ["1101700230708", "1-1017-00230-70-8", "1101700230709", "110170023070"]],
      [True, True, False, False])
