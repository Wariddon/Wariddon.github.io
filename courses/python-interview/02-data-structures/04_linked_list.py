# =============================================================
# 04 — Linked List เดี่ยวและคู่ + โจทย์ยอดฮิต
# =============================================================
from __future__ import annotations
from dataclasses import dataclass
from _check import check

@dataclass
class Node:
    val: int
    next: Node | None = None

def from_list(values):
    dummy = tail = Node(0)              # dummy head ทำให้ไม่ต้องเช็คกรณีว่าง
    for v in values:
        tail.next = Node(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

# ---------- 1) Singly linked list ----------
class LinkedList:
    def __init__(self):
        self.head = None
        self.size = 0

    def push_front(self, val):          # O(1)
        self.head = Node(val, self.head)
        self.size += 1

    def append(self, val):              # O(n) ถ้าไม่เก็บ tail
        node = Node(val)
        if not self.head:
            self.head = node
        else:
            cur = self.head
            while cur.next:
                cur = cur.next
            cur.next = node
        self.size += 1

    def remove(self, val):
        dummy = Node(0, self.head)
        prev = dummy
        while prev.next:
            if prev.next.val == val:
                prev.next = prev.next.next
                self.size -= 1
                break
            prev = prev.next
        self.head = dummy.next

ll = LinkedList()
for v in [2, 3]:
    ll.append(v)
ll.push_front(1)
ll.remove(2)
check("singly", (to_list(ll.head), ll.size), ([1, 3], 2))

# ---------- 2) โจทย์: Reverse linked list 🎯🎯 ----------
def reverse(head):
    prev = None
    while head:
        head.next, prev, head = prev, head, head.next
    return prev

check("reverse", to_list(reverse(from_list([1, 2, 3, 4]))), [4, 3, 2, 1])

# ---------- 3) โจทย์: หาจุดกึ่งกลาง (fast/slow pointer) ----------
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.val

check("middle", (middle(from_list([1, 2, 3, 4, 5])), middle(from_list([1, 2, 3, 4]))), (3, 3))

# ---------- 4) โจทย์: มีวงวนไหม (Floyd) 🎯 ----------
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False

loop = from_list([1, 2, 3])
loop.next.next.next = loop.next          # 3 → 2
check("has_cycle", (has_cycle(loop), has_cycle(from_list([1, 2]))), (True, False))

# ---------- 5) โจทย์: Merge two sorted lists ----------
def merge(a, b):
    dummy = tail = Node(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next

check("merge", to_list(merge(from_list([1, 3, 5]), from_list([2, 4]))), [1, 2, 3, 4, 5])

# ---------- 6) โจทย์: ลบตัวที่ n จากท้าย (one pass) ----------
def remove_nth_from_end(head, n):
    dummy = Node(0, head)
    fast = slow = dummy
    for _ in range(n + 1):
        fast = fast.next
    while fast:
        fast, slow = fast.next, slow.next
    slow.next = slow.next.next
    return dummy.next

check("remove_nth_from_end", to_list(remove_nth_from_end(from_list([1, 2, 3, 4, 5]), 2)), [1, 2, 3, 5])

# ---------- 7) Doubly linked list: ลบ node ที่รู้ตำแหน่งได้ O(1) (หัวใจของ LRU cache) ----------
class DNode:
    __slots__ = ("key", "val", "prev", "next")
    def __init__(self, key=None, val=None):
        self.key, self.val, self.prev, self.next = key, val, None, None

class DoublyLinkedList:
    def __init__(self):
        self.head, self.tail = DNode(), DNode()      # sentinel หัวท้าย
        self.head.next, self.tail.prev = self.tail, self.head

    def push_front(self, node):
        node.prev, node.next = self.head, self.head.next
        self.head.next.prev = node
        self.head.next = node

    def unlink(self, node):                          # O(1)
        node.prev.next, node.next.prev = node.next, node.prev

    def pop_back(self):
        node = self.tail.prev
        if node is self.head:
            return None
        self.unlink(node)
        return node

    def keys(self):
        out, cur = [], self.head.next
        while cur is not self.tail:
            out.append(cur.key)
            cur = cur.next
        return out

dl = DoublyLinkedList()
a, b, c = DNode("a"), DNode("b"), DNode("c")
for n in (a, b, c):
    dl.push_front(n)                                 # c b a
dl.unlink(b)
check("doubly unlink", dl.keys(), ["c", "a"])
check("pop_back", dl.pop_back().key, "a")
