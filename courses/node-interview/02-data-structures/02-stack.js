// =============================================================
// 02 — Stack (LIFO: Last In, First Out) — เหมือนจานซ้อน
// ใช้: undo/redo, call stack, ตรวจวงเล็บ, DFS, browser back, evaluate expression
// =============================================================
const { check } = require('./_assert');

// ---------- แบบที่ 1: ใช้ Array (ง่ายและเร็วพอในชีวิตจริง) ----------
class Stack {
  #items = [];
  push(x) { this.#items.push(x); return this; }   // O(1)
  pop() { return this.#items.pop(); }              // O(1)
  peek() { return this.#items.at(-1); }            // O(1) ดูตัวบนสุดโดยไม่ดึงออก
  isEmpty() { return this.#items.length === 0; }
  get size() { return this.#items.length; }
  toArray() { return [...this.#items]; }
}

// ---------- แบบที่ 2: ใช้ Linked List (ไม่ต้อง resize) ----------
class LinkedStack {
  #top = null;
  #size = 0;
  push(value) { this.#top = { value, next: this.#top }; this.#size++; return this; }
  pop() {
    if (!this.#top) return undefined;
    const { value } = this.#top;
    this.#top = this.#top.next;
    this.#size--;
    return value;
  }
  peek() { return this.#top?.value; }
  get size() { return this.#size; }
}

console.log('Stack basic');
const s = new Stack().push(1).push(2).push(3);
check('peek', s.peek(), 3);
check('pop', s.pop(), 3);
check('size', s.size, 2);
const ls = new LinkedStack().push('a').push('b');
check('LinkedStack pop order', [ls.pop(), ls.pop(), ls.pop()], ['b', 'a', undefined]);

// ---------- โจทย์ 1: Valid Parentheses 🎯🎯 (ถามบ่อยที่สุด) ----------
function isValid(str) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const st = [];
  for (const ch of str) {
    if ('([{'.includes(ch)) st.push(ch);
    else if (ch in pairs) {
      if (st.pop() !== pairs[ch]) return false;
    }
  }
  return st.length === 0;
}
console.log('\nValid Parentheses');
check('"({[]})"', isValid('({[]})'), true);
check('"([)]"', isValid('([)]'), false);
check('"(("', isValid('(('), false);

// ---------- โจทย์ 2: Min Stack — getMin() ได้ O(1) ----------
class MinStack {
  #st = [];
  #mins = [];
  push(x) { this.#st.push(x); this.#mins.push(Math.min(x, this.#mins.at(-1) ?? Infinity)); }
  pop() { this.#mins.pop(); return this.#st.pop(); }
  getMin() { return this.#mins.at(-1); }
}
console.log('\nMinStack');
const ms = new MinStack();
[5, 3, 7, 2].forEach((x) => ms.push(x));
check('min after push 5,3,7,2', ms.getMin(), 2);
ms.pop();
check('min after pop', ms.getMin(), 3);

// ---------- โจทย์ 3: Evaluate Reverse Polish Notation ----------
// ["2","1","+","3","*"] = (2+1)*3 = 9
function evalRPN(tokens) {
  const st = [];
  const ops = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b) };
  for (const t of tokens) {
    if (t in ops) { const b = st.pop(); const a = st.pop(); st.push(ops[t](a, b)); }
    else st.push(Number(t));
  }
  return st.pop();
}
console.log('\nRPN');
check('2 1 + 3 *', evalRPN(['2', '1', '+', '3', '*']), 9);

// ---------- โจทย์ 4: Next Greater Element (Monotonic Stack) 🎯 ----------
// [2,1,2,4,3] → [4,2,4,-1,-1]
function nextGreater(nums) {
  const res = new Array(nums.length).fill(-1);
  const st = []; // เก็บ index ที่ยังหาตัวที่ใหญ่กว่าไม่เจอ
  nums.forEach((x, i) => {
    while (st.length && nums[st.at(-1)] < x) res[st.pop()] = x;
    st.push(i);
  });
  return res;
}
console.log('\nMonotonic stack');
check('nextGreater', nextGreater([2, 1, 2, 4, 3]), [4, 2, 4, -1, -1]);

// ---------- โจทย์ 5: Undo / Redo ----------
class Editor {
  text = '';
  #undo = new Stack();
  #redo = new Stack();
  type(s) { this.#undo.push(this.text); this.#redo = new Stack(); this.text += s; }
  undo() { if (!this.#undo.isEmpty()) { this.#redo.push(this.text); this.text = this.#undo.pop(); } }
  redo() { if (this.#redo.size) { this.#undo.push(this.text); this.text = this.#redo.pop(); } }
}
console.log('\nUndo/Redo');
const ed = new Editor();
ed.type('Hello'); ed.type(' World');
ed.undo();
check('after undo', ed.text, 'Hello');
ed.redo();
check('after redo', ed.text, 'Hello World');

// ---------- Stack Overflow คืออะไร ----------
// recursion ลึกเกินไป call stack เต็ม → RangeError: Maximum call stack size exceeded
try { (function inf() { inf(); })(); } catch (e) { console.log('\ncall stack overflow →', e.constructor.name); }
