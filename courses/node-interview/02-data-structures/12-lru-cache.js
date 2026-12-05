// =============================================================
// 12 — LRU Cache 🎯🎯 (Least Recently Used) — โจทย์ออกแบบที่ถามบ่อยมาก
// get/put ต้อง O(1), เต็มแล้วไล่ตัวที่ "ไม่ได้ใช้นานที่สุด" ออก
// วิธีคลาสสิก: HashMap (หา node O(1)) + Doubly Linked List (ย้าย/ลบ node O(1))
// =============================================================
const { check } = require('./_assert');

// ---------- แบบที่ 1: HashMap + Doubly Linked List (คำตอบที่ interviewer อยากเห็น) ----------
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();                      // key → node
    this.head = { key: null, prev: null, next: null }; // sentinel: หัว = ใช้ล่าสุด
    this.tail = { key: null, prev: this.head, next: null }; // sentinel: ท้าย = เก่าสุด
    this.head.next = this.tail;
  }

  #remove(node) { node.prev.next = node.next; node.next.prev = node.prev; }
  #addFront(node) {
    node.next = this.head.next; node.prev = this.head;
    this.head.next.prev = node; this.head.next = node;
  }

  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this.#remove(node); this.#addFront(node);  // ใช้แล้ว → ย้ายไปหน้าสุด
    return node.value;
  }

  put(key, value) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.value = value;
      this.#remove(node); this.#addFront(node);
      return;
    }
    if (this.map.size === this.capacity) {     // เต็ม → ไล่ตัวท้ายออก
      const lru = this.tail.prev;
      this.#remove(lru);
      this.map.delete(lru.key);
    }
    const node = { key, value, prev: null, next: null };
    this.#addFront(node);
    this.map.set(key, node);
  }

  keys() { const k = []; for (let n = this.head.next; n !== this.tail; n = n.next) k.push(n.key); return k; }
}

console.log('LRUCache (Map + DLL)');
const c = new LRUCache(2);
c.put(1, 'one'); c.put(2, 'two');
check('get(1)', c.get(1), 'one');           // 1 กลายเป็นใช้ล่าสุด
c.put(3, 'three');                          // ไล่ 2 ออก
check('get(2) ถูกไล่', c.get(2), -1);
c.put(4, 'four');                           // ไล่ 1 ออก
check('get 1,3,4', [c.get(1), c.get(3), c.get(4)], [-1, 'three', 'four']);
check('order (ใหม่ → เก่า)', c.keys(), [4, 3]);

// ---------- แบบที่ 2: ใช้ Map อย่างเดียว (Map จำลำดับการ insert) ----------
// สั้นมาก ใช้ในงานจริงได้ — แต่ตอนสัมภาษณ์ควรอธิบายแบบที่ 1 ได้ด้วย
class LRUMap {
  #m = new Map();
  constructor(cap) { this.cap = cap; }
  get(k) {
    if (!this.#m.has(k)) return -1;
    const v = this.#m.get(k);
    this.#m.delete(k); this.#m.set(k, v);    // ย้ายไปท้าย = ใหม่สุด
    return v;
  }
  put(k, v) {
    this.#m.delete(k);
    this.#m.set(k, v);
    if (this.#m.size > this.cap) this.#m.delete(this.#m.keys().next().value); // ตัวแรก = เก่าสุด
  }
}
console.log('\nLRUMap (Map only)');
const m = new LRUMap(2);
m.put('a', 1); m.put('b', 2); m.get('a'); m.put('c', 3);
check('b ถูกไล่', [m.get('a'), m.get('b'), m.get('c')], [1, -1, 3]);

// เชื่อมกับงานจริง: Redis ก็มี eviction policy allkeys-lru / volatile-lru
// ใน Node ใช้ lib `lru-cache` ได้ (มี TTL, maxSize)
