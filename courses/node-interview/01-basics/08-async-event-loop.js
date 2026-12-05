// =============================================================
// 08 — Asynchronous: callback → Promise → async/await + Event Loop 🎯🎯🎯
// หัวข้อที่โดนถามบ่อยที่สุดในการสัมภาษณ์ Node.js
// =============================================================
const fs = require('node:fs');
const fsp = require('node:fs/promises');

const sleep = (ms, v) => new Promise((resolve) => setTimeout(() => resolve(v), ms));

async function main() {
  // ---------- 1) Event Loop: ลำดับการทำงาน ----------
  // Call stack (sync) → process.nextTick → Microtask (Promise) → Macrotask (timers → I/O → setImmediate)
  console.log('--- event loop order ---');
  await new Promise((resolve) => {
    let pending = 2;
    const done = () => --pending === 0 && resolve();
    // วางไว้ใน I/O callback (readFile) เพื่อให้ลำดับแน่นอน:
    // หลัง poll phase (I/O) → check phase (setImmediate) มาก่อน → แล้ววนไป timers (setTimeout)
    fs.readFile(__filename, () => {
      console.log('1. sync');
      setTimeout(() => { console.log('6. setTimeout (timers phase)'); done(); }, 0);
      setImmediate(() => { console.log('5. setImmediate (check phase)'); done(); });
      Promise.resolve().then(() => console.log('4. Promise.then (microtask)'));
      process.nextTick(() => console.log('3. process.nextTick (ก่อน microtask)'));
      console.log('2. sync');
    });
  });
  // หมายเหตุ: ถ้าเรียกที่ top-level ของ main module ลำดับ setTimeout(0) vs setImmediate สลับได้ (ไม่แน่นอน)
  //           แต่ใน I/O callback, setImmediate มาก่อนเสมอ
  // Event loop phases: timers → pending callbacks → poll (I/O) → check (setImmediate) → close callbacks

  // 🎯 คำอธิบายสั้นสำหรับตอบสัมภาษณ์:
  // "Node เป็น single-threaded ในส่วนรัน JS แต่ I/O ถูกส่งให้ libuv (thread pool / OS async)
  //  เมื่อเสร็จ callback จะถูกใส่คิว event loop จะหยิบมารันเมื่อ call stack ว่าง
  //  microtask (Promise) จะถูกเคลียร์หมดก่อนไป macrotask ถัดไปเสมอ"

  // ---------- 2) Callback (แบบเก่า, error-first) ----------
  console.log('\n--- callback ---');
  await new Promise((done) => {
    fs.readFile(__filename, 'utf8', (err, data) => {   // (err, result) = error-first callback
      if (err) return console.error(err);
      console.log('callback read', data.length, 'chars');
      done();
    });
  });
  // ปัญหา: callback hell (ซ้อนลึก ๆ อ่านยาก, จัดการ error ยาก)

  // ---------- 3) Promise ----------
  // สถานะ: pending → fulfilled (resolve) หรือ rejected (reject) — เปลี่ยนได้ครั้งเดียว
  console.log('\n--- promise ---');
  const p = new Promise((resolve, reject) => {
    const ok = true;
    setTimeout(() => (ok ? resolve('data!') : reject(new Error('fail'))), 10);
  });
  await p.then((v) => console.log('then:', v)).catch((e) => console.log('catch:', e.message)).finally(() => console.log('finally'));

  // ทำ callback → promise
  const { promisify } = require('node:util');
  const readFileP = promisify(fs.readFile);
  console.log('promisify:', (await readFileP(__filename, 'utf8')).length, 'chars');

  // ---------- 4) async / await ----------
  // async function คืน Promise เสมอ, await รอ Promise (หยุดแค่ฟังก์ชันนี้ ไม่ block thread)
  console.log('\n--- async/await ---');
  async function getUser(id) {
    await sleep(20);
    if (id < 0) throw new Error('invalid id');
    return { id, name: 'user' + id };
  }
  try {
    console.log(await getUser(1));
    await getUser(-1);
  } catch (e) {
    console.log('try/catch กับ await:', e.message);
  }

  // ---------- 5) 🎯 Sequential vs Parallel ----------
  console.log('\n--- sequential vs parallel ---');
  console.time('sequential');
  await sleep(100); await sleep(100); await sleep(100);
  console.timeEnd('sequential'); // ~300ms

  console.time('parallel');
  await Promise.all([sleep(100), sleep(100), sleep(100)]);
  console.timeEnd('parallel');   // ~100ms

  // ---------- 6) Promise combinators 🎯 ----------
  console.log('\n--- combinators ---');
  const ok = (v, ms) => sleep(ms, v);
  const bad = (msg, ms) => sleep(ms).then(() => { throw new Error(msg); });

  // all: รอครบทุกตัว, ถ้ามีตัวไหน reject → reject ทันที
  console.log('all       :', await Promise.all([ok('a', 10), ok('b', 20)]));
  await Promise.all([ok('a', 10), bad('boom', 5)]).catch((e) => console.log('all reject:', e.message));

  // allSettled: รอครบทุกตัว ไม่สนว่าสำเร็จหรือพัง
  const settled = await Promise.allSettled([ok('a', 10), bad('boom', 5)]);
  console.log('allSettled:', settled.map((s) => s.status));

  // race: ตัวแรกที่จบ (สำเร็จหรือพัง) — ใช้ทำ timeout
  const withTimeout = (promise, ms) => Promise.race([promise, bad(`timeout ${ms}ms`, ms)]);
  await withTimeout(ok('slow', 200), 50).catch((e) => console.log('race:', e.message));

  // any: ตัวแรกที่ "สำเร็จ" (พังหมดถึงจะ reject)
  console.log('any       :', await Promise.any([bad('x', 5), ok('first-success', 20), ok('later', 40)]));

  // ---------- 7) วนลูปกับ async ----------
  console.log('\n--- loops ---');
  const ids = [1, 2, 3];
  // ❌ forEach ไม่รอ await
  // ✅ for...of = ทีละตัวตามลำดับ
  for (const id of ids) console.log('for...of await', (await getUser(id)).name);
  // ✅ map + Promise.all = พร้อมกัน
  console.log('map+all', (await Promise.all(ids.map(getUser))).map((u) => u.name));

  // จำกัดจำนวน concurrent (เช่นยิง API ทีละ 2) 🎯
  async function mapLimit(items, limit, fn) {
    const results = [];
    let i = 0;
    const worker = async () => { while (i < items.length) { const idx = i++; results[idx] = await fn(items[idx]); } };
    await Promise.all(Array.from({ length: limit }, worker));
    return results;
  }
  console.log('mapLimit:', await mapLimit([1, 2, 3, 4, 5], 2, async (x) => { await sleep(10); return x * 2; }));

  // ---------- 8) Retry with exponential backoff (ใช้จริงกับ HTTP/Kafka) ----------
  async function retry(fn, { retries = 3, base = 10 } = {}) {
    for (let attempt = 0; ; attempt++) {
      try { return await fn(attempt); } catch (e) {
        if (attempt >= retries) throw e;
        const delay = base * 2 ** attempt;
        console.log(`  attempt ${attempt} failed (${e.message}) → retry in ${delay}ms`);
        await sleep(delay);
      }
    }
  }
  console.log('retry result:', await retry(async (n) => { if (n < 2) throw new Error('flaky'); return 'ok on attempt ' + n; }));

  // ---------- 9) fs/promises ----------
  const lines = (await fsp.readFile(__filename, 'utf8')).split('\n').length;
  console.log('\nfs/promises: this file has', lines, 'lines');

  // ---------- 10) Unhandled rejection ----------
  // ถ้า Promise reject แล้วไม่มีใคร catch → Node 15+ จะ crash process
  process.on('unhandledRejection', (r) => console.log('global unhandledRejection handler:', r));
}

main();
