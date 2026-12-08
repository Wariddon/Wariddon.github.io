# =============================================================
# Mock SQL Test — 45 นาที, 8 ข้อ (SQLite มากับ Python ไม่ต้องติดตั้ง)
# วิธีทำ: เขียน SQL ใน ANSWERS ทีละข้อ แล้วรัน
#   python 06-mock-tests/02_sql_test.py              ตรวจคำตอบ
#   python 06-mock-tests/02_sql_test.py --solution   ดูเฉลยและผลที่ถูก
# เกณฑ์ผ่าน 6/8   ตัวตรวจเทียบผลลัพธ์ทั้งค่าและลำดับแถว
# =============================================================
import sqlite3
import sys

SCHEMA = """
CREATE TABLE branches (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, joined TEXT NOT NULL);
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    branch_id INTEGER NOT NULL REFERENCES branches(id),
    status TEXT NOT NULL CHECK (status IN ('paid', 'refunded', 'pending')),
    total INTEGER NOT NULL,          -- สตางค์
    created TEXT NOT NULL            -- YYYY-MM-DD
);
INSERT INTO branches VALUES (1, 'สยาม', 'กรุงเทพ'), (2, 'นิมมาน', 'เชียงใหม่'), (3, 'บางนา', 'กรุงเทพ');
INSERT INTO customers VALUES
  (1, 'Ann', 'ann@example.com', '2025-11-02'), (2, 'Bo', NULL, '2026-01-15'),
  (3, 'Cat', 'cat@example.com', '2026-02-20'), (4, 'Dan', 'dan@example.com', '2026-03-01');
INSERT INTO orders VALUES
  (1, 1, 1, 'paid',     12000, '2026-01-05'), (2, 1, 2, 'paid',      8000, '2026-01-20'),
  (3, 2, 1, 'refunded',  5000, '2026-02-01'), (4, 3, 1, 'paid',     15000, '2026-02-14'),
  (5, 1, 1, 'paid',      3000, '2026-02-28'), (6, 3, 2, 'pending',   7000, '2026-03-03'),
  (7, NULL, 1, 'paid',   2000, '2026-03-04'), (8, 2, 2, 'paid',      9000, '2026-03-10');
"""

QUESTIONS = {
    1: "ยอดขาย (paid) รวมของแต่ละสาขา: name, revenue เรียง revenue มาก→น้อย (สาขาที่ไม่มียอดต้องแสดง 0)",
    2: "ลูกค้าที่ยังไม่เคยมีออเดอร์เลย: name เรียงตามชื่อ",
    3: "ยอดขาย paid รายเดือน: month (YYYY-MM), orders, revenue เรียงตามเดือน",
    4: "ลูกค้าที่ซื้อ (paid) รวมเกิน 15000: name, spent เรียง spent มาก→น้อย",
    5: "ออเดอร์ล่าสุดของลูกค้าแต่ละคน (ไม่นับ customer_id ว่าง): name, order_id, created เรียงตามชื่อ",
    6: "จำนวนออเดอร์ตามสถานะในแต่ละเมือง: city, paid, refunded, pending เรียงตามเมือง",
    7: "ยอด paid สะสมตามวันของสาขาสยาม: created, total, running_total เรียงตามวัน",
    8: "ลูกค้าที่ไม่มีอีเมล แสดงเป็น '(ไม่มีอีเมล)': name, contact เรียงตามชื่อ",
}

ANSWERS = {
    1: "",
    2: "",
    3: "",
    4: "",
    5: "",
    6: "",
    7: "",
    8: "",
}


def run(conn, sql):
    return [tuple(r) for r in conn.execute(sql).fetchall()]


def main():
    conn = sqlite3.connect(":memory:")
    conn.executescript(SCHEMA)
    from _sql_solution import SOLUTIONS

    show = "--solution" in sys.argv
    passed = 0
    for n, question in QUESTIONS.items():
        expected = run(conn, SOLUTIONS[n])
        if show:
            print(f"\nข้อ {n}: {question}\n{SOLUTIONS[n].strip()}\n→ {expected}")
            continue
        try:
            got = run(conn, ANSWERS[n]) if ANSWERS[n].strip() else None
        except sqlite3.Error as e:
            print(f"  ✗ ข้อ {n}: SQL error {e}")
            continue
        if got == expected:
            passed += 1
            print(f"  ✓ ข้อ {n}")
        else:
            print(f"  ✗ ข้อ {n}: ได้ {got}" if got is not None else f"  · ข้อ {n}: ยังไม่ได้ตอบ")
    if not show:
        print(f"\nคะแนน {passed}/8 {'ผ่านเกณฑ์ 🎉' if passed >= 6 else '(เกณฑ์ผ่าน 6/8)'}")


if __name__ == "__main__":
    main()
