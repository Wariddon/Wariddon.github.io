# =============================================================
# 02 — Stack (LIFO) — ใช้ list ได้เลย: append / pop ท้าย = O(1)
# ใช้กับ: undo, call stack, ตรวจวงเล็บ, DFS, คำนวณนิพจน์
# =============================================================
from _check import check

class Stack:
    def __init__(self):
        self._items = []
    def push(self, x):
        self._items.append(x)
        return self
    def pop(self):
        if not self._items:
            raise IndexError("pop from empty stack")
        return self._items.pop()
    def peek(self):
        return self._items[-1] if self._items else None
    def __len__(self):
        return len(self._items)
    def __bool__(self):
        return bool(self._items)

s = Stack().push(1).push(2).push(3)
check("peek", s.peek(), 3)
check("pop", s.pop(), 3)
check("len", len(s), 2)

# ---------- โจทย์ 1: Valid Parentheses 🎯🎯 ----------
def is_valid(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack

check('"({[]})"', is_valid("({[]})"), True)
check('"([)]"', is_valid("([)]"), False)
check('"(("', is_valid("(("), False)
check('")"', is_valid(")"), False)

# ---------- โจทย์ 2: Min Stack — get_min() O(1) ----------
class MinStack:
    def __init__(self):
        self._st, self._mins = [], []
    def push(self, x):
        self._st.append(x)
        self._mins.append(min(x, self._mins[-1]) if self._mins else x)
    def pop(self):
        self._mins.pop()
        return self._st.pop()
    def get_min(self):
        return self._mins[-1]

ms = MinStack()
for x in [5, 3, 7, 2]:
    ms.push(x)
check("min หลัง push 5,3,7,2", ms.get_min(), 2)
ms.pop()
check("min หลัง pop", ms.get_min(), 3)

# ---------- โจทย์ 3: Evaluate Reverse Polish Notation ----------
def eval_rpn(tokens):
    ops = {
        "+": lambda a, b: a + b,
        "-": lambda a, b: a - b,
        "*": lambda a, b: a * b,
        "/": lambda a, b: int(a / b),      # ตัดเศษเข้าหา 0 (ไม่ใช้ // ที่ปัดลง)
    }
    st = []
    for t in tokens:
        if t in ops:
            b, a = st.pop(), st.pop()
            st.append(ops[t](a, b))
        else:
            st.append(int(t))
    return st.pop()

check("(2+1)*3", eval_rpn(["2", "1", "+", "3", "*"]), 9)
check("หารติดลบ", eval_rpn(["7", "-2", "/"]), -3)

# ---------- โจทย์ 4: Next Greater Element (monotonic stack) 🎯 ----------
def next_greater(nums):
    res = [-1] * len(nums)
    st = []                     # index ที่ยังหาตัวที่ใหญ่กว่าไม่เจอ
    for i, x in enumerate(nums):
        while st and nums[st[-1]] < x:
            res[st.pop()] = x
        st.append(i)
    return res

check("next_greater", next_greater([2, 1, 2, 4, 3]), [4, 2, 4, -1, -1])

# ---------- โจทย์ 5: Daily temperatures (กี่วันถึงจะอุ่นขึ้น) ----------
def daily_temperatures(temps):
    res = [0] * len(temps)
    st = []
    for i, t in enumerate(temps):
        while st and temps[st[-1]] < t:
            j = st.pop()
            res[j] = i - j
        st.append(i)
    return res

check("daily_temperatures", daily_temperatures([73, 74, 75, 71, 69, 72, 76, 73]), [1, 1, 4, 2, 1, 1, 0, 0])

# ---------- โจทย์ 6: Undo / Redo ----------
class Editor:
    def __init__(self):
        self.text = ""
        self._undo, self._redo = [], []
    def type(self, s):
        self._undo.append(self.text)
        self._redo.clear()               # พิมพ์ใหม่แล้ว redo เดิมใช้ไม่ได้
        self.text += s
    def undo(self):
        if self._undo:
            self._redo.append(self.text)
            self.text = self._undo.pop()
    def redo(self):
        if self._redo:
            self._undo.append(self.text)
            self.text = self._redo.pop()

ed = Editor()
ed.type("Hello"); ed.type(" World")
ed.undo()
check("undo", ed.text, "Hello")
ed.redo()
check("redo", ed.text, "Hello World")

# ---------- Recursion ลึกเกินไป = call stack เต็ม ----------
def forever(n):
    return forever(n + 1)

try:
    forever(0)
except RecursionError:
    check("RecursionError (ค่าเริ่มต้นลึกราว 1000 ชั้น)", "RecursionError", "RecursionError")
