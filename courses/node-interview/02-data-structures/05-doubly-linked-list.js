// =============================================================
// 05 — Doubly Linked List: node มีทั้ง prev และ next
// null ← [A] ⇄ [B] ⇄ [C] → null
// ข้อดี: ลบ node ได้ O(1) ถ้ามี reference, เดินถอยหลังได้
// ใช้: LRU Cache, browser history, playlist, undo history
// =============================================================
const { check } = require('./_assert');

class DNode {
  constructor(value) { this.value = value; this.prev = null; this.next = null; }
}

class DoublyLinkedList {
  constructor() { this.head = null; this.tail = null; this.length = 0; }

  push(value) {                    // เพิ่มท้าย O(1)
    const node = new DNode(value);
    if (!this.tail) this.head = this.tail = node;
    else { node.prev = this.tail; this.tail.next = node; this.tail = node; }
    this.length++;
    return node;
  }

  unshift(value) {                 // เพิ่มหัว O(1)
    const node = new DNode(value);
    if (!this.head) this.head = this.tail = node;
    else { node.next = this.head; this.head.prev = node; this.head = node; }
    this.length++;
    return node;
  }

  removeNode(node) {               // ลบ node ใด ๆ O(1) 🎯 จุดเด่นของ DLL
    if (node.prev) node.prev.next = node.next; else this.head = node.next;
    if (node.next) node.next.prev = node.prev; else this.tail = node.prev;
    node.prev = node.next = null;
    this.length--;
    return node.value;
  }

  pop() { return this.tail ? this.removeNode(this.tail) : undefined; }
  shift() { return this.head ? this.removeNode(this.head) : undefined; }

  get(index) {                     // เดินจากฝั่งที่ใกล้กว่า → เร็วกว่า singly ครึ่งหนึ่ง
    if (index < 0 || index >= this.length) return undefined;
    let cur;
    if (index < this.length / 2) { cur = this.head; for (let i = 0; i < index; i++) cur = cur.next; }
    else { cur = this.tail; for (let i = this.length - 1; i > index; i--) cur = cur.prev; }
    return cur;
  }

  toArray() { const a = []; for (let c = this.head; c; c = c.next) a.push(c.value); return a; }
  toArrayReverse() { const a = []; for (let c = this.tail; c; c = c.prev) a.push(c.value); return a; }
}

console.log('DoublyLinkedList');
const dll = new DoublyLinkedList();
dll.push('B'); dll.push('C'); dll.unshift('A');
const nodeD = dll.push('D');
check('forward', dll.toArray(), ['A', 'B', 'C', 'D']);
check('backward', dll.toArrayReverse(), ['D', 'C', 'B', 'A']);
check('get(2)', dll.get(2).value, 'C');
dll.removeNode(dll.get(1));
check('removeNode(B)', dll.toArray(), ['A', 'C', 'D']);
check('removeNode(tail D)', [dll.removeNode(nodeD), dll.tail.value], ['D', 'C']);
check('pop/shift', [dll.pop(), dll.shift(), dll.length], ['C', 'A', 0]);

// ---------- ใช้งานจริง: Browser History ----------
class BrowserHistory {
  constructor(home) { this.cur = { url: home, prev: null, next: null }; }
  visit(url) { const node = { url, prev: this.cur, next: null }; this.cur.next = node; this.cur = node; }
  back(steps) { while (steps-- && this.cur.prev) this.cur = this.cur.prev; return this.cur.url; }
  forward(steps) { while (steps-- && this.cur.next) this.cur = this.cur.next; return this.cur.url; }
}
console.log('\nBrowserHistory');
const bh = new BrowserHistory('scb.co.th');
bh.visit('google.com'); bh.visit('github.com'); bh.visit('nodejs.org');
check('back(2)', bh.back(2), 'google.com');
check('forward(1)', bh.forward(1), 'github.com');
bh.visit('nuxt.com'); // visit ใหม่ ตัด forward history ทิ้ง
check('forward หลัง visit ใหม่', bh.forward(5), 'nuxt.com');

module.exports = { DoublyLinkedList, DNode };
