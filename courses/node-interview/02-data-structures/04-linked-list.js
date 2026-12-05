// =============================================================
// 04 — Singly Linked List 🎯🎯
// แต่ละ node เก็บ value + pointer ไป node ถัดไป  [head] → [ ] → [ ] → null
// ข้อดี: insert/delete ที่หัว O(1), ไม่ต้อง resize
// ข้อเสีย: เข้าถึง index i = O(n), ใช้ memory เพิ่มเก็บ pointer
// =============================================================
const { check } = require('./_assert');

class Node {
  constructor(value, next = null) {
    this.value = value;
    this.next = next;
  }
}

class LinkedList {
  constructor(iterable = []) {
    this.head = null;
    this.tail = null;
    this.length = 0;
    for (const v of iterable) this.append(v);
  }

  prepend(value) {                         // O(1)
    this.head = new Node(value, this.head);
    if (!this.tail) this.tail = this.head;
    this.length++;
    return this;
  }

  append(value) {                          // O(1) เพราะเก็บ tail ไว้
    const node = new Node(value);
    if (!this.head) this.head = this.tail = node;
    else { this.tail.next = node; this.tail = node; }
    this.length++;
    return this;
  }

  get(index) {                             // O(n)
    if (index < 0 || index >= this.length) return undefined;
    let cur = this.head;
    for (let i = 0; i < index; i++) cur = cur.next;
    return cur;
  }

  insertAt(index, value) {                 // O(n)
    if (index <= 0) return this.prepend(value);
    if (index >= this.length) return this.append(value);
    const prev = this.get(index - 1);
    prev.next = new Node(value, prev.next);
    this.length++;
    return this;
  }

  removeAt(index) {                        // O(n)
    if (index < 0 || index >= this.length) return undefined;
    let removed;
    if (index === 0) {
      removed = this.head;
      this.head = this.head.next;
      if (!this.head) this.tail = null;
    } else {
      const prev = this.get(index - 1);
      removed = prev.next;
      prev.next = removed.next;
      if (removed === this.tail) this.tail = prev;
    }
    this.length--;
    return removed.value;
  }

  remove(value) {                          // ลบตัวแรกที่เจอ
    const i = this.indexOf(value);
    return i === -1 ? false : (this.removeAt(i), true);
  }

  indexOf(value) {                         // O(n)
    let i = 0;
    for (let cur = this.head; cur; cur = cur.next, i++) if (cur.value === value) return i;
    return -1;
  }

  // 🎯 Reverse Linked List (ถามบ่อยที่สุดของหมวดนี้) — iterative O(n) / O(1) space
  reverse() {
    let prev = null;
    let cur = this.head;
    this.tail = this.head;
    while (cur) {
      const next = cur.next; // 1. จำตัวถัดไป
      cur.next = prev;       // 2. กลับลูกศร
      prev = cur;            // 3. ขยับ prev
      cur = next;            // 4. ขยับ cur
    }
    this.head = prev;
    return this;
  }

  // ทำให้ใช้ for...of / spread ได้
  *[Symbol.iterator]() {
    for (let cur = this.head; cur; cur = cur.next) yield cur.value;
  }

  toArray() { return [...this]; }
  toString() { return [...this].join(' → ') + ' → null'; }
}

console.log('LinkedList basic');
const list = new LinkedList([1, 2, 3]);
list.prepend(0).append(4);
check('prepend/append', list.toArray(), [0, 1, 2, 3, 4]);
list.insertAt(2, 99);
check('insertAt(2, 99)', list.toArray(), [0, 1, 99, 2, 3, 4]);
check('removeAt(2)', list.removeAt(2), 99);
check('remove(4) แล้ว tail ถูกอัปเดต', [list.remove(4), list.tail.value], [true, 3]);
check('indexOf(2)', list.indexOf(2), 2);
list.reverse();
check('reverse', list.toArray(), [3, 2, 1, 0]);
console.log('  ', list.toString());

// =============================================================
// โจทย์สัมภาษณ์ (ทำงานกับ node ตรง ๆ)
// =============================================================
const build = (arr) => new LinkedList(arr).head;
const toArr = (head) => { const out = []; for (let c = head; c; c = c.next) out.push(c.value); return out; };

// ---------- Reverse แบบ recursive ----------
function reverseRecursive(head) {
  if (!head || !head.next) return head;
  const newHead = reverseRecursive(head.next);
  head.next.next = head;
  head.next = null;
  return newHead;
}
console.log('\nInterview problems');
check('reverseRecursive', toArr(reverseRecursive(build([1, 2, 3, 4]))), [4, 3, 2, 1]);

// ---------- หา node ตรงกลาง (fast/slow pointer) 🎯 ----------
function middle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
  return slow.value;
}
check('middle [1..5]', middle(build([1, 2, 3, 4, 5])), 3);

// ---------- ตรวจ cycle (Floyd's tortoise & hare) 🎯 ----------
function hasCycle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
const cyc = build([1, 2, 3, 4]);
cyc.next.next.next.next = cyc.next; // 4 → 2 วนลูป
check('hasCycle', [hasCycle(cyc), hasCycle(build([1, 2, 3]))], [true, false]);

// ---------- Merge two sorted lists 🎯 ----------
function mergeSorted(a, b) {
  const dummy = new Node(0); // dummy node ช่วยให้ไม่ต้องเช็คกรณี head ว่าง
  let tail = dummy;
  while (a && b) {
    if (a.value <= b.value) { tail.next = a; a = a.next; }
    else { tail.next = b; b = b.next; }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}
check('mergeSorted', toArr(mergeSorted(build([1, 3, 5]), build([2, 4, 6, 7]))), [1, 2, 3, 4, 5, 6, 7]);

// ---------- ลบ node ที่ n จากท้าย (one pass) ----------
function removeNthFromEnd(head, n) {
  const dummy = new Node(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i <= n; i++) fast = fast.next;  // ให้ fast นำไป n+1
  while (fast) { fast = fast.next; slow = slow.next; }
  slow.next = slow.next.next;
  return dummy.next;
}
check('removeNthFromEnd n=2', toArr(removeNthFromEnd(build([1, 2, 3, 4, 5]), 2)), [1, 2, 3, 5]);

// ---------- Palindrome linked list ----------
function isPalindrome(head) {
  const vals = toArr(head);
  for (let l = 0, r = vals.length - 1; l < r; l++, r--) if (vals[l] !== vals[r]) return false;
  return true;
}
check('isPalindrome', [isPalindrome(build([1, 2, 2, 1])), isPalindrome(build([1, 2]))], [true, false]);

// ---------- Add two numbers (เลขเก็บกลับด้าน) 342 + 465 = 807 ----------
function addTwoNumbers(a, b) {
  const dummy = new Node(0);
  let tail = dummy, carry = 0;
  while (a || b || carry) {
    const sum = (a?.value ?? 0) + (b?.value ?? 0) + carry;
    carry = Math.floor(sum / 10);
    tail = tail.next = new Node(sum % 10);
    a = a?.next; b = b?.next;
  }
  return dummy.next;
}
check('addTwoNumbers 342+465', toArr(addTwoNumbers(build([2, 4, 3]), build([5, 6, 4]))), [7, 0, 8]);
