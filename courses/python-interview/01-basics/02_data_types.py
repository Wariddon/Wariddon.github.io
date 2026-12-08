# =============================================================
# 02 — ชนิดข้อมูล, == กับ is, truthy/falsy, ตัวเลขและเงิน
# =============================================================
from decimal import Decimal, ROUND_HALF_UP
from _check import check

# ---------- 1) ตัวเลข ----------
check("int ไม่มีวันล้น", 2**100, 1267650600228229401496703205376)
check("/ ได้ float เสมอ", 7 / 2, 3.5)
check("// ปัดลง (floor)", -7 // 2, -4)          # ไม่ใช่ -3 ระวัง!
check("% ตามเครื่องหมายตัวหาร", -7 % 3, 2)

# 🎯 float ไม่แม่นกับทศนิยมฐาน 10
check("0.1 + 0.2", 0.1 + 0.2 == 0.3, False)
check("เทียบ float ด้วย isclose", __import__("math").isclose(0.1 + 0.2, 0.3), True)

# 🎯 เงิน: ใช้ Decimal จาก str (หรือเก็บเป็นสตางค์ int)
price = Decimal("19.99") * 3
check("Decimal", price, Decimal("59.97"))
vat = (Decimal("100.005")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
check("ปัดเงินแบบ half-up", vat, Decimal("100.01"))
check("round() ของ Python ปัดแบบ banker's", (round(0.5), round(1.5), round(2.5)), (0, 2, 2))

# ---------- 2) str และ bytes ----------
name = "สวัสดี"
check("len นับตัวอักษร", len(name), 6)
check("encode เป็น bytes", len(name.encode("utf-8")), 18)   # ไทย 3 ไบต์/ตัว
check("slice", "python"[1:4], "yth")
check("กลับด้าน", "abc"[::-1], "cba")
check("f-string จัดรูปแบบ", f"{1234567.891:,.2f}", "1,234,567.89")
check("str แก้ไม่ได้ ต้องสร้างใหม่", "cat".replace("c", "b"), "bat")

# ---------- 3) bool เป็นลูกของ int ----------
check("True + True", True + True, 2)
check("isinstance(True, int)", isinstance(True, int), True)

# ---------- 4) == กับ is 🎯 ----------
# == เทียบ "ค่า" (เรียก __eq__) / is เทียบ "เป็น object เดียวกันไหม"
a = [1, 2]
b = [1, 2]
check("a == b", a == b, True)
check("a is b", a is b, False)
value = None
check("เช็ค None ใช้ is", value is None, True)   # None มีตัวเดียวในโปรแกรม

# ---------- 5) truthy / falsy ----------
falsy = [None, False, 0, 0.0, "", [], {}, set(), ()]
check("ทุกตัวนี้เป็น False", [bool(x) for x in falsy], [False] * 9)
check("'0' และ [0] เป็น True", (bool("0"), bool([0])), (True, True))

# ---------- 6) แปลงชนิด ----------
check("int('08')", int("08"), 8)
check("int('ff', 16)", int("ff", 16), 255)
check("float('1e3')", float("1e3"), 1000.0)
try:
    int("12.5")
except ValueError as e:
    check("int('12.5') พัง", type(e).__name__, "ValueError")
check("type() กับ isinstance()", (type(1) is int, isinstance(1, (int, float))), (True, True))
