"""เฉลย Mock SQL Test — เปิดดูด้วย python 02_sql_test.py --solution"""

SOLUTIONS = {
    # LEFT JOIN + เงื่อนไขสถานะไว้ใน ON (ถ้าใส่ใน WHERE สาขาที่ไม่มียอดจะหายไป)
    1: """
SELECT b.name, COALESCE(SUM(o.total), 0) AS revenue
FROM branches b
LEFT JOIN orders o ON o.branch_id = b.id AND o.status = 'paid'
GROUP BY b.id
ORDER BY revenue DESC, b.name
""",
    # anti-join: NOT EXISTS ปลอดภัยกว่า NOT IN เมื่อมี NULL
    2: """
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)
ORDER BY c.name
""",
    3: """
SELECT substr(created, 1, 7) AS month, COUNT(*) AS orders, SUM(total) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY month
ORDER BY month
""",
    # กรองหลังรวมกลุ่มใช้ HAVING ไม่ใช่ WHERE
    4: """
SELECT c.name, SUM(o.total) AS spent
FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'paid'
GROUP BY c.id
HAVING spent > 15000
ORDER BY spent DESC
""",
    # window function: ROW_NUMBER ต่อคน แล้วเลือกแถวแรก
    5: """
SELECT name, order_id, created FROM (
  SELECT c.name, o.id AS order_id, o.created,
         ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.created DESC, o.id DESC) AS rn
  FROM orders o JOIN customers c ON c.id = o.customer_id
)
WHERE rn = 1
ORDER BY name
""",
    # pivot ด้วย SUM(CASE ...)
    6: """
SELECT b.city,
       SUM(CASE WHEN o.status = 'paid' THEN 1 ELSE 0 END)     AS paid,
       SUM(CASE WHEN o.status = 'refunded' THEN 1 ELSE 0 END) AS refunded,
       SUM(CASE WHEN o.status = 'pending' THEN 1 ELSE 0 END)  AS pending
FROM orders o JOIN branches b ON b.id = o.branch_id
GROUP BY b.city
ORDER BY b.city
""",
    7: """
SELECT o.created, o.total,
       SUM(o.total) OVER (ORDER BY o.created, o.id) AS running_total
FROM orders o JOIN branches b ON b.id = o.branch_id
WHERE b.name = 'สยาม' AND o.status = 'paid'
ORDER BY o.created
""",
    8: """
SELECT name, COALESCE(email, '(ไม่มีอีเมล)') AS contact
FROM customers
WHERE email IS NULL
ORDER BY name
""",
}
