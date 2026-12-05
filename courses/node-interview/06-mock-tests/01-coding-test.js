// =============================================================
// Mock Coding Test — 90 นาที, 6 ข้อ (โจทย์สไตล์ระบบภาครัฐ)
// วิธีทำ: เขียนโค้ดแทน TODO ทีละข้อ แล้วรัน
//   node 06-mock-tests/01-coding-test.js
// ระบบตรวจจะบอกว่าข้อไหนผ่าน/ไม่ผ่าน (ตอนเริ่มจะไม่ผ่านทุกข้อ — ปกติ)
// ดูเฉลยที่ 01-coding-test.solution.js หลังทำเสร็จเท่านั้น!
// เกณฑ์ผ่านที่ควรตั้งเป้า: 4/6 ข้อใน 90 นาที
// =============================================================

// ข้อ 1 (10 นาที) — ตรวจเลขบัตรประชาชน 13 หลัก
// กติกา: หลักที่ 1–12 คูณด้วย 13,12,...,2 แล้วรวมกัน → check = (11 - sum % 11) % 10
// ต้องเท่ากับหลักที่ 13 และรับเฉพาะตัวเลข 13 หลัก (อนุญาตให้มี '-' หรือช่องว่างคั่นได้)
function validThaiId(input) {
  // TODO
}

// ข้อ 2 (15 นาที) — สรุปคำร้องตามหน่วยงานและเดือน
// input: [{ id, dept, status: 'pending'|'approved'|'rejected', createdAt: '2026-03-15' }]
// output: [{ dept, month: '2026-03', total, approved, approvalRate }] เรียงตาม dept แล้ว month
// approvalRate = approved / total ปัด 2 ตำแหน่ง (number)
function summarize(requests) {
  // TODO
}

// ข้อ 3 (15 นาที) — ค้นหา + กรอง + เรียง + แบ่งหน้า (สิ่งที่ API ตารางทุกตัวต้องทำ)
// query: { q?: string (ค้นใน name ไม่สนตัวพิมพ์), status?: string, sort?: 'name'|'-name'|'createdAt'|'-createdAt',
//          page?: number (เริ่ม 1, default 1), limit?: number (default 10, สูงสุด 100) }
// output: { data, meta: { page, limit, total, totalPages } }
function paginate(items, query = {}) {
  // TODO
}

// ข้อ 4 (15 นาที) — จองห้องประชุม: รวมช่วงเวลาที่ซ้อนกัน แล้วหาช่วงว่าง
// bookings: [['09:00','10:30'], ['10:00','11:00'], ['13:00','14:00']] วันทำงาน 08:30–17:00
// output: ช่วงว่าง [['08:30','09:00'], ['11:00','13:00'], ['14:00','17:00']]
function freeSlots(bookings, dayStart = '08:30', dayEnd = '17:00') {
  // TODO
}

// ข้อ 5 (15 นาที) — เมนูแบบต้นไม้ → breadcrumb
// items: [{ id, parentId|null, title }] → คืน Map(id → 'หน้าแรก > ข้อมูล > รายงาน')
// ถ้าเจอ parentId ที่ไม่มีอยู่จริง หรือเป็นวงวน ให้ throw Error
function breadcrumbs(items) {
  // TODO
}

// ข้อ 6 (20 นาที) — เรียก API ภายนอกทีละไม่เกิน limit งาน และ retry งานที่พังได้สูงสุด retries ครั้ง
// tasks: array ของฟังก์ชัน () => Promise
// output: Promise ของ array ผลลัพธ์ตามลำดับเดิม; ถ้างานไหนพังครบ retries แล้ว ใส่ { error: message } แทน
async function runAll(tasks, { limit = 2, retries = 2 } = {}) {
  // TODO
}

module.exports = { validThaiId, summarize, paginate, freeSlots, breadcrumbs, runAll };

// ================= ระบบตรวจ (ไม่ต้องแก้) =================
if (require.main === module) require('./_grader')(module.exports);
