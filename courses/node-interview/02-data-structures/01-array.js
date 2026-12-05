// =============================================================
// 01 — Array: โครงสร้างพื้นฐานที่สุด + Dynamic Array ทำเอง
// =============================================================
const { check } = require('./_assert');

// Array ใน JS = dynamic array (ขยายขนาดเองได้), เก็บต่อกันใน memory → access ด้วย index = O(1)
// insert/delete ตรงกลางหรือหัว = O(n) เพราะต้องเลื่อนสมาชิกที่เหลือ

// ---------- สร้าง Dynamic Array เอง (เข้าใจว่าข้างในทำงานยังไง) ----------
class DynamicArray {
  constructor(capacity = 2) {
    this.capacity = capacity;
    this.length = 0;
    this.data = new Array(capacity); // จำลอง memory ขนาดคงที่
  }

  get(i) {                              // O(1)
    if (i < 0 || i >= this.length) throw new RangeError('index out of bounds');
    return this.data[i];
  }

  push(v) {                             // O(1) amortized 🎯
    if (this.length === this.capacity) this.#resize(this.capacity * 2);
    this.data[this.length++] = v;
  }

  pop() {                               // O(1)
    if (this.length === 0) return undefined;
    const v = this.data[--this.length];
    this.data[this.length] = undefined;
    return v;
  }

  insert(i, v) {                        // O(n) — เลื่อนของไปขวา
    if (i < 0 || i > this.length) throw new RangeError('index out of bounds');
    if (this.length === this.capacity) this.#resize(this.capacity * 2);
    for (let k = this.length; k > i; k--) this.data[k] = this.data[k - 1];
    this.data[i] = v;
    this.length++;
  }

  removeAt(i) {                         // O(n) — เลื่อนของไปซ้าย
    const v = this.get(i);
    for (let k = i; k < this.length - 1; k++) this.data[k] = this.data[k + 1];
    this.data[--this.length] = undefined;
    return v;
  }

  #resize(newCap) {                     // O(n) แต่เกิดไม่บ่อย → เฉลี่ยแล้ว push ยัง O(1)
    const next = new Array(newCap);
    for (let k = 0; k < this.length; k++) next[k] = this.data[k];
    this.data = next;
    this.capacity = newCap;
  }

  toArray() { return this.data.slice(0, this.length); }
}

console.log('DynamicArray');
const da = new DynamicArray();
[10, 20, 30].forEach((v) => da.push(v));
check('push x3 (capacity โตเป็น 4)', [da.toArray(), da.capacity], [[10, 20, 30], 4]);
da.insert(1, 15);
check('insert(1,15)', da.toArray(), [10, 15, 20, 30]);
check('removeAt(2)', da.removeAt(2), 20);
check('pop', da.pop(), 30);
check('final', da.toArray(), [10, 15]);

// ---------- เทคนิค Array ที่ใช้ในโจทย์บ่อย ----------
console.log('\nArray techniques');

// 1) Reverse in-place (two pointers) O(n) time, O(1) space
function reverseInPlace(a) {
  for (let l = 0, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
  return a;
}
check('reverseInPlace', reverseInPlace([1, 2, 3, 4, 5]), [5, 4, 3, 2, 1]);

// 2) Rotate right by k  [1,2,3,4,5], k=2 → [4,5,1,2,3]
function rotate(a, k) {
  k %= a.length;
  const rev = (l, r) => { while (l < r) { [a[l], a[r]] = [a[r], a[l]]; l++; r--; } };
  rev(0, a.length - 1); rev(0, k - 1); rev(k, a.length - 1);
  return a;
}
check('rotate k=2', rotate([1, 2, 3, 4, 5], 2), [4, 5, 1, 2, 3]);

// 3) Prefix sum → ตอบผลรวมช่วง [i..j] ได้ O(1)
function prefixSum(a) {
  const p = [0];
  for (const x of a) p.push(p.at(-1) + x);
  return (i, j) => p[j + 1] - p[i];
}
const rangeSum = prefixSum([3, 1, 4, 1, 5, 9]);
check('rangeSum(1,3)', rangeSum(1, 3), 6);

// 4) Remove duplicates from sorted array in-place
function dedupeSorted(a) {
  let w = 0;
  for (let r = 0; r < a.length; r++) if (r === 0 || a[r] !== a[r - 1]) a[w++] = a[r];
  a.length = w;
  return a;
}
check('dedupeSorted', dedupeSorted([1, 1, 2, 3, 3, 3, 4]), [1, 2, 3, 4]);

// 5) Move zeros to end (keep order)
function moveZeros(a) {
  let w = 0;
  for (const x of a) if (x !== 0) a[w++] = x;
  while (w < a.length) a[w++] = 0;
  return a;
}
check('moveZeros', moveZeros([0, 1, 0, 3, 12]), [1, 3, 12, 0, 0]);

// 6) Matrix (2D array) — transpose
const matrix = [[1, 2, 3], [4, 5, 6]];
const transpose = (m) => m[0].map((_, c) => m.map((row) => row[c]));
check('transpose', transpose(matrix), [[1, 4], [2, 5], [3, 6]]);

// 🎯 ระวัง: new Array(3).fill([]) → ทุกช่องชี้ array เดียวกัน!
const wrong = new Array(3).fill([]); wrong[0].push('x');
const right = Array.from({ length: 3 }, () => []); right[0].push('x');
check('fill([]) trap', [wrong[2].length, right[2].length], [1, 0]);
