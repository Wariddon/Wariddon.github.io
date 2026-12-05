// =============================================================
// 09 — Heap / Priority Queue 🎯
// Binary heap = complete binary tree เก็บใน array
//   Min-heap: parent <= children → ตัวที่เล็กที่สุดอยู่ index 0
//   index i → left = 2i+1, right = 2i+2, parent = floor((i-1)/2)
// peek O(1), push O(log n), pop O(log n), heapify O(n)
// ใช้: top-K, merge K sorted lists, Dijkstra, task scheduler, median stream
// (JS ไม่มี heap ในตัว — ต้องเขียนเองตอนสัมภาษณ์!)
// =============================================================
const { check } = require('./_assert');

class MinHeap {
  #data = [];
  constructor(compare = (a, b) => a - b) { this.compare = compare; } // ส่ง compare กลับด้าน = max-heap

  get size() { return this.#data.length; }
  peek() { return this.#data[0]; }

  push(value) {
    this.#data.push(value);
    this.#bubbleUp(this.#data.length - 1);
    return this;
  }

  pop() {
    const d = this.#data;
    if (!d.length) return undefined;
    const top = d[0];
    const last = d.pop();
    if (d.length) { d[0] = last; this.#sinkDown(0); }
    return top;
  }

  #bubbleUp(i) {                                   // ตัวใหม่ลอยขึ้นจนกว่าพ่อจะเล็กกว่า
    const d = this.#data;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.compare(d[i], d[p]) >= 0) break;
      [d[i], d[p]] = [d[p], d[i]];
      i = p;
    }
  }

  #sinkDown(i) {                                   // root ใหม่จมลงไปหาที่ที่ถูกต้อง
    const d = this.#data, n = d.length;
    while (true) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let smallest = i;
      if (l < n && this.compare(d[l], d[smallest]) < 0) smallest = l;
      if (r < n && this.compare(d[r], d[smallest]) < 0) smallest = r;
      if (smallest === i) break;
      [d[i], d[smallest]] = [d[smallest], d[i]];
      i = smallest;
    }
  }

  toArray() { return [...this.#data]; }
}

// ถ้าไฟล์นี้ถูก require จากไฟล์อื่น (เช่น 10-graph.js) ให้ export class แล้วหยุด ไม่ต้องรัน demo
// (CommonJS อนุญาตให้ return ที่ top-level ได้ เพราะทั้งไฟล์ถูกห่อด้วย function)
module.exports = { MinHeap };
if (require.main !== module) return;

console.log('MinHeap');
const h = new MinHeap();
[5, 3, 8, 1, 9, 2].forEach((x) => h.push(x));
check('peek (min)', h.peek(), 1);
check('pop all → sorted', Array.from({ length: 6 }, () => h.pop()), [1, 2, 3, 5, 8, 9]);

const maxH = new MinHeap((a, b) => b - a);
[5, 3, 8, 1].forEach((x) => maxH.push(x));
check('MaxHeap pop', [maxH.pop(), maxH.pop()], [8, 5]);

// ---------- Priority Queue ของงานจริง: notification ด่วนไปก่อน ----------
const pq = new MinHeap((a, b) => a.priority - b.priority || a.seq - b.seq); // priority เท่ากัน → มาก่อนได้ก่อน
let seq = 0;
const send = (msg, priority) => pq.push({ msg, priority, seq: seq++ });
send('marketing promo', 3); send('OTP login', 1); send('statement ready', 2); send('fraud alert', 1);
check('priority queue order', Array.from({ length: 4 }, () => pq.pop().msg), ['OTP login', 'fraud alert', 'statement ready', 'marketing promo']);

// =============================================================
// โจทย์ Heap
// =============================================================
console.log('\nHeap problems');

// Kth largest element — ใช้ min-heap ขนาด k → O(n log k)
function kthLargest(nums, k) {
  const heap = new MinHeap();
  for (const n of nums) { heap.push(n); if (heap.size > k) heap.pop(); }
  return heap.peek();
}
check('kthLargest k=2', kthLargest([3, 2, 1, 5, 6, 4], 2), 5);

// Merge K sorted arrays
function mergeKSorted(lists) {
  const heap = new MinHeap((a, b) => a.v - b.v);
  lists.forEach((l, i) => l.length && heap.push({ v: l[0], i, j: 0 }));
  const out = [];
  while (heap.size) {
    const { v, i, j } = heap.pop();
    out.push(v);
    if (j + 1 < lists[i].length) heap.push({ v: lists[i][j + 1], i, j: j + 1 });
  }
  return out;
}
check('mergeKSorted', mergeKSorted([[1, 4, 5], [1, 3, 4], [2, 6]]), [1, 1, 2, 3, 4, 4, 5, 6]);

// Median from data stream (2 heaps)
class MedianFinder {
  lo = new MinHeap((a, b) => b - a); // max-heap ครึ่งล่าง
  hi = new MinHeap();                // min-heap ครึ่งบน
  add(n) {
    this.lo.push(n);
    this.hi.push(this.lo.pop());
    if (this.hi.size > this.lo.size) this.lo.push(this.hi.pop());
  }
  median() { return this.lo.size > this.hi.size ? this.lo.peek() : (this.lo.peek() + this.hi.peek()) / 2; }
}
const mf = new MedianFinder();
const medians = [5, 15, 1, 3].map((n) => (mf.add(n), mf.median()));
check('running median', medians, [5, 10, 5, 4]);

// Heap sort O(n log n)
const heapSort = (arr) => { const hp = new MinHeap(); arr.forEach((x) => hp.push(x)); return arr.map(() => hp.pop()); };
check('heapSort', heapSort([9, 4, 7, 1, 8]), [1, 4, 7, 8, 9]);

