# =============================================================
# 05 — Hash map / set: เข้าใจข้างใน + โจทย์ที่ใช้ dict/set แก้ได้ O(n)
# =============================================================
from collections import Counter, defaultdict
from _check import check

# ---------- 1) เขียน hash map เอง (separate chaining) ----------
class HashMap:
    def __init__(self, capacity=8):
        self._buckets = [[] for _ in range(capacity)]
        self._size = 0

    def _bucket(self, key):
        return self._buckets[hash(key) % len(self._buckets)]

    def put(self, key, value):
        bucket = self._bucket(key)
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self._size += 1
        if self._size > len(self._buckets) * 0.75:     # load factor เกิน → ขยาย
            self._rehash()

    def get(self, key, default=None):
        for k, v in self._bucket(key):
            if k == key:
                return v
        return default

    def _rehash(self):
        old = [pair for b in self._buckets for pair in b]
        self._buckets = [[] for _ in range(len(self._buckets) * 2)]
        self._size = 0
        for k, v in old:
            self.put(k, v)

m = HashMap()
for i in range(20):
    m.put(f"k{i}", i)
m.put("k3", 300)
check("get หลังขยาย", (m.get("k3"), m.get("k19"), m.get("x", -1)), (300, 19, -1))
check("ขยายจาก 8 เป็น 32", len(m._buckets), 32)

# 🎯 key ต้อง hashable (immutable): str, int, tuple ได้ / list, dict ไม่ได้
try:
    {[1, 2]: "x"}
except TypeError:
    check("list เป็น key ไม่ได้", "TypeError", "TypeError")

# ---------- 2) Two Sum 🎯🎯 ----------
def two_sum(nums, target):
    seen = {}                       # ค่า → index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return None

check("two_sum", two_sum([2, 7, 11, 15], 9), [0, 1])
check("two_sum ไม่ใช้ตัวเดิมซ้ำ", two_sum([3, 3], 6), [0, 1])

# ---------- 3) Group anagrams ----------
def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups["".join(sorted(w))].append(w)
    return list(groups.values())

check("group_anagrams", group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"]),
      [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]])

# ---------- 4) ตัวอักษรตัวแรกที่ไม่ซ้ำ ----------
def first_unique(s):
    counts = Counter(s)
    return next((i for i, ch in enumerate(s) if counts[ch] == 1), -1)

check("first_unique", (first_unique("leetcode"), first_unique("aabb")), (0, -1))

# ---------- 5) Longest consecutive sequence O(n) ด้วย set ----------
def longest_consecutive(nums):
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 not in values:            # เริ่มนับเฉพาะหัวของลำดับ
            length = 1
            while x + length in values:
                length += 1
            best = max(best, length)
    return best

check("longest_consecutive", longest_consecutive([100, 4, 200, 1, 3, 2]), 4)

# ---------- 6) Subarray sum equals k (prefix sum + dict) 🎯 ----------
def subarray_sum(nums, k):
    count, prefix = 0, 0
    seen = Counter({0: 1})
    for x in nums:
        prefix += x
        count += seen[prefix - k]
        seen[prefix] += 1
    return count

check("subarray_sum", subarray_sum([1, 1, 1], 2), 2)
check("subarray_sum มีติดลบ", subarray_sum([1, -1, 0], 0), 3)

# ---------- 7) set: หาตัวซ้ำ, intersection ----------
check("มีตัวซ้ำไหม", len(set([1, 2, 3, 1])) != 4, True)
check("ของที่อยู่ทั้งสองรายการ", sorted(set([1, 2, 2, 3]) & set([2, 3, 4])), [2, 3])

# ---------- 8) __hash__ / __eq__ ของ object ตัวเอง ----------
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __eq__(self, other):
        return isinstance(other, Point) and (self.x, self.y) == (other.x, other.y)
    def __hash__(self):                     # object ที่เท่ากันต้องมี hash เท่ากัน
        return hash((self.x, self.y))

check("set ของ Point", len({Point(1, 2), Point(1, 2), Point(2, 1)}), 2)
