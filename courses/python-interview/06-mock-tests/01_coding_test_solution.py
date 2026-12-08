# เฉลย Mock Coding Test — อ่านหลังทำเองเสร็จ
# รัน: python 06-mock-tests/01_coding_test_solution.py   (ควรได้ 6/6)
import asyncio
import math
import re
from collections import defaultdict


# ข้อ 1 — O(n): ตัดตัวคั่น → แปลง 66 นำหน้าเป็น 0 → ตรวจรูปแบบ
def normalize_phone(text):
    if not isinstance(text, str):
        return None
    digits = re.sub(r"[\s\-()]", "", text)
    if digits.startswith("+"):
        digits = digits[1:]
    if digits.startswith("66"):
        digits = "0" + digits[2:]
    if not re.fullmatch(r"0[689]\d{8}", digits):
        return None
    return "+66" + digits[1:]


# ข้อ 2 — O(n log n) เพราะ sort: dict ที่ key เป็น (สาขา, เดือน)
def summarize(sales):
    groups = defaultdict(lambda: {"orders": 0, "revenue": 0, "refunded": 0})
    for s in sales:
        g = groups[(s["branch"], s["date"][:7])]
        g["orders"] += 1
        if s["status"] == "paid":
            g["revenue"] += s["amount"]
        elif s["status"] == "refunded":
            g["refunded"] += 1
    return [
        {"branch": b, "month": m, "orders": g["orders"], "revenue": g["revenue"],
         "refund_rate": round(g["refunded"] / g["orders"], 2)}
        for (b, m), g in sorted(groups.items())
    ]


# ข้อ 3 — filter → sort (sorted คืน list ใหม่) → slice
def paginate(items, query=None):
    query = query or {}
    q = (query.get("q") or "").lower()
    rows = [x for x in items
            if q in x["name"].lower() and (not query.get("status") or x["status"] == query["status"])]
    sort = query.get("sort")
    if sort:
        key = sort.lstrip("-")
        rows = sorted(rows, key=lambda x: x[key], reverse=sort.startswith("-"))
    page = max(1, int(query.get("page") or 1))
    limit = min(100, max(1, int(query.get("limit") or 10)))
    start = (page - 1) * limit
    return {"data": rows[start:start + limit],
            "meta": {"page": page, "limit": limit, "total": len(rows), "total_pages": math.ceil(len(rows) / limit)}}


# ข้อ 4 — แปลงเป็นนาที → ตัดให้อยู่ในเวลาทำการ → sort → merge → ไล่หาช่องว่าง
def free_slots(bookings, day_start="08:30", day_end="17:00"):
    to_min = lambda t: int(t[:2]) * 60 + int(t[3:])
    to_str = lambda m: f"{m // 60:02d}:{m % 60:02d}"
    lo, hi = to_min(day_start), to_min(day_end)
    spans = sorted((max(lo, to_min(a)), min(hi, to_min(b))) for a, b in bookings)
    free, cursor = [], lo
    for a, b in spans:
        if a >= b:
            continue
        if a > cursor:
            free.append((to_str(cursor), to_str(a)))
        cursor = max(cursor, b)
    if cursor < hi:
        free.append((to_str(cursor), to_str(hi)))
    return free


# ข้อ 5 — recursive + memo; set ของ node ที่กำลังเดินอยู่ใช้จับวงวน
def breadcrumbs(items):
    by_id = {x["id"]: x for x in items}
    memo, visiting = {}, set()

    def path(i):
        if i in memo:
            return memo[i]
        if i in visiting:
            raise ValueError(f"cycle at {i}")
        visiting.add(i)
        node = by_id[i]
        parent = node["parent"]
        if parent is None:
            memo[i] = node["name"]
        elif parent not in by_id:
            raise ValueError(f"missing parent {parent}")
        else:
            memo[i] = f"{path(parent)} > {node['name']}"
        visiting.discard(i)
        return memo[i]

    return {i: path(i) for i in by_id}


# ข้อ 6 — Semaphore จำกัดงานพร้อมกัน, gather คืนผลตามลำดับเดิมเสมอ
async def run_all(tasks, limit=2, retries=2):
    sem = asyncio.Semaphore(limit)

    async def run(task):
        for attempt in range(retries + 1):
            try:
                async with sem:                 # ถือ semaphore เฉพาะตอนทำงานจริง ไม่ถือระหว่างรอ retry
                    return await task()
            except Exception as e:
                if attempt == retries:
                    return {"error": str(e)}

    return await asyncio.gather(*(run(t) for t in tasks))


if __name__ == "__main__":
    import _grader

    _grader.grade(globals())
