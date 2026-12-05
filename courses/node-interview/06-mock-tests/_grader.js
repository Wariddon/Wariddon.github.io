// ระบบตรวจของ Mock Coding Test — รันทุกเคส แล้วสรุปคะแนน
const assert = require('node:assert/strict');

module.exports = async function grade(fns) {
  const cases = {
    'ข้อ 1 validThaiId': () => {
      const { validThaiId } = fns;
      assert.equal(validThaiId('1101700230708'), true);
      assert.equal(validThaiId('1-1017-00230-70-8'), true);
      assert.equal(validThaiId('1101700230709'), false, 'checksum ผิดต้องเป็น false');
      assert.equal(validThaiId('110170023070'), false, '12 หลักต้องเป็น false');
      assert.equal(validThaiId('11017002307O8'), false, 'มีตัวอักษรต้องเป็น false');
      assert.equal(validThaiId(null), false, 'ไม่ใช่ string ต้องเป็น false');
    },
    'ข้อ 2 summarize': () => {
      const rows = fns.summarize([
        { id: 1, dept: 'สรรพากร', status: 'approved', createdAt: '2026-03-01' },
        { id: 2, dept: 'ที่ดิน', status: 'pending', createdAt: '2026-03-02' },
        { id: 3, dept: 'สรรพากร', status: 'rejected', createdAt: '2026-03-20' },
        { id: 4, dept: 'สรรพากร', status: 'approved', createdAt: '2026-04-01' },
        { id: 5, dept: 'สรรพากร', status: 'approved', createdAt: '2026-03-31' },
      ]);
      assert.deepEqual(rows, [
        { dept: 'ที่ดิน', month: '2026-03', total: 1, approved: 0, approvalRate: 0 },
        { dept: 'สรรพากร', month: '2026-03', total: 3, approved: 2, approvalRate: 0.67 },
        { dept: 'สรรพากร', month: '2026-04', total: 1, approved: 1, approvalRate: 1 },
      ]);
      assert.deepEqual(fns.summarize([]), []);
    },
    'ข้อ 3 paginate': () => {
      const items = Array.from({ length: 25 }, (_, i) => ({
        name: `Item ${String(i + 1).padStart(2, '0')}`, status: i % 2 ? 'done' : 'open', createdAt: `2026-01-${String(i + 1).padStart(2, '0')}`,
      }));
      const copy = JSON.stringify(items);
      const a = fns.paginate(items);
      assert.equal(a.data.length, 10); assert.deepEqual(a.meta, { page: 1, limit: 10, total: 25, totalPages: 3 });
      const b = fns.paginate(items, { page: 3 });
      assert.equal(b.data.length, 5);
      const c = fns.paginate(items, { q: 'item 1', status: 'open', sort: '-name' });
      assert.deepEqual(c.data.map((x) => x.name), ['Item 19', 'Item 17', 'Item 15', 'Item 13', 'Item 11']);
      assert.equal(fns.paginate(items, { limit: 1000 }).meta.limit, 100, 'limit สูงสุด 100');
      assert.equal(fns.paginate(items, { page: '-5' }).meta.page, 1, 'page ติดลบต้องเป็น 1');
      assert.equal(JSON.stringify(items), copy, 'ห้ามแก้ array ต้นฉบับ');
    },
    'ข้อ 4 freeSlots': () => {
      assert.deepEqual(fns.freeSlots([['09:00', '10:30'], ['10:00', '11:00'], ['13:00', '14:00']]),
        [['08:30', '09:00'], ['11:00', '13:00'], ['14:00', '17:00']]);
      assert.deepEqual(fns.freeSlots([]), [['08:30', '17:00']]);
      assert.deepEqual(fns.freeSlots([['08:00', '12:00'], ['11:00', '18:00']]), [], 'จองเต็มวัน');
      assert.deepEqual(fns.freeSlots([['13:00', '14:00'], ['09:00', '09:30']]), [['08:30', '09:00'], ['09:30', '13:00'], ['14:00', '17:00']], 'input ไม่เรียง');
    },
    'ข้อ 5 breadcrumbs': () => {
      const m = fns.breadcrumbs([
        { id: 3, parentId: 2, title: 'รายงาน' },
        { id: 1, parentId: null, title: 'หน้าแรก' },
        { id: 2, parentId: 1, title: 'ข้อมูล' },
      ]);
      assert.equal(m.get(3), 'หน้าแรก > ข้อมูล > รายงาน');
      assert.equal(m.get(1), 'หน้าแรก');
      assert.throws(() => fns.breadcrumbs([{ id: 1, parentId: 9, title: 'x' }]), 'parent ไม่มีอยู่');
      assert.throws(() => fns.breadcrumbs([{ id: 1, parentId: 2, title: 'a' }, { id: 2, parentId: 1, title: 'b' }]), 'วงวน');
    },
    'ข้อ 6 runAll': async () => {
      let running = 0, peak = 0;
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const job = (v, ms) => async () => { running++; peak = Math.max(peak, running); await sleep(ms); running--; return v; };
      let flaky = 0;
      const tasks = [job('a', 30), job('b', 10), async () => { if (++flaky < 3) throw new Error('503'); return 'c'; }, async () => { throw new Error('down'); }, job('e', 5)];
      const out = await fns.runAll(tasks, { limit: 2, retries: 2 });
      assert.deepEqual(out, ['a', 'b', 'c', { error: 'down' }, 'e']);
      assert.ok(peak <= 2, `รันพร้อมกันได้ไม่เกิน 2 (ได้ ${peak})`);
      assert.deepEqual(await fns.runAll([]), []);
    },
  };

  let pass = 0;
  for (const [name, run] of Object.entries(cases)) {
    try { await run(); pass++; console.log(`\x1b[32m✓ ${name}\x1b[0m`); }
    catch (e) { console.log(`\x1b[31m✗ ${name}\x1b[0m — ${e.message.split('\n')[0]}`); }
  }
  const total = Object.keys(cases).length;
  console.log(`\nคะแนน ${pass}/${total}${pass >= 4 ? '  ✅ ผ่านเกณฑ์' : ''}`);
  process.exitCode = pass === total ? 0 : 1;
};
