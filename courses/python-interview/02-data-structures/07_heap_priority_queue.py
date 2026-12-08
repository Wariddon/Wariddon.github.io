# =============================================================
# 07 — Heap / Priority Queue: heapq (min-heap) + เขียนเอง
# =============================================================
import heapq
from _check import check

# ---------- 1) heapq ใช้ list ธรรมดา ----------
h = []
for x in [5, 1, 8, 3]:
    heapq.heappush(h, x)          # O(log n)
check("ตัวเล็กสุดอยู่ h[0]", h[0], 1)
check("heappop ได้เรียงจากน้อย", [heapq.heappop(h) for _ in range(4)], [1, 3, 5, 8])

nums = [9, 4, 7, 1]
heapq.heapify(nums)               # O(n) แปลง list ที่มีอยู่
check("heapify", nums[0], 1)

# max-heap: ใส่ค่าติดลบ (heapq มีแค่ min-heap)
mx = []
for x in [5, 1, 8]:
    heapq.heappush(mx, -x)
check("max-heap ด้วยค่าติดลบ", -heapq.heappop(mx), 8)

# priority queue ของงาน: (priority, ลำดับที่ใส่, งาน) — ลำดับกันเทียบ object ที่เทียบไม่ได้
tasks, counter = [], 0
for prio, name in [(2, "email"), (1, "payment"), (2, "report")]:
    heapq.heappush(tasks, (prio, counter, name))
    counter += 1
check("งานด่วนก่อน, priority เท่ากันมาก่อนได้ก่อน", [heapq.heappop(tasks)[2] for _ in range(3)],
      ["payment", "email", "report"])

# ---------- 2) เขียน min-heap เอง ----------
class MinHeap:
    def __init__(self):
        self.a = []

    def push(self, x):
        self.a.append(x)
        i = len(self.a) - 1
        while i > 0:                                # sift up
            parent = (i - 1) // 2
            if self.a[parent] <= self.a[i]:
                break
            self.a[parent], self.a[i] = self.a[i], self.a[parent]
            i = parent

    def pop(self):
        a = self.a
        a[0], a[-1] = a[-1], a[0]
        smallest = a.pop()
        i = 0
        while True:                                 # sift down
            l, r, m = 2 * i + 1, 2 * i + 2, i
            if l < len(a) and a[l] < a[m]:
                m = l
            if r < len(a) and a[r] < a[m]:
                m = r
            if m == i:
                return smallest
            a[i], a[m] = a[m], a[i]
            i = m

mh = MinHeap()
for x in [7, 2, 9, 4, 1]:
    mh.push(x)
check("MinHeap เขียนเอง", [mh.pop() for _ in range(5)], [1, 2, 4, 7, 9])

# ---------- 3) โจทย์: Top K frequent 🎯 ----------
def top_k_frequent(nums, k):
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
    return [x for x, _ in heapq.nlargest(k, counts.items(), key=lambda kv: kv[1])]

check("top_k_frequent", top_k_frequent([1, 1, 1, 2, 2, 3], 2), [1, 2])

# ---------- 4) โจทย์: Kth largest ด้วย heap ขนาด k → O(n log k) ----------
def kth_largest(nums, k):
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return h[0]

check("kth_largest", kth_largest([3, 2, 1, 5, 6, 4], 2), 5)

# ---------- 5) โจทย์: Merge k sorted lists ----------
def merge_k(lists):
    return list(heapq.merge(*lists))       # ใช้ heap ภายใน O(N log k)

check("merge_k", merge_k([[1, 4, 5], [1, 3, 4], [2, 6]]), [1, 1, 2, 3, 4, 4, 5, 6])

# ---------- 6) โจทย์: Median จาก stream (สอง heap) 🎯 ----------
class MedianFinder:
    def __init__(self):
        self.low = []     # max-heap (เก็บค่าติดลบ) ครึ่งล่าง
        self.high = []    # min-heap ครึ่งบน

    def add(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2

mf = MedianFinder()
meds = []
for x in [5, 15, 1, 3]:
    mf.add(x)
    meds.append(mf.median())
check("median stream", meds, [5, 10.0, 5, 4.0])
