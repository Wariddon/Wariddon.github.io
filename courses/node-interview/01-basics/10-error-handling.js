// =============================================================
// 10 — Error Handling: try/catch/finally, custom error, async error
// =============================================================

// ---------- try / catch / finally ----------
function parseAmount(input) {
  try {
    const n = Number(input);
    if (Number.isNaN(n)) throw new TypeError(`"${input}" is not a number`);
    return n;
  } catch (err) {
    console.log('caught:', err.name, '-', err.message);
    return null;
  } finally {
    console.log('finally รันเสมอ (เช่นปิด connection)');
  }
}
console.log(parseAmount('100'), parseAmount('abc'));

// ---------- Built-in error types ----------
// Error, TypeError, RangeError, ReferenceError, SyntaxError
try { null.x; } catch (e) { console.log(e instanceof TypeError, e.message); }

// ---------- Custom Error (ใช้จริงใน API) ----------
class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL', cause } = {}) {
    super(message, { cause });   // cause = error ต้นทาง (ES2022)
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
  }
}
class NotFoundError extends AppError {
  constructor(what) { super(`${what} not found`, { status: 404, code: 'NOT_FOUND' }); }
}
class ValidationError extends AppError {
  constructor(details) { super('Validation failed', { status: 400, code: 'VALIDATION' }); this.details = details; }
}

function findUser(id) {
  if (typeof id !== 'number') throw new ValidationError({ id: 'must be number' });
  if (id !== 1) throw new NotFoundError(`User ${id}`);
  return { id, name: 'Wa' };
}

for (const id of [1, 2, 'x']) {
  try {
    console.log('found', findUser(id));
  } catch (e) {
    if (e instanceof AppError) {
      // แปลงเป็น HTTP response — pattern เดียวกับ error middleware ใน Express
      console.log({ status: e.status, body: { code: e.code, message: e.message, details: e.details } });
    } else throw e;
  }
}

// wrap error พร้อม cause
try {
  try { JSON.parse('{oops'); } catch (e) { throw new AppError('Cannot read config', { cause: e }); }
} catch (e) {
  console.log(e.message, '← cause:', e.cause.name);
}

// ---------- Async errors ----------
async function failing() { throw new AppError('async boom', { status: 502 }); }
(async () => {
  try { await failing(); } catch (e) { console.log('async caught:', e.message, e.status); }

  // 🎯 Pattern แบบ Go: [err, data] ไม่ต้อง try/catch ทุกที่
  const to = (p) => p.then((d) => [null, d]).catch((e) => [e, null]);
  const [err, data] = await to(failing());
  console.log('to() pattern →', err?.message, data);
})();

// ---------- Global handlers (ตั้งไว้ใน entry point ของ app) ----------
// process.on('uncaughtException', (err) => { log(err); process.exit(1); });
// process.on('unhandledRejection', (reason) => { log(reason); process.exit(1); });
// 🎯 หลัง uncaughtException state ของ app ไม่น่าเชื่อถือแล้ว → ควร log แล้ว restart (ให้ PM2/K8s ปลุกใหม่)
