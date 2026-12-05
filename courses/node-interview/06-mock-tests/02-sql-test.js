// =============================================================
// Mock SQL Test — 45 นาที, 8 ข้อ (ใช้ SQLite ที่มากับ Node 22.13+ ไม่ต้องติดตั้งอะไร)
// รัน: node 06-mock-tests/02-sql-test.js            → ตรวจคำตอบของคุณ
//      node 06-mock-tests/02-sql-test.js --solution → ดูเฉลยผ่านทุกข้อ
// เขียน SQL ลงใน ANSWERS ด้านล่าง (ใช้ได้กับ PostgreSQL/MySQL เกือบทั้งหมด ยกเว้นฟังก์ชันวันที่)
// =============================================================
const { DatabaseSync } = require('node:sqlite');
const assert = require('node:assert/strict');

const SCHEMA = `
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE citizens    (id INTEGER PRIMARY KEY, name TEXT NOT NULL, province TEXT NOT NULL);
CREATE TABLE requests (
  id INTEGER PRIMARY KEY,
  citizen_id INTEGER NOT NULL REFERENCES citizens(id),
  department_id INTEGER NOT NULL REFERENCES departments(id),
  type TEXT NOT NULL,                          -- 'license' | 'tax' | 'land'
  status TEXT NOT NULL,                        -- 'pending' | 'approved' | 'rejected'
  fee INTEGER NOT NULL,                        -- บาท
  created_at TEXT NOT NULL                     -- 'YYYY-MM-DD'
);
INSERT INTO departments VALUES (1,'กรมการขนส่ง'),(2,'กรมสรรพากร'),(3,'กรมที่ดิน'),(4,'กรมใหม่ยังไม่มีงาน');
INSERT INTO citizens VALUES (1,'สมชาย','นนทบุรี'),(2,'สมหญิง','กรุงเทพฯ'),(3,'มานี','นนทบุรี'),(4,'ชูใจ','เชียงใหม่'),(5,'ปิติ','กรุงเทพฯ');
INSERT INTO requests VALUES
 (1,1,1,'license','approved',505,'2026-01-05'),(2,1,2,'tax','approved',0,'2026-01-10'),
 (3,2,3,'land','pending',1200,'2026-02-01'),(4,3,1,'license','rejected',505,'2026-02-03'),
 (5,3,1,'license','approved',505,'2026-02-20'),(6,4,2,'tax','approved',0,'2026-03-01'),
 (7,2,3,'land','approved',2500,'2026-03-15'),(8,2,3,'land','approved',800,'2026-03-16'),
 (9,1,1,'license','pending',505,'2026-03-20'),(10,4,3,'land','rejected',1200,'2026-03-21');
`;

// ---------------- โจทย์ (เขียนคำตอบแทน null) ----------------
const ANSWERS = {
  // Q1 (JOIN) ชื่อประชาชนและชื่อหน่วยงานของคำร้องที่ approved เรียงตาม request id → คอลัมน์ citizen, department
  q1: null,
  // Q2 (GROUP BY) จำนวนคำร้องและค่าธรรมเนียมรวมแยกตามหน่วยงาน (ทุกสถานะ) เรียงชื่อหน่วยงาน → department, total, fee_sum
  q2: null,
  // Q3 (LEFT JOIN) หน่วยงานที่ไม่มีคำร้องเลย → name
  q3: null,
  // Q4 (HAVING) ประชาชนที่ยื่นคำร้องมากกว่า 2 ครั้ง → name, total
  q4: null,
  // Q5 (CASE) อัตราอนุมัติของแต่ละหน่วยงาน (approved/total ปัด 2 ตำแหน่ง) เรียงจากมากไปน้อย ถ้าเท่ากันเรียงชื่อ → department, approval_rate
  q5: null,
  // Q6 (Date range) จำนวนคำร้องรายเดือนในไตรมาสแรก 2026 → month ('2026-01'), total
  q6: null,
  // Q7 (Window function) คำร้องที่ค่าธรรมเนียมสูงสุดของแต่ละหน่วยงาน (ถ้าเท่ากันเอา id น้อยสุด) เรียง department_id → department_id, request_id, fee
  q7: null,
  // Q8 (Subquery) ประชาชนที่มีคำร้อง pending อยู่ และอยู่ จ.นนทบุรี → name
  q8: null,
};

