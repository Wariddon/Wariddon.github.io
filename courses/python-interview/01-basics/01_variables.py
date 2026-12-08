# =============================================================
# 01 — ตัวแปรใน Python คือ "ป้ายชื่อ" ที่แปะบน object ไม่ใช่กล่องเก็บค่า
# =============================================================
from _check import check

# ---------- 1) ตัวแปรชี้ไปที่ object ----------
a = [1, 2]
b = a              # b ไม่ได้คัดลอก แต่ชี้ list เดียวกัน
b.append(3)
check("a เปลี่ยนตาม b", a, [1, 2, 3])
check("a กับ b คือ object เดียวกัน", a is b, True)

c = a.copy()       # คัดลอก (shallow copy)
c.append(4)
check("a ไม่เปลี่ยนเมื่อแก้ c", a, [1, 2, 3])

# ---------- 2) mutable vs immutable 🎯 ----------
# immutable: int, float, str, tuple, frozenset, bytes → แก้ไม่ได้ ได้ object ใหม่เสมอ
# mutable:   list, dict, set, object ทั่วไป → แก้ในที่เดิมได้
s = "hi"
before = id(s)
s += "!"           # สร้าง str ใหม่ แล้วย้ายป้าย s ไปแปะ
check("str ใหม่ (id เปลี่ยน)", id(s) != before, True)

nums = [1]
before = id(nums)
nums += [2]        # list += แก้ในที่เดิม (เหมือน extend)
check("list เดิม (id ไม่เปลี่ยน)", id(nums) == before, True)

# ---------- 3) กับดัก: default argument ที่เป็น mutable 🎯🎯 ----------
def add_item_bad(item, bucket=[]):     # [] ถูกสร้างครั้งเดียวตอน def
    bucket.append(item)
    return bucket

add_item_bad("x")
check("ครั้งที่ 2 ยังเห็นของครั้งแรก", add_item_bad("y"), ["x", "y"])

def add_item(item, bucket=None):       # วิธีที่ถูก: ใช้ None แล้วสร้างใหม่ข้างใน
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket

add_item("x")
check("แยกกันทุกครั้ง", add_item("y"), ["y"])

# ---------- 4) assignment หลายแบบ ----------
x, y = 1, 2
x, y = y, x        # สลับค่าโดยไม่ต้องมีตัวแปรชั่วคราว
check("swap", (x, y), (2, 1))

first, *middle, last = [10, 20, 30, 40]
check("unpack ด้วย *", (first, middle, last), (10, [20, 30], 40))

MAX_RETRY = 3      # ค่าคงที่: Python ไม่บังคับ ใช้ตัวพิมพ์ใหญ่บอกคนอ่านว่า "อย่าแก้"

# ---------- 5) scope: LEGB (Local → Enclosing → Global → Built-in) ----------
counter = 0

def bump():
    global counter          # ไม่ประกาศ global จะ error UnboundLocalError
    counter += 1

bump(); bump()
check("global counter", counter, 2)

def make_counter():
    n = 0
    def inc():
        nonlocal n          # แก้ตัวแปรของฟังก์ชันที่ครอบอยู่
        n += 1
        return n
    return inc

inc = make_counter()
inc()
check("nonlocal", inc(), 2)
