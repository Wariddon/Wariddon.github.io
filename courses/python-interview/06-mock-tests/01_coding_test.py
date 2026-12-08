# =============================================================
# Mock Coding Test — 90 นาที, 6 ข้อ (โจทย์จากงานหลังบ้านจริง)
# วิธีทำ: เขียนโค้ดแทน TODO ทีละข้อ แล้วรัน
#   python 06-mock-tests/01_coding_test.py
# ตัวตรวจจะบอกว่าข้อไหนผ่าน/ไม่ผ่าน (ตอนเริ่มจะไม่ผ่านทุกข้อ — ปกติ)
# เฉลยอยู่ที่ 01_coding_test_solution.py — เปิดหลังทำเสร็จเท่านั้น
# เกณฑ์ที่ควรตั้งเป้า: ผ่าน 4/6 ข้อใน 90 นาที, ห้ามใช้ AI, เปิดได้แค่ docs.python.org
# =============================================================


# ข้อ 1 (10 นาที) — ทำเบอร์มือถือไทยให้เป็นรูปแบบเดียว (E.164)
# รับ "081-234-5678", "0812345678", "+66 81 234 5678", "66812345678"
# คืน "+66812345678"  ถ้าไม่ใช่เบอร์มือถือไทย (ขึ้นต้น 06/08/09 และมี 10 หลัก) ให้คืน None
def normalize_phone(text):
    # TODO
    pass


# ข้อ 2 (15 นาที) — สรุปยอดขายตามสาขาและเดือน
# input: [{"branch": "สยาม", "status": "paid" | "refunded", "amount": 120, "date": "2026-03-15"}]
# output: [{"branch", "month": "2026-03", "orders", "revenue", "refund_rate"}]
#   orders = จำนวนรายการทั้งหมด, revenue = ผลรวม amount ของ paid เท่านั้น
#   refund_rate = refunded / orders ปัด 2 ตำแหน่ง, เรียงตาม branch แล้ว month
def summarize(sales):
    # TODO
    pass


# ข้อ 3 (15 นาที) — ค้นหา + กรอง + เรียง + แบ่งหน้า (ทุก API ตารางต้องทำ)
# query: {"q": ค้นใน name ไม่สนตัวพิมพ์, "status": ..., "sort": "name" | "-name" | "created" | "-created",
#         "page": เริ่ม 1 (default 1, น้อยกว่า 1 ให้เป็น 1), "limit": default 10 สูงสุด 100}
# output: {"data": [...], "meta": {"page", "limit", "total", "total_pages"}}
# ห้ามแก้ list ต้นฉบับ
def paginate(items, query=None):
    # TODO
    pass


# ข้อ 4 (15 นาที) — หาช่วงว่างของห้องประชุม
# bookings: [("09:00", "10:30"), ("10:00", "11:00"), ("13:00", "14:00")] ไม่เรียง อาจซ้อน อาจล้นเวลาทำการ
# คืนช่วงว่างระหว่าง day_start–day_end: [("08:30", "09:00"), ("11:00", "13:00"), ("14:00", "17:00")]
def free_slots(bookings, day_start="08:30", day_end="17:00"):
    # TODO
    pass


# ข้อ 5 (15 นาที) — หมวดหมู่สินค้าแบบต้นไม้ → breadcrumb
# items: [{"id": 1, "parent": None, "name": "หน้าแรก"}, ...] (พ่ออาจมาหลังลูก)
# คืน dict {id: "หน้าแรก > เครื่องดื่ม > กาแฟ"}
# ถ้า parent ไม่มีอยู่จริง หรือเป็นวงวน ให้ raise ValueError
def breadcrumbs(items):
    # TODO
    pass


# ข้อ 6 (20 นาที) — เรียก API ภายนอกพร้อมกันไม่เกิน limit งาน และ retry งานที่พังได้สูงสุด retries ครั้ง
# tasks: list ของ async function ที่ไม่รับ argument
# คืน list ผลลัพธ์ "ตามลำดับเดิม"; งานที่พังครบทุกครั้งให้ใส่ {"error": str(exception)}
async def run_all(tasks, limit=2, retries=2):
    # TODO
    pass


# ================= ระบบตรวจ (ไม่ต้องแก้) =================
if __name__ == "__main__":
    import _grader

    _grader.grade(globals())