const EXPECTED = {
  q1: [['สมชาย', 'กรมการขนส่ง'], ['สมชาย', 'กรมสรรพากร'], ['มานี', 'กรมการขนส่ง'], ['ชูใจ', 'กรมสรรพากร'], ['สมหญิง', 'กรมที่ดิน'], ['สมหญิง', 'กรมที่ดิน']],
  q2: [['กรมการขนส่ง', 4, 2020], ['กรมที่ดิน', 4, 5700], ['กรมสรรพากร', 2, 0]],
  q3: [['กรมใหม่ยังไม่มีงาน']],
  q4: [['สมชาย', 3], ['สมหญิง', 3]],
  q5: [['กรมสรรพากร', 1], ['กรมการขนส่ง', 0.5], ['กรมที่ดิน', 0.5]],
  q6: [['2026-01', 2], ['2026-02', 3], ['2026-03', 5]],
  q7: [[1, 1, 505], [2, 2, 0], [3, 7, 2500]],
  q8: [['สมชาย']],
};

const SOLUTIONS = {
  q1: `SELECT c.name AS citizen, d.name AS department
       FROM requests r JOIN citizens c ON c.id = r.citizen_id JOIN departments d ON d.id = r.department_id
       WHERE r.status = 'approved' ORDER BY r.id`,
  q2: `SELECT d.name AS department, COUNT(*) AS total, SUM(r.fee) AS fee_sum
       FROM requests r JOIN departments d ON d.id = r.department_id
       GROUP BY d.id, d.name ORDER BY d.name`,
  q3: `SELECT d.name FROM departments d LEFT JOIN requests r ON r.department_id = d.id
       WHERE r.id IS NULL`,
  q4: `SELECT c.name, COUNT(*) AS total FROM requests r JOIN citizens c ON c.id = r.citizen_id
       GROUP BY c.id, c.name HAVING COUNT(*) > 2 ORDER BY c.name`,
  q5: `SELECT d.name AS department,
              ROUND(1.0 * SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END) / COUNT(*), 2) AS approval_rate
       FROM requests r JOIN departments d ON d.id = r.department_id
       GROUP BY d.id, d.name ORDER BY approval_rate DESC, d.name`,
  q6: `SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS total FROM requests
       WHERE created_at >= '2026-01-01' AND created_at < '2026-04-01'
       GROUP BY month ORDER BY month`,
  q7: `SELECT department_id, id AS request_id, fee FROM (
         SELECT r.*, ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY fee DESC, id) AS rn FROM requests r
       ) WHERE rn = 1 ORDER BY department_id`,
  q8: `SELECT name FROM citizens WHERE province = 'นนทบุรี'
       AND id IN (SELECT citizen_id FROM requests WHERE status = 'pending') ORDER BY name`,
};

// ---------------- ตัวตรวจ ----------------
const db = new DatabaseSync(':memory:');
db.exec(SCHEMA);
const useSolution = process.argv.includes('--solution');
const answers = useSolution ? SOLUTIONS : ANSWERS;
let pass = 0;
for (const [q, expected] of Object.entries(EXPECTED)) {
  const sql = answers[q];
  if (!sql) { console.log(`· ${q} ยังไม่ได้ตอบ`); continue; }
  try {
    const rows = db.prepare(sql).all().map((r) => Object.values(r));
    assert.deepEqual(rows, expected);
    pass++; console.log(`\x1b[32m✓ ${q}\x1b[0m`);
  } catch (e) {
    console.log(`\x1b[31m✗ ${q}\x1b[0m — ${e.message.split('\n')[0]}`);
  }
}
console.log(`\nคะแนน ${pass}/8${pass >= 6 ? '  ✅ ผ่านเกณฑ์' : ''}`);

// คำถามปากเปล่าที่มักตามมาหลังข้อ SQL:
// - ควรสร้าง index อะไรให้ Q6 / Q8?   → requests(created_at), requests(status, citizen_id)
// - WHERE vs HAVING ต่างกันยังไง?        → WHERE กรองก่อน group, HAVING กรองหลัง group
// - INNER vs LEFT JOIN?                → LEFT เก็บแถวฝั่งซ้ายแม้ไม่มีคู่ (Q3)
// - Transaction / ACID? ยกตัวอย่างอนุมัติคำร้อง + ตัดโควตา ต้องสำเร็จพร้อมกัน
// - N+1 query คืออะไร แก้ยังไง?          → JOIN หรือ WHERE id IN (...) ทีเดียว
