# =============================================================
# 09 — Trie (ค้นด้วยคำนำหน้า) และ LRU Cache 🎯🎯
# =============================================================
from collections import OrderedDict
from functools import lru_cache
from _check import check

# ---------- 1) Trie: autocomplete, ตรวจคำ ----------
class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True                       # เครื่องหมายจบคำ

    def _walk(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def search(self, word):
        node = self._walk(word)
        return bool(node and node.get("$"))

    def starts_with(self, prefix, limit=10):
        node = self._walk(prefix)
        out = []
        def collect(n, path):
            if len(out) >= limit:
                return
            if n.get("$"):
                out.append(prefix + path)
            for ch in sorted(k for k in n if k != "$"):
                collect(n[ch], path + ch)
        if node:
            collect(node, "")
        return out

t = Trie()
for w in ["กาแฟ", "กาแฟเย็น", "กาน้ำ", "ชา", "cat", "car", "cart"]:
    t.insert(w)
check("search", (t.search("car"), t.search("ca")), (True, False))
check("autocomplete", t.starts_with("car"), ["car", "cart"])
check("ภาษาไทยได้", t.starts_with("กาแ"), ["กาแฟ", "กาแฟเย็น"])

# ---------- 2) LRU Cache ด้วย OrderedDict (คำตอบสั้นที่สัมภาษณ์ยอมรับ) ----------
class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)             # ใช้ล่าสุดไปไว้ท้าย O(1)
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)      # ทิ้งตัวที่ไม่ได้ใช้นานสุด (หัว)

c = LRUCache(2)
c.put(1, "a"); c.put(2, "b")
c.get(1)                     # 1 เพิ่งถูกใช้
c.put(3, "c")                # ต้องทิ้ง 2
check("LRU ทิ้งตัวที่ไม่ได้ใช้นานสุด", (c.get(2), c.get(1), c.get(3)), (-1, "a", "c"))

# ---------- 3) LRU Cache เขียนเองด้วย dict + doubly linked list (ถ้าผู้สัมภาษณ์ห้ามใช้ OrderedDict) ----------
class _Node:
    __slots__ = ("key", "val", "prev", "next")
    def __init__(self, key=0, val=0):
        self.key, self.val, self.prev, self.next = key, val, None, None

class LRUCacheManual:
    def __init__(self, capacity):
        self.capacity = capacity
        self.map = {}
        self.head, self.tail = _Node(), _Node()      # head.next = ใหม่สุด, tail.prev = เก่าสุด
        self.head.next, self.tail.prev = self.tail, self.head

    def _unlink(self, n):
        n.prev.next, n.next.prev = n.next, n.prev

    def _push_front(self, n):
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n

    def get(self, key):
        n = self.map.get(key)
        if not n:
            return -1
        self._unlink(n)
        self._push_front(n)
        return n.val

    def put(self, key, val):
        if key in self.map:
            self._unlink(self.map[key])
        n = self.map[key] = _Node(key, val)
        self._push_front(n)
        if len(self.map) > self.capacity:
            old = self.tail.prev
            self._unlink(old)
            del self.map[old.key]

m = LRUCacheManual(2)
m.put(1, 1); m.put(2, 2); m.get(1); m.put(3, 3)
check("LRU เขียนเอง", (m.get(2), m.get(1), m.get(3)), (-1, 1, 3))

# ---------- 4) ในงานจริง: functools.lru_cache ----------
calls = []

@lru_cache(maxsize=2)
def price_of(sku):
    calls.append(sku)              # สมมติว่าเรียก DB
    return len(sku) * 10

for sku in ["A1", "B22", "A1", "C333", "B22"]:
    price_of(sku)
check("เรียก DB จริงกี่ครั้ง", calls, ["A1", "B22", "C333", "B22"])
info = price_of.cache_info()
check("cache_info", (info.hits, info.misses), (1, 4))
