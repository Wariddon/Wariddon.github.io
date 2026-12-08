"""ตัวตรวจ Mock Coding Test — รันทุกเคส (รวมเคสขอบ) แล้วสรุปคะแนน"""
import asyncio
import copy
import time
import traceback


def _case_phone(f):
    fn = f["normalize_phone"]
    assert fn("081-234-5678") == "+66812345678"
    assert fn("0812345678") == "+66812345678"
    assert fn("+66 81 234 5678") == "+66812345678"
    assert fn("66812345678") == "+66812345678"
    assert fn("02-123-4567") is None, "เบอร์บ้าน (02) ไม่ใช่มือถือ"
    assert fn("081234567") is None, "9 หลักต้องเป็น None"
    assert fn("08123456789") is None, "11 หลักต้องเป็น None"
    assert fn("08l2345678") is None, "มีตัวอักษรต้องเป็น None"
    assert fn(None) is None


def _case_summarize(f):
    rows = f["summarize"]([
        {"branch": "สยาม", "status": "paid", "amount": 120, "date": "2026-03-01"},
        {"branch": "บางนา", "status": "refunded", "amount": 80, "date": "2026-03-02"},
        {"branch": "สยาม", "status": "refunded", "amount": 50, "date": "2026-03-20"},
        {"branch": "สยาม", "status": "paid", "amount": 70, "date": "2026-04-01"},
        {"branch": "สยาม", "status": "paid", "amount": 30, "date": "2026-03-31"},
    ])
    assert rows == [
        {"branch": "บางนา", "month": "2026-03", "orders": 1, "revenue": 0, "refund_rate": 1.0},
        {"branch": "สยาม", "month": "2026-03", "orders": 3, "revenue": 150, "refund_rate": 0.33},
        {"branch": "สยาม", "month": "2026-04", "orders": 1, "revenue": 70, "refund_rate": 0.0},
    ], rows
    assert f["summarize"]([]) == []


def _case_paginate(f):
    items = [{"name": f"Item {i:02d}", "status": "done" if i % 2 == 0 else "open", "created": f"2026-01-{i:02d}"}
             for i in range(1, 26)]
    original = copy.deepcopy(items)
    a = f["paginate"](items)
    assert len(a["data"]) == 10 and a["meta"] == {"page": 1, "limit": 10, "total": 25, "total_pages": 3}, a["meta"]
    assert len(f["paginate"](items, {"page": 3})["data"]) == 5
    c = f["paginate"](items, {"q": "item 1", "status": "open", "sort": "-name"})
    assert [x["name"] for x in c["data"]] == ["Item 19", "Item 17", "Item 15", "Item 13", "Item 11"]
    assert f["paginate"](items, {"limit": 500})["meta"]["limit"] == 100, "limit สูงสุด 100"
    assert f["paginate"](items, {"page": -2})["meta"]["page"] == 1, "page < 1 ต้องเป็น 1"
    assert f["paginate"](items, {"sort": "-created", "limit": 1})["data"][0]["name"] == "Item 25"
    assert f["paginate"](items, {"q": "zzz"})["meta"] == {"page": 1, "limit": 10, "total": 0, "total_pages": 0}
    assert items == original, "ห้ามแก้ list ต้นฉบับ"


def _case_free_slots(f):
    fn = f["free_slots"]
    assert fn([("13:00", "14:00"), ("09:00", "10:30"), ("10:00", "11:00")]) == [
        ("08:30", "09:00"), ("11:00", "13:00"), ("14:00", "17:00")]
    assert fn([]) == [("08:30", "17:00")]
    assert fn([("07:00", "18:00")]) == [], "จองเต็มวัน"
    assert fn([("08:00", "09:00"), ("16:30", "19:00")]) == [("09:00", "16:30")], "จองล้นนอกเวลา"
    assert fn([("09:00", "10:00"), ("10:00", "11:00")]) == [("08:30", "09:00"), ("11:00", "17:00")], "ต่อกันพอดีไม่ใช่ช่องว่าง"


def _case_breadcrumbs(f):
    fn = f["breadcrumbs"]
    out = fn([
        {"id": 3, "parent": 2, "name": "กาแฟ"},
        {"id": 1, "parent": None, "name": "หน้าแรก"},
        {"id": 2, "parent": 1, "name": "เครื่องดื่ม"},
        {"id": 4, "parent": 1, "name": "ขนม"},
    ])
    assert out == {1: "หน้าแรก", 2: "หน้าแรก > เครื่องดื่ม", 3: "หน้าแรก > เครื่องดื่ม > กาแฟ", 4: "หน้าแรก > ขนม"}, out
    for bad, why in [
        ([{"id": 1, "parent": 9, "name": "x"}], "parent ไม่มีอยู่"),
        ([{"id": 1, "parent": 2, "name": "a"}, {"id": 2, "parent": 1, "name": "b"}], "วงวน"),
    ]:
        try:
            fn(bad)
        except ValueError:
            continue
        raise AssertionError(f"ต้อง raise ValueError เมื่อ{why}")


def _case_run_all(f):
    running = {"now": 0, "max": 0}
    attempts = {}

    def make(i, delay, fail_times):
        async def task():
            attempts[i] = attempts.get(i, 0) + 1
            running["now"] += 1
            running["max"] = max(running["max"], running["now"])
            await asyncio.sleep(delay)
            running["now"] -= 1
            if attempts[i] <= fail_times:
                raise ConnectionError(f"task {i} failed")
            return i * 10
        return task

    tasks = [make(0, 0.05, 0), make(1, 0.01, 1), make(2, 0.03, 5), make(3, 0.01, 0)]
    t0 = time.perf_counter()
    out = asyncio.run(f["run_all"](tasks, limit=2, retries=2))
    assert out == [0, 10, {"error": "task 2 failed"}, 30], out
    assert running["max"] <= 2, f"รันพร้อมกัน {running['max']} งาน เกิน limit"
    assert attempts[2] == 3, f"งานที่พังถาวรต้องลองทั้งหมด 1 + retries = 3 ครั้ง (ได้ {attempts[2]})"
    assert time.perf_counter() - t0 < 1, "ช้าเกินไป: น่าจะรันทีละงาน"


CASES = [
    ("ข้อ 1 normalize_phone", _case_phone),
    ("ข้อ 2 summarize", _case_summarize),
    ("ข้อ 3 paginate", _case_paginate),
    ("ข้อ 4 free_slots", _case_free_slots),
    ("ข้อ 5 breadcrumbs", _case_breadcrumbs),
    ("ข้อ 6 run_all", _case_run_all),
]


def grade(fns):
    passed = 0
    for name, case in CASES:
        try:
            case(fns)
            passed += 1
            print(f"  ✓ {name}")
        except Exception as e:
            reason = str(e) or type(e).__name__
            if not isinstance(e, AssertionError):
                reason = traceback.format_exception_only(e)[-1].strip()
            print(f"  ✗ {name}: {reason[:200]}")
    print(f"\nคะแนน {passed}/{len(CASES)} {'ผ่านเกณฑ์ 🎉' if passed >= 4 else '(เกณฑ์ผ่าน 4/6)'}")
    return passed
