// =============================================================
// 06 — โจทย์ Coding Interview ยอดฮิต (JS/Node) — ลองเขียนเองก่อนดูเฉลย!
// =============================================================
const { check } = require('../02-data-structures/_assert');

// 1) FizzBuzz
const fizzBuzz = (n) => Array.from({ length: n }, (_, i) => ((i + 1) % 15 === 0 ? 'FizzBuzz' : (i + 1) % 3 === 0 ? 'Fizz' : (i + 1) % 5 === 0 ? 'Buzz' : i + 1));
check('fizzBuzz(15).slice(-3)', fizzBuzz(15).slice(-3), [13, 14, 'FizzBuzz']);

// 2) Reverse words
const reverseWords = (s) => s.trim().split(/\s+/).reverse().join(' ');
check('reverseWords', reverseWords('  hello   node world '), 'world node hello');

// 3) Capitalize each word
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
check('titleCase', titleCase('scb connect platform'), 'Scb Connect Platform');

// 4) Count vowels
const vowels = (s) => (s.match(/[aeiou]/gi) ?? []).length;
check('vowels', vowels('Interview'), 4);

// 5) Chunk array
const chunk = (a, size) => Array.from({ length: Math.ceil(a.length / size) }, (_, i) => a.slice(i * size, i * size + size));
check('chunk', chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);

// 6) Missing number 0..n
const missing = (a) => (a.length * (a.length + 1)) / 2 - a.reduce((x, y) => x + y, 0);
check('missing number', missing([3, 0, 1]), 2);

// 7) Single number (XOR trick)
const single = (a) => a.reduce((x, y) => x ^ y, 0);
check('single number', single([4, 1, 2, 1, 2]), 4);

// 8) Is prime / primes up to n (Sieve of Eratosthenes)
function sieve(n) {
  const isP = new Array(n + 1).fill(true); isP[0] = isP[1] = false;
  for (let i = 2; i * i <= n; i++) if (isP[i]) for (let j = i * i; j <= n; j += i) isP[j] = false;
  return isP.flatMap((p, i) => (p ? [i] : []));
}
check('sieve(30)', sieve(30), [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);

// 9) Product of array except self (ไม่ใช้การหาร) O(n)
function productExceptSelf(a) {
  const out = new Array(a.length).fill(1);
  for (let i = 1, p = 1; i < a.length; i++) out[i] = p *= a[i - 1];
  for (let i = a.length - 2, p = 1; i >= 0; i--) out[i] *= p *= a[i + 1];
  return out;
}
check('productExceptSelf', productExceptSelf([1, 2, 3, 4]), [24, 12, 8, 6]);

// 10) Merge intervals 🎯
function mergeIntervals(iv) {
  const s = [...iv].sort((a, b) => a[0] - b[0]), out = [s[0]];
  for (const [st, en] of s.slice(1)) {
    const last = out.at(-1);
    if (st <= last[1]) last[1] = Math.max(last[1], en); else out.push([st, en]);
  }
  return out;
}
check('mergeIntervals', mergeIntervals([[1, 3], [8, 10], [2, 6], [15, 18]]), [[1, 6], [8, 10], [15, 18]]);

// 11) String compression "aaabcc" → "a3b1c2"
const compress = (s) => s.replace(/(.)\1*/g, (m, c) => c + m.length);
check('compress', compress('aaabcc'), 'a3b1c2');

// 12) Roman to integer
function romanToInt(s) {
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  return [...s].reduce((sum, c, i) => sum + (v[c] < (v[s[i + 1]] ?? 0) ? -v[c] : v[c]), 0);
}
check('romanToInt', romanToInt('MCMXCIV'), 1994);

// 13) Implement Promise.all เอง 🎯🎯
function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = [];
    let done = 0;
    if (!items.length) return resolve(results);
    items.forEach((p, i) =>
      Promise.resolve(p).then((v) => { results[i] = v; if (++done === items.length) resolve(results); }, reject),
    );
  });
}

// 14) Implement EventEmitter เอง 🎯
class MiniEmitter {
  #events = new Map();
  on(e, fn) { (this.#events.get(e) ?? this.#events.set(e, []).get(e)).push(fn); return this; }
  off(e, fn) { this.#events.set(e, (this.#events.get(e) ?? []).filter((f) => f !== fn && f.orig !== fn)); return this; }
  once(e, fn) { const w = (...a) => { this.off(e, w); fn(...a); }; w.orig = fn; return this.on(e, w); }
  emit(e, ...args) { const l = this.#events.get(e); if (!l?.length) return false; [...l].forEach((f) => f(...args)); return true; }
}
const em = new MiniEmitter();
const got = [];
em.on('msg', (m) => got.push('on:' + m)).once('msg', (m) => got.push('once:' + m));
em.emit('msg', 1); em.emit('msg', 2);
check('MiniEmitter', got, ['on:1', 'once:1', 'on:2']);

// 15) Sleep + timeout wrapper ใช้กับ Promise.all ที่เขียนเอง
(async () => {
  const sleep = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
  check('promiseAll keeps order', await promiseAll([sleep(30, 'a'), sleep(10, 'b'), 'c']), ['a', 'b', 'c']);
  try { await promiseAll([sleep(10), Promise.reject(new Error('x'))]); } catch (e) { check('promiseAll rejects', e.message, 'x'); }
})();

// 16) Output prediction (คำถามแบบ "โค้ดนี้พิมพ์อะไร")
//   console.log([1,2,3] + [4,5])      → "1,2,34,5"
//   console.log(typeof NaN)           → "number"
//   console.log(0.1 + 0.2 === 0.3)    → false
//   console.log([] + {})              → "[object Object]"
//   console.log('b' + 'a' + +'a' + 'a') → "baNaNa"
check('output prediction', [[1, 2, 3] + [4, 5], typeof NaN, 'b' + 'a' + +'a' + 'a'], ['1,2,34,5', 'number', 'baNaNa']);
