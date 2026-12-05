// เฉลย Mock Coding Test — อ่านหลังทำเองเสร็จ
// รัน: node 06-mock-tests/01-coding-test.solution.js

// ข้อ 1 — O(1): ตัดตัวคั่น, เช็ครูปแบบ, คำนวณ checksum
function validThaiId(input) {
  if (typeof input !== 'string') return false;
  const id = input.replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(id[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(id[12]);
}

// ข้อ 2 — group ด้วย Map key `${dept}|${month}` แล้ว sort
function summarize(requests) {
  const groups = new Map();
  for (const r of requests) {
    const month = r.createdAt.slice(0, 7);
    const key = `${r.dept}|${month}`;
    const g = groups.get(key) ?? { dept: r.dept, month, total: 0, approved: 0 };
    g.total++;
    if (r.status === 'approved') g.approved++;
    groups.set(key, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, approvalRate: Math.round((g.approved / g.total) * 100) / 100 }))
    .sort((a, b) => a.dept.localeCompare(b.dept) || a.month.localeCompare(b.month));
}

// ข้อ 3 — ทำตามลำดับ filter → sort → slice และอย่าแก้ array ต้นฉบับ
function paginate(items, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  let rows = items;
  if (query.q) {
    const q = String(query.q).toLowerCase();
    rows = rows.filter((x) => x.name.toLowerCase().includes(q));
  }
  if (query.status) rows = rows.filter((x) => x.status === query.status);
  if (query.sort) {
    const desc = query.sort.startsWith('-');
    const field = desc ? query.sort.slice(1) : query.sort;
    if (!['name', 'createdAt'].includes(field)) throw new Error(`invalid sort field: ${field}`);
    rows = [...rows].sort((a, b) => String(a[field]).localeCompare(String(b[field])) * (desc ? -1 : 1));
  }
  const total = rows.length;
  return {
    data: rows.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

// ข้อ 4 — แปลงเป็นนาที → sort → merge intervals → หาช่องระหว่างกลาง
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
function freeSlots(bookings, dayStart = '08:30', dayEnd = '17:00') {
  const start = toMin(dayStart), end = toMin(dayEnd);
  const sorted = bookings.map(([s, e]) => [Math.max(start, toMin(s)), Math.min(end, toMin(e))])
    .filter(([s, e]) => s < e)
    .sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of sorted) {
    const last = merged.at(-1);
    if (last && s <= last[1]) last[1] = Math.max(last[1], e); else merged.push([s, e]);
  }
  const free = [];
  let cursor = start;
  for (const [s, e] of merged) { if (s > cursor) free.push([cursor, s]); cursor = Math.max(cursor, e); }
  if (cursor < end) free.push([cursor, end]);
  return free.map(([s, e]) => [toTime(s), toTime(e)]);
}

// ข้อ 5 — memo + ตรวจวงวนด้วย Set ของ node ที่กำลังเดิน
function breadcrumbs(items) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const memo = new Map();
  const visiting = new Set();
  const path = (id) => {
    if (memo.has(id)) return memo.get(id);
    const node = byId.get(id);
    if (!node) throw new Error(`unknown id ${id}`);
    if (visiting.has(id)) throw new Error(`cycle at ${id}`);
    visiting.add(id);
    const p = node.parentId == null ? node.title : `${path(node.parentId)} > ${node.title}`;
    visiting.delete(id);
    memo.set(id, p);
    return p;
  };
  for (const i of items) path(i.id);
  return memo;
}

// ข้อ 6 — worker pool: เปิด worker เท่ากับ limit แต่ละตัวหยิบงานถัดไปจาก index ร่วม
async function runAll(tasks, { limit = 2, retries = 2 } = {}) {
  const results = new Array(tasks.length);
  let next = 0;
  const attempt = async (task) => {
    for (let n = 0; ; n++) {
      try { return await task(); } catch (e) { if (n >= retries) return { error: e.message }; }
    }
  };
  const worker = async () => {
    while (next < tasks.length) { const i = next++; results[i] = await attempt(tasks[i]); }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

module.exports = { validThaiId, summarize, paginate, freeSlots, breadcrumbs, runAll };
if (require.main === module) require('./_grader')(module.exports);
