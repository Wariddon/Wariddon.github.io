# =============================================================
# 01 — Big-O, sorting, binary search (+ bisect)
# =============================================================
import bisect
import random
import timeit
from _check import check

# ---------- 1) Big-O ด้วยตัวเลขจริง ----------
data_list = list(range(100_000))
data_set = set(data_list)
t_list = timeit.timeit(lambda: 99_999 in data_list, number=200)   # O(n)
t_set = timeit.timeit(lambda: 99_999 in data_set, number=200)     # O(1)
check("set ค้นเร็วกว่า list มาก", t_set * 50 < t_list, True)

# ลำดับที่ควรจำ: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!)
# n = 1,000,000 → n log n ≈ 20 ล้านครั้ง (ไม่กี่วินาทีใน Python) แต่ n² = 10¹² (ไม่จบ)

# ---------- 2) sort ที่ควรเขียนเองได้ ----------
def bubble_sort(a):                  # O(n²) — รู้ไว้เพื่ออธิบาย ไม่ใช้จริง
    a = a[:]
    for i in range(len(a)):
        swapped = False
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return a

def insertion_sort(a):               # O(n²) แต่เร็วมากกับข้อมูลที่เกือบเรียงแล้ว
    a = a[:]
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a

def merge_sort(a):                   # O(n log n) เสมอ, stable, ใช้หน่วยความจำ O(n)
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:      # <= ทำให้ stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

def quick_sort(a):                   # เฉลี่ย O(n log n), แย่สุด O(n²)
    if len(a) <= 1:
        return a
    pivot = random.choice(a)         # สุ่ม pivot กันกรณีข้อมูลเรียงอยู่แล้ว
    return (quick_sort([x for x in a if x < pivot])
            + [x for x in a if x == pivot]
            + quick_sort([x for x in a if x > pivot]))

sample = [5, 2, 9, 1, 5, 6, 0]
expected = sorted(sample)
for fn in (bubble_sort, insertion_sort, merge_sort, quick_sort):
    check(fn.__name__, fn(sample), expected)

# Python ใช้ Timsort: O(n log n), stable, เร็วมากกับข้อมูลที่เรียงบางส่วน 🎯
rows = [("bo", 2), ("ann", 1), ("cat", 2)]
check("stable: เรียงตามคะแนน คนที่เท่ากันคงลำดับเดิม", sorted(rows, key=lambda r: r[1]),
      [("ann", 1), ("bo", 2), ("cat", 2)])

# ---------- 3) Binary search 🎯🎯 ----------
def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

def lower_bound(a, target):          # index แรกที่ a[i] >= target
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo

arr = [1, 3, 3, 3, 7, 9]
check("binary_search", (binary_search(arr, 7), binary_search(arr, 4)), (4, -1))
check("lower_bound = bisect_left", (lower_bound(arr, 3), bisect.bisect_left(arr, 3)), (1, 1))
check("นับจำนวน 3", bisect.bisect_right(arr, 3) - bisect.bisect_left(arr, 3), 3)

scores = [50, 60, 70, 80]
grades = "FDCBA"
check("bisect ตัดเกรด", [grades[bisect.bisect(scores, s)] for s in [45, 60, 79, 95]], ["F", "C", "B", "A"])

# ---------- 4) Binary search บนคำตอบ: หาค่าน้อยสุดที่ทำได้ ----------
def min_capacity(weights, days):
    # ความจุรถต่อวันน้อยสุดที่ส่งของ (ตามลำดับ) ได้ภายใน days วัน
    def can(cap):
        need, load = 1, 0
        for w in weights:
            if load + w > cap:
                need, load = need + 1, 0
            load += w
        return need <= days
    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if can(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

check("min_capacity", min_capacity([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5), 15)

# ---------- 5) Search in rotated sorted array ----------
def search_rotated(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:                    # ครึ่งซ้ายเรียงอยู่
            if a[lo] <= target < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                  # ครึ่งขวาเรียงอยู่
            if a[mid] < target <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1

check("search_rotated", (search_rotated([4, 5, 6, 7, 0, 1, 2], 0), search_rotated([4, 5, 6, 7, 0, 1, 2], 3)), (4, -1))
