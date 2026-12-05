// =============================================================
// 03 — Queue (FIFO: First In, First Out) — เหมือนคิวซื้อของ
// ใช้: job queue, BFS, rate limit, message broker (Kafka/RabbitMQ แนวคิดเดียวกัน)
// =============================================================
const { check } = require('./_assert');

// 🎯 ทำไมไม่ใช้ array.shift()? เพราะ shift = O(n) (ต้องเลื่อนทุกตัว) → คิวใหญ่ ๆ จะช้ามาก

// ---------- แบบที่ 1: Queue ด้วย object + head/tail pointer → O(1) ทุก operation ----------
class Queue {
  #items = {};
  #head = 0;
  #tail = 0;
  enqueue(x) { this.#items[this.#tail++] = x; return this; }
  dequeue() {
    if (this.isEmpty()) return undefined;
    const x = this.#items[this.#head];
    delete this.#items[this.#head++];
    return x;
  }
  peek() { return this.#items[this.#head]; }
  isEmpty() { return this.#tail === this.#head; }
  get size() { return this.#tail - this.#head; }
}

// ---------- แบบที่ 2: Queue ด้วย Linked List ----------
class LinkedQueue {
  #head = null;
  #tail = null;
  #size = 0;
  enqueue(value) {
    const node = { value, next: null };
    if (this.#tail) this.#tail.next = node; else this.#head = node;
    this.#tail = node;
    this.#size++;
    return this;
  }
  dequeue() {
    if (!this.#head) return undefined;
    const { value } = this.#head;
    this.#head = this.#head.next;
    if (!this.#head) this.#tail = null;
    this.#size--;
    return value;
  }
  get size() { return this.#size; }
}

console.log('Queue');
const q = new Queue().enqueue('a').enqueue('b').enqueue('c');
check('dequeue order', [q.dequeue(), q.dequeue()], ['a', 'b']);
check('size', q.size, 1);
const lq = new LinkedQueue().enqueue(1).enqueue(2);
check('LinkedQueue', [lq.dequeue(), lq.dequeue(), lq.dequeue()], [1, 2, undefined]);

// เทียบความเร็ว shift vs Queue
const N = 50_000;
let t = performance.now();
const arr = Array.from({ length: N }, (_, i) => i);
while (arr.length) arr.shift();
const shiftMs = performance.now() - t;
t = performance.now();
const fast = new Queue();
for (let i = 0; i < N; i++) fast.enqueue(i);
while (!fast.isEmpty()) fast.dequeue();
console.log(`  benchmark ${N}: array.shift ${shiftMs.toFixed(1)}ms vs Queue ${(performance.now() - t).toFixed(1)}ms`);

// ---------- Circular Queue (ring buffer, ขนาดคงที่) ----------
// ใช้ใน buffer ของ network / log / audio
class CircularQueue {
  constructor(k) { this.buf = new Array(k); this.k = k; this.head = 0; this.count = 0; }
  enqueue(x) {
    if (this.count === this.k) return false;
    this.buf[(this.head + this.count) % this.k] = x;
    this.count++;
    return true;
  }
  dequeue() {
    if (!this.count) return undefined;
    const x = this.buf[this.head];
    this.head = (this.head + 1) % this.k;
    this.count--;
    return x;
  }
}
console.log('\nCircularQueue');
const cq = new CircularQueue(3);
check('enqueue 1..4 (เต็มที่ 3)', [1, 2, 3, 4].map((x) => cq.enqueue(x)), [true, true, true, false]);
cq.dequeue();
check('wrap around', [cq.enqueue(4), cq.dequeue(), cq.dequeue(), cq.dequeue()], [true, 2, 3, 4]);

// ---------- Deque (เพิ่ม/ลบได้ทั้งสองหัว) ----------
// ใช้ใน sliding window maximum
function maxSlidingWindow(nums, k) {
  const dq = []; // เก็บ index, ค่าเรียงจากมากไปน้อย
  const out = [];
  nums.forEach((x, i) => {
    if (dq[0] <= i - k) dq.shift();                     // ตัวหน้าหลุด window
    while (dq.length && nums[dq.at(-1)] <= x) dq.pop(); // ตัวท้ายที่เล็กกว่าไม่มีวันเป็น max
    dq.push(i);
    if (i >= k - 1) out.push(nums[dq[0]]);
  });
  return out;
}
console.log('\nDeque');
check('maxSlidingWindow k=3', maxSlidingWindow([1, 3, -1, -3, 5, 3, 6, 7], 3), [3, 3, 5, 5, 6, 7]);

// ---------- Queue ด้วย 2 Stacks 🎯 (โจทย์คลาสสิก) ----------
class QueueFromStacks {
  #in = []; #out = [];
  enqueue(x) { this.#in.push(x); }
  dequeue() {
    if (!this.#out.length) while (this.#in.length) this.#out.push(this.#in.pop());
    return this.#out.pop(); // amortized O(1)
  }
}
const qs = new QueueFromStacks();
[1, 2, 3].forEach((x) => qs.enqueue(x));
check('QueueFromStacks', [qs.dequeue(), qs.dequeue()], [1, 2]);

// ---------- ใช้จริง: Job queue แบบ async มี concurrency ----------
class JobQueue {
  #q = new Queue();
  #running = 0;
  constructor(concurrency = 2) { this.concurrency = concurrency; this.done = []; }
  add(job) { this.#q.enqueue(job); this.#next(); }
  #next() {
    while (this.#running < this.concurrency && !this.#q.isEmpty()) {
      const job = this.#q.dequeue();
      this.#running++;
      job().then((r) => this.done.push(r)).finally(() => { this.#running--; this.#next(); });
    }
  }
}
const jq = new JobQueue(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
['sms-1', 'line-2', 'email-3', 'push-4'].forEach((name, i) => jq.add(async () => { await sleep(10 * (4 - i)); return name; }));
setTimeout(() => console.log('\nJobQueue finished order (concurrency 2):', jq.done), 150);
