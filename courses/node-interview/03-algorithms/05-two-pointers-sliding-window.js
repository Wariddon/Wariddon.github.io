// =============================================================
// 05 — Patterns ที่แก้โจทย์ได้เยอะที่สุด: Two Pointers & Sliding Window 🎯
// =============================================================
const { check } = require('../02-data-structures/_assert');

// ---------- Two Pointers ----------
// ใช้เมื่อ: array เรียงแล้ว, หาคู่, palindrome, รวม/แบ่ง array
const isPalindrome = (s) => {
  const t = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (let l = 0, r = t.length - 1; l < r; l++, r--) if (t[l] !== t[r]) return false;
  return true;
};
check('isPalindrome', [isPalindrome('A man, a plan, a canal: Panama'), isPalindrome('node')], [true, false]);

function twoSumSorted(a, target) {
  let l = 0, r = a.length - 1;
  while (l < r) {
    const s = a[l] + a[r];
    if (s === target) return [l, r];
    s < target ? l++ : r--;
  }
  return [];
}
check('twoSumSorted', twoSumSorted([2, 7, 11, 15], 18), [1, 2]);

function threeSum(nums) {
  const a = [...nums].sort((x, y) => x - y), out = [];
  for (let i = 0; i < a.length - 2; i++) {
    if (i && a[i] === a[i - 1]) continue;
    let l = i + 1, r = a.length - 1;
    while (l < r) {
      const s = a[i] + a[l] + a[r];
      if (s === 0) { out.push([a[i], a[l], a[r]]); while (a[l] === a[++l]); while (a[r] === a[--r]); }
      else s < 0 ? l++ : r--;
    }
  }
  return out;
}
check('threeSum', threeSum([-1, 0, 1, 2, -1, -4]), [[-1, -1, 2], [-1, 0, 1]]);

function maxArea(h) { // Container with most water
  let l = 0, r = h.length - 1, best = 0;
  while (l < r) { best = Math.max(best, Math.min(h[l], h[r]) * (r - l)); h[l] < h[r] ? l++ : r--; }
  return best;
}
check('maxArea', maxArea([1, 8, 6, 2, 5, 4, 8, 3, 7]), 49);

function mergeSortedArrays(a, b) {
  const out = []; let i = 0, j = 0;
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
  return [...out, ...a.slice(i), ...b.slice(j)];
}
check('mergeSortedArrays', mergeSortedArrays([1, 4, 7], [2, 3, 8, 9]), [1, 2, 3, 4, 7, 8, 9]);

// ---------- Sliding Window ----------
// ใช้เมื่อ: subarray / substring ต่อเนื่อง, หาค่า max/min/ยาวสุด ในช่วง
// Fixed window
function maxSumK(a, k) {
  let sum = a.slice(0, k).reduce((x, y) => x + y, 0), best = sum;
  for (let i = k; i < a.length; i++) { sum += a[i] - a[i - k]; best = Math.max(best, sum); }
  return best;
}
check('maxSumK k=3', maxSumK([2, 1, 5, 1, 3, 2], 3), 9);

// Variable window: subarray สั้นสุดที่ผลรวม >= target
function minSubArrayLen(target, a) {
  let l = 0, sum = 0, best = Infinity;
  for (let r = 0; r < a.length; r++) {
    sum += a[r];
    while (sum >= target) { best = Math.min(best, r - l + 1); sum -= a[l++]; }
  }
  return best === Infinity ? 0 : best;
}
check('minSubArrayLen', minSubArrayLen(7, [2, 3, 1, 2, 4, 3]), 2);

// Find all anagrams of p in s
function findAnagrams(s, p) {
  const need = new Array(26).fill(0), win = new Array(26).fill(0), out = [];
  const idx = (c) => c.charCodeAt(0) - 97;
  for (const c of p) need[idx(c)]++;
  for (let r = 0; r < s.length; r++) {
    win[idx(s[r])]++;
    if (r >= p.length) win[idx(s[r - p.length])]--;
    if (r >= p.length - 1 && win.every((v, i) => v === need[i])) out.push(r - p.length + 1);
  }
  return out;
}
check('findAnagrams', findAnagrams('cbaebabacd', 'abc'), [0, 6]);

// ใช้จริง: Rate limiter แบบ sliding window log (เช่นจำกัด OTP 3 ครั้ง/นาที)
class RateLimiter {
  #hits = new Map();
  constructor(limit, windowMs) { this.limit = limit; this.windowMs = windowMs; }
  allow(key, now = Date.now()) {
    const q = (this.#hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (q.length >= this.limit) { this.#hits.set(key, q); return false; }
    q.push(now); this.#hits.set(key, q);
    return true;
  }
}
const rl = new RateLimiter(3, 60_000);
check('rate limit 3/min', [0, 1000, 2000, 3000, 61_000].map((t) => rl.allow('0812345678', t)), [true, true, true, false, true]);
// (production ใช้ Redis ZSET หรือ INCR+EXPIRE เพราะมีหลาย instance)
