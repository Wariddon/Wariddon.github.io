// =============================================================
// 11 — Node Core Modules: fs, path, os, process, events, stream,
//      buffer, crypto, child_process, worker_threads
// =============================================================
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter, once } = require('node:events');
const { Readable, Transform, pipeline } = require('node:stream');
const crypto = require('node:crypto');

(async () => {
  // ---------- path ----------
  const file = path.join(__dirname, 'tmp', 'demo.txt');   // join ใช้ separator ตาม OS (\ บน Windows)
  console.log('path.join  :', path.relative(process.cwd(), file));
  console.log('basename   :', path.basename(file), '| ext:', path.extname(file), '| dir:', path.basename(path.dirname(file)));
  console.log('resolve    :', path.isAbsolute(path.resolve('x')));

  // ---------- fs (promises) ----------
  await fsp.mkdir(path.dirname(file), { recursive: true });
  await fsp.writeFile(file, 'line1\n');
  await fsp.appendFile(file, 'line2\n');
  console.log('readFile   :', JSON.stringify(await fsp.readFile(file, 'utf8')));
  console.log('exists?    :', fs.existsSync(file), '| size:', (await fsp.stat(file)).size, 'bytes');
  console.log('readdir    :', (await fsp.readdir(__dirname)).filter((f) => f.endsWith('.js')).length, 'js files');
  // 🎯 fs.readFileSync = block event loop → ใช้ได้ตอน startup เท่านั้น ห้ามใช้ใน request handler

  // ---------- os / process ----------
  console.log('os         :', os.platform(), os.arch(), os.cpus().length, 'CPUs', Math.round(os.totalmem() / 1e9), 'GB');
  console.log('process    : pid', process.pid, '| node', process.version, '| cwd', path.basename(process.cwd()));
  console.log('env        : NODE_ENV =', process.env.NODE_ENV ?? '(not set)');
  console.log('argv       :', process.argv.slice(2)); // node file.js a b → ['a','b']
  console.log('memory     :', Math.round(process.memoryUsage().heapUsed / 1e6), 'MB heap used');

  // ---------- EventEmitter 🎯 (หัวใจของ Node — stream, http server ล้วน extends ตัวนี้) ----------
  class OrderService extends EventEmitter {
    place(order) {
      this.emit('placed', order);
      if (order.total > 1000) this.emit('big-order', order);
    }
  }
  const svc = new OrderService();
  svc.on('placed', (o) => console.log('event placed  → send email for order', o.id));
  svc.on('placed', (o) => console.log('event placed  → push LINE for order', o.id));
  svc.once('big-order', (o) => console.log('event once    → notify manager', o.id));
  svc.place({ id: 1, total: 5000 });
  svc.place({ id: 2, total: 9000 }); // big-order ไม่ยิงซ้ำเพราะใช้ once
  console.log('listenerCount:', svc.listenerCount('placed'));
  setTimeout(() => svc.emit('ready', 'ok'), 5);
  const [val] = await once(svc, 'ready'); // รอ event แบบ await
  console.log('await once   →', val);

  // ---------- Stream 🎯 (ประมวลผลข้อมูลทีละก้อน ไม่ต้องโหลดทั้งไฟล์เข้า memory) ----------
  // 4 ชนิด: Readable, Writable, Duplex, Transform
  const upper = new Transform({
    transform(chunk, _enc, cb) { cb(null, chunk.toString().toUpperCase()); },
  });
  const chunks = [];
  await new Promise((res, rej) =>
    pipeline(
      Readable.from(['hello ', 'stream ', 'world']),
      upper,
      new (require('node:stream').Writable)({ write(c, _e, cb) { chunks.push(c.toString()); cb(); } }),
      (err) => (err ? rej(err) : res()),
    ),
  );
  console.log('stream       →', chunks.join(''));
  // ตัวอย่างจริง: fs.createReadStream('big.csv').pipe(transform).pipe(res)  ← ส่งไฟล์ 10GB ได้โดยใช้ RAM น้อย
  // 🎯 backpressure: ถ้าฝั่งเขียนช้ากว่าฝั่งอ่าน pipe/pipeline จะหยุดอ่านให้อัตโนมัติ

  // ---------- Buffer (ข้อมูล binary) ----------
  const buf = Buffer.from('สวัสดี', 'utf8');
  console.log('Buffer       →', buf.length, 'bytes (ภาษาไทย 3 bytes/ตัว)', '| base64:', buf.toString('base64'));

  // ---------- crypto ----------
  console.log('sha256       →', crypto.createHash('sha256').update('password').digest('hex').slice(0, 16) + '...');
  console.log('hmac         →', crypto.createHmac('sha256', 'secret').update('payload').digest('hex').slice(0, 16) + '...');
  console.log('uuid         →', crypto.randomUUID());
  // เก็บ password ใช้ scrypt/bcrypt/argon2 (มี salt + ช้าโดยตั้งใจ) ไม่ใช่ sha256 ตรง ๆ
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync('my-password', salt, 32);
  console.log('scrypt verify→', crypto.timingSafeEqual(hash, crypto.scryptSync('my-password', salt, 32)));

  // ---------- child_process & worker_threads (สรุปแนวคิด) ----------
  // child_process: รันโปรแกรมอื่น / แยก process (exec, spawn, fork)
  // worker_threads: งาน CPU หนัก (เช่น hash ไฟล์ใหญ่, image processing) ไม่ให้ block event loop
  // cluster / PM2: รันหลาย process ใช้ทุก CPU core (บน K8s นิยมใช้ 1 process/pod แล้ว scale pod แทน)
  const { execFileSync } = require('node:child_process');
  console.log('child_process→', execFileSync(process.execPath, ['-e', 'console.log(6*7)']).toString().trim());

  await fsp.rm(path.dirname(file), { recursive: true, force: true }); // ลบไฟล์ทดสอบ
})();
