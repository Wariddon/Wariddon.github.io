// =============================================================
// 04 — Functions: declaration, expression, arrow, closure, this,
//      higher-order, callback, recursion, currying, IIFE, call/apply/bind
// =============================================================

// ---------- 1) 3 วิธีสร้างฟังก์ชัน ----------
function add(a, b) { return a + b; }                 // declaration (ถูก hoist ทั้งตัว)
const sub = function (a, b) { return a - b; };       // expression
const mul = (a, b) => a * b;                          // arrow (return อัตโนมัติถ้าเขียนบรรทัดเดียว)
const toObj = (id) => ({ id });                       // คืน object ต้องครอบด้วย ()
console.log(add(2, 3), sub(5, 1), mul(3, 4), toObj(7));

console.log('hoisted declaration:', hoistedFn()); // เรียกก่อนประกาศได้
function hoistedFn() { return 'ok'; }

// ---------- 2) Parameters ----------
function greet(name = 'Guest', ...tags) {   // default + rest
  return `Hi ${name} [${tags.join(',')}]`;
}
console.log(greet(), greet('Wa', 'dev', 'scb'));

// ส่ง object เป็น parameter + destructuring (นิยมใน API จริง)
function createUser({ name, role = 'user', active = true } = {}) {
  return { name, role, active };
}
console.log(createUser({ name: 'Wa' }));

// ---------- 3) Function เป็น first-class citizen 🎯 ----------
// เก็บในตัวแปรได้ / ส่งเป็น argument ได้ / return จากฟังก์ชันได้
// Higher-Order Function = ฟังก์ชันที่รับหรือคืนฟังก์ชัน
function repeat(n, fn) { for (let i = 0; i < n; i++) fn(i); }
repeat(3, (i) => console.log('callback รอบที่', i));

function multiplier(factor) { return (x) => x * factor; }
const double = multiplier(2);
const triple = multiplier(3);
console.log('HOF:', double(5), triple(5));

// ---------- 4) Closure 🎯🎯 (ถามบ่อยมาก) ----------
// ฟังก์ชันด้านใน "จำ" ตัวแปรของ scope ที่มันถูกสร้างได้ แม้ฟังก์ชันด้านนอกจะ return ไปแล้ว
function createCounter() {
  let count = 0; // ตัวแปร private — ข้างนอกเข้าถึงตรง ๆ ไม่ได้
  return {
    inc: () => ++count,
    dec: () => --count,
    get: () => count,
  };
}
const c1 = createCounter();
const c2 = createCounter();
c1.inc(); c1.inc(); c2.inc();
console.log('closure c1 =', c1.get(), '| c2 =', c2.get());

// ใช้งานจริง: memoize (cache ผลลัพธ์)
function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (cache.has(n)) return cache.get(n);
    const result = fn(n);
    cache.set(n, result);
    return result;
  };
}
const slowSquare = (n) => { for (let i = 0; i < 1e6; i++); return n * n; };
const fastSquare = memoize(slowSquare);
console.time('first'); fastSquare(9); console.timeEnd('first');
console.time('cached'); fastSquare(9); console.timeEnd('cached');

// ใช้งานจริง: once (ให้ทำงานครั้งเดียว เช่น init DB connection)
function once(fn) {
  let done = false, result;
  return (...args) => (done ? result : ((done = true), (result = fn(...args))));
}
const init = once(() => { console.log('init ถูกเรียกจริง'); return 'connected'; });
console.log(init(), init(), init());

// ---------- 5) this 🎯 ----------
// function ปกติ: this ขึ้นกับ "ใครเรียก"
// arrow function: ไม่มี this ของตัวเอง ใช้ this ของ scope ที่ครอบอยู่ (lexical this)
const obj = {
  name: 'obj',
  normal() { return this.name; },
  arrow: () => typeof this, // this ระดับ module ของ CommonJS = module.exports ({})
  delayed() {
    setTimeout(() => console.log('arrow ใน method ได้ this ของ method:', this.name), 0);
  },
};
console.log('normal:', obj.normal(), '| arrow:', obj.arrow());
obj.delayed();
const detached = obj.normal;
console.log('ดึง method ออกมาเรียกเดี่ยว ๆ this หาย:', detached?.call(undefined) ?? '(undefined)');

// ---------- 6) call / apply / bind ----------
function introduce(greeting, punct) { return `${greeting}, I am ${this.name}${punct}`; }
const me = { name: 'Wariddon' };
console.log(introduce.call(me, 'Hi', '!'));     // ส่ง args ทีละตัว
console.log(introduce.apply(me, ['Hello', '.'])); // ส่ง args เป็น array
const bound = introduce.bind(me, 'Yo');           // คืนฟังก์ชันใหม่ที่ล็อค this
console.log(bound('~'));

// ---------- 7) Recursion ----------
// ต้องมี base case เสมอ ไม่งั้น stack overflow
function factorial(n) { return n <= 1 ? 1 : n * factorial(n - 1); }
function fib(n, memo = {}) {
  if (n <= 1) return n;
  if (memo[n]) return memo[n];
  return (memo[n] = fib(n - 1, memo) + fib(n - 2, memo));
}
console.log('factorial(5) =', factorial(5), '| fib(50) =', fib(50));

// ---------- 8) Currying & Compose ----------
const curryAdd = (a) => (b) => (c) => a + b + c;
console.log('curry:', curryAdd(1)(2)(3));

const compose = (...fns) => (x) => fns.reduceRight((acc, fn) => fn(acc), x);
const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
const inc = (x) => x + 1;
console.log('compose(double, inc)(5) =', compose(double, inc)(5)); // double(inc(5)) = 12
console.log('pipe(double, inc)(5)    =', pipe(double, inc)(5));    // inc(double(5)) = 11

// ---------- 9) IIFE (Immediately Invoked Function Expression) ----------
(function () { console.log('IIFE รันทันที — สมัยก่อนใช้สร้าง private scope'); })();

// ---------- 10) Pure function vs side effect ----------
// pure: input เดิม → output เดิมเสมอ, ไม่แก้ของข้างนอก (เทสง่าย)
const pureAdd = (arr, x) => [...arr, x];
const impureAdd = (arr, x) => { arr.push(x); return arr; };
const base = [1];
pureAdd(base, 2);
console.log('หลัง pure base =', base);
impureAdd(base, 2);
console.log('หลัง impure base =', base);

// ---------- 11) Debounce / Throttle 🎯 (ชอบให้เขียนสด) ----------
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
function throttle(fn, ms) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
  };
}
const search = debounce((q) => console.log('debounce ยิง search แค่ครั้งสุดท้าย:', q), 50);
['n', 'no', 'nod', 'node'].forEach((q) => search(q));
const log = throttle((v) => console.log('throttle:', v), 1000);
[1, 2, 3].forEach(log); // ยิงแค่ 1
