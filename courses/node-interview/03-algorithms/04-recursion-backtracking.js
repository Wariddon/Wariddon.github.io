// =============================================================
// 04 — Recursion, Backtracking, Dynamic Programming (พื้นฐาน)
// =============================================================
const { check } = require('../02-data-structures/_assert');

// ---------- Recursion: ต้องมี (1) base case (2) ทำให้ปัญหาเล็กลงทุกครั้ง ----------
const sum = (a) => (a.length ? a[0] + sum(a.slice(1)) : 0);
const reverseStr = (s) => (s === '' ? '' : reverseStr(s.slice(1)) + s[0]);
const power = (b, e) => (e === 0 ? 1 : e % 2 ? b * power(b, e - 1) : power(b * b, e / 2)); // fast power O(log e)
check('sum', sum([1, 2, 3, 4]), 10);
check('reverseStr', reverseStr('node'), 'edon');
check('power(2,10)', power(2, 10), 1024);

// Flatten nested array (ถามบ่อย)
const flatten = (a) => a.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), []);
check('flatten', flatten([1, [2, [3, [4, [5]]]]]), [1, 2, 3, 4, 5]);

// Deep clone (ถามบ่อย)
function deepClone(v, seen = new WeakMap()) {
  if (v === null || typeof v !== 'object') return v;
  if (v instanceof Date) return new Date(v);
  if (seen.has(v)) return seen.get(v); // กัน circular reference
  const out = Array.isArray(v) ? [] : {};
  seen.set(v, out);
  for (const k of Object.keys(v)) out[k] = deepClone(v[k], seen);
  return out;
}
const orig = { a: 1, b: { c: [1, 2] } }; orig.self = orig;
const cl = deepClone(orig);
check('deepClone ไม่แชร์ reference', [cl.b.c !== orig.b.c, cl.self === cl], [true, true]);

// Deep equal
const deepEqual = (a, b) => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => deepEqual(a[k], b[k]));
};
check('deepEqual', [deepEqual({ x: [1, { y: 2 }] }, { x: [1, { y: 2 }] }), deepEqual({ x: 1 }, { x: 2 })], [true, false]);

// ---------- Backtracking: ลองทุกทาง แล้วถอยกลับ (choose → explore → un-choose) ----------
function subsets(nums) {
  const out = [];
  const bt = (start, path) => {
    out.push([...path]);
    for (let i = start; i < nums.length; i++) { path.push(nums[i]); bt(i + 1, path); path.pop(); }
  };
  bt(0, []);
  return out;
}
check('subsets', subsets([1, 2, 3]), [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]);

function permutations(nums) {
  const out = [];
  const used = new Array(nums.length).fill(false);
  const bt = (path) => {
    if (path.length === nums.length) return out.push([...path]);
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true; path.push(nums[i]);
      bt(path);
      used[i] = false; path.pop();
    }
  };
  bt([]);
  return out;
}
check('permutations count 3! = 6', permutations([1, 2, 3]).length, 6);

function combinationSum(cands, target) {
  const out = [];
  const bt = (start, remain, path) => {
    if (remain === 0) return out.push([...path]);
    for (let i = start; i < cands.length; i++) {
      if (cands[i] > remain) continue;
      path.push(cands[i]); bt(i, remain - cands[i], path); path.pop();
    }
  };
  bt(0, target, []);
  return out;
}
check('combinationSum([2,3,6,7], 7)', combinationSum([2, 3, 6, 7], 7), [[2, 2, 3], [7]]);

// ---------- Dynamic Programming: recursion + จำคำตอบย่อย ----------
// 1) Top-down (memoization)  2) Bottom-up (tabulation)
function climbStairs(n) { // ขึ้นบันได 1 หรือ 2 ขั้น มีกี่วิธี (= Fibonacci)
  let a = 1, b = 1;
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}
check('climbStairs(5)', climbStairs(5), 8);

function coinChange(coins, amount) { // ใช้เหรียญน้อยสุดกี่เหรียญ
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
  return dp[amount] === Infinity ? -1 : dp[amount];
}
check('coinChange([1,2,5], 11)', coinChange([1, 2, 5], 11), 3);

function maxSubArray(nums) { // Kadane's algorithm 🎯 O(n)
  let best = nums[0], cur = nums[0];
  for (let i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); }
  return best;
}
check('maxSubArray (Kadane)', maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]), 6);

function maxProfit(prices) { // ซื้อขายหุ้น 1 ครั้งได้กำไรสูงสุด
  let min = Infinity, profit = 0;
  for (const p of prices) { min = Math.min(min, p); profit = Math.max(profit, p - min); }
  return profit;
}
check('maxProfit', maxProfit([7, 1, 5, 3, 6, 4]), 5);

function lcs(a, b) { // Longest Common Subsequence (2D DP)
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length];
}
check('lcs("abcde","ace")', lcs('abcde', 'ace'), 3);
