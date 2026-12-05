// =============================================================
// 06 — Hash Table / Hash Map 🎯
// key → hash function → index ใน array (bucket) → เก็บ value
// เฉลี่ย O(1) ทั้ง get/set/delete, แย่สุด O(n) ถ้า collision เยอะ
// =============================================================
const { check } = require('./_assert');

// ---------- ทำ Hash Map เอง (separate chaining) ----------
class HashMap {
  constructor(capacity = 8) {
    this.buckets = Array.from({ length: capacity }, () => []);
    this.size = 0;
  }

  #hash(key) {                         // djb2-like: แปลง string เป็นตัวเลข
    const s = String(key);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
    return (h >>> 0) % this.buckets.length;
  }

  set(key, value) {
    const bucket = this.buckets[this.#hash(key)];
    const entry = bucket.find((e) => e[0] === key);
    if (entry) entry[1] = value;          // key ซ้ำ → อัปเดต
    else { bucket.push([key, value]); this.size++; }
    if (this.size / this.buckets.length > 0.75) this.#rehash(); // load factor 🎯
    return this;
  }

  get(key) {
    return this.buckets[this.#hash(key)].find((e) => e[0] === key)?.[1];
  }

  has(key) { return this.buckets[this.#hash(key)].some((e) => e[0] === key); }

  delete(key) {
    const bucket = this.buckets[this.#hash(key)];
    const i = bucket.findIndex((e) => e[0] === key);
    if (i === -1) return false;
    bucket.splice(i, 1);
    this.size--;
    return true;
  }

  #rehash() {                           // ขยาย 2 เท่าแล้วกระจาย key ใหม่
    const old = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    this.size = 0;
    for (const [k, v] of old) this.set(k, v);
  }

  keys() { return this.buckets.flat().map((e) => e[0]); }
}

console.log('HashMap (ทำเอง)');
const hm = new HashMap(4);
['alice', 'bob', 'carol', 'dave', 'eve'].forEach((n, i) => hm.set(n, i));
check('get', [hm.get('alice'), hm.get('eve'), hm.get('nobody')], [0, 4, undefined]);
check('size + rehash แล้ว capacity โต', [hm.size, hm.buckets.length], [5, 8]);
hm.set('bob', 99);
check('update', hm.get('bob'), 99);
check('delete', [hm.delete('bob'), hm.has('bob'), hm.size], [true, false, 4]);

// 🎯 Collision handling มี 2 แบบหลัก:
//   1) Separate chaining — แต่ละ bucket เป็น list (แบบข้างบน)
//   2) Open addressing  — ชนแล้วหาช่องว่างถัดไป (linear/quadratic probing)
// 🎯 Object vs Map: Map ดีกว่าเมื่อ key ไม่ใช่ string, เพิ่ม/ลบบ่อย, ต้องการ size, ต้องการลำดับการใส่

// =============================================================
// โจทย์ที่ Hash Map แก้ได้ O(n) (จากเดิม O(n²)) 🎯🎯
// =============================================================
console.log('\nInterview problems');

// ---------- Two Sum (ข้อแรกของ LeetCode ถามบ่อยมาก) ----------
function twoSum(nums, target) {
  const seen = new Map(); // value → index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
check('twoSum([2,7,11,15], 9)', twoSum([2, 7, 11, 15], 9), [0, 1]);

// ---------- Valid Anagram ----------
function isAnagram(a, b) {
  if (a.length !== b.length) return false;
  const count = new Map();
  for (const ch of a) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const ch of b) {
    if (!count.get(ch)) return false;
    count.set(ch, count.get(ch) - 1);
  }
  return true;
}
check('isAnagram', [isAnagram('listen', 'silent'), isAnagram('rat', 'car')], [true, false]);

// ---------- Group Anagrams ----------
function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
check('groupAnagrams', groupAnagrams(['eat', 'tea', 'tan', 'ate', 'nat', 'bat']), [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]);

// ---------- First non-repeating character ----------
function firstUnique(s) {
  const count = new Map();
  for (const ch of s) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const [ch, n] of count) if (n === 1) return ch; // Map เก็บลำดับการใส่
  return null;
}
check('firstUnique("leetcode")', firstUnique('leetcode'), 'l');

// ---------- Top K frequent ----------
function topKFrequent(nums, k) {
  const count = new Map();
  for (const n of nums) count.set(n, (count.get(n) ?? 0) + 1);
  // bucket sort: index = ความถี่ → O(n)
  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [n, c] of count) buckets[c].push(n);
  return buckets.flat().reverse().slice(0, k);
}
check('topKFrequent k=2', topKFrequent([1, 1, 1, 2, 2, 3], 2), [1, 2]);

// ---------- Subarray sum equals K (prefix sum + hash) ----------
function subarraySum(nums, k) {
  const seen = new Map([[0, 1]]);
  let sum = 0, count = 0;
  for (const n of nums) {
    sum += n;
    count += seen.get(sum - k) ?? 0;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
  }
  return count;
}
check('subarraySum([1,1,1], 2)', subarraySum([1, 1, 1], 2), 2);

// ---------- Longest consecutive sequence O(n) ----------
function longestConsecutive(nums) {
  const set = new Set(nums);
  let best = 0;
  for (const n of set) {
    if (set.has(n - 1)) continue; // เริ่มนับจากหัวของ sequence เท่านั้น
    let len = 1;
    while (set.has(n + len)) len++;
    best = Math.max(best, len);
  }
  return best;
}
check('longestConsecutive', longestConsecutive([100, 4, 200, 1, 3, 2]), 4);
