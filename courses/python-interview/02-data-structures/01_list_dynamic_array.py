# =============================================================
# 01 — list ของ Python คือ dynamic array + เขียนเองเพื่อเข้าใจ
# =============================================================
import ctypes
import sys
from _check import check

# ---------- 1) Big-O ของ list 🎯 ----------
# index xs[i]         O(1)      append            O(1) เฉลี่ย (amortized)
# insert(0, x)        O(n)      pop()             O(1)
# pop(0)              O(n)  ← ใช้ deque แทนถ้าต้องดึงหัวบ่อย
# x in xs             O(n)  ← ใช้ set แทนถ้าค้นบ่อย
# xs[a:b]             O(b-a) คัดลอกใหม่

# ---------- 2) เห็นการขยายความจุจริง ----------
xs, sizes = [], []
for i in range(20):
    xs.append(i)
    sizes.append(sys.getsizeof(xs))
check("จองเผื่อไว้: ขนาดไม่ได้เพิ่มทุกครั้ง", len(set(sizes)) < 20, True)

# ---------- 3) เขียน dynamic array เอง ----------
class DynamicArray:
    def __init__(self):
        self._n = 0
        self._cap = 1
        self._data = self._make(self._cap)

    @staticmethod
    def _make(cap):
        return (cap * ctypes.py_object)()        # array ขนาดคงที่ระดับ C

    def __len__(self):
        return self._n

    def __getitem__(self, i):
        if not 0 <= i < self._n:
            raise IndexError("index out of range")
        return self._data[i]

    def append(self, x):
        if self._n == self._cap:
            self._resize(2 * self._cap)          # เต็มแล้วขยายเท่าตัว → เฉลี่ย O(1)
        self._data[self._n] = x
        self._n += 1

    def _resize(self, cap):
        new = self._make(cap)
        for i in range(self._n):                 # O(n) แต่เกิดไม่บ่อย
            new[i] = self._data[i]
        self._data, self._cap = new, cap

    def insert(self, idx, x):
        if self._n == self._cap:
            self._resize(2 * self._cap)
        for i in range(self._n, idx, -1):        # เลื่อนขวาทีละตัว O(n)
            self._data[i] = self._data[i - 1]
        self._data[idx] = x
        self._n += 1

    def remove_at(self, idx):
        value = self[idx]
        for i in range(idx, self._n - 1):
            self._data[i] = self._data[i + 1]
        self._n -= 1
        return value

arr = DynamicArray()
for v in [10, 20, 30]:
    arr.append(v)
arr.insert(1, 15)
check("หลัง insert", [arr[i] for i in range(len(arr))], [10, 15, 20, 30])
check("remove_at", arr.remove_at(0), 10)
check("ความจุขยายเป็น 4", arr._cap, 4)

# ---------- 4) โจทย์: Rotate array k ตำแหน่ง แบบ O(1) memory 🎯 ----------
def rotate(nums, k):
    def rev(a, b):
        while a < b:
            nums[a], nums[b] = nums[b], nums[a]
            a, b = a + 1, b - 1
    n = len(nums)
    k %= n
    rev(0, n - 1); rev(0, k - 1); rev(k, n - 1)
    return nums

check("rotate", rotate([1, 2, 3, 4, 5, 6, 7], 3), [5, 6, 7, 1, 2, 3, 4])

# ---------- 5) โจทย์: Move zeroes ไปท้ายโดยคงลำดับ ----------
def move_zeroes(nums):
    write = 0
    for x in nums:
        if x != 0:
            nums[write] = x
            write += 1
    nums[write:] = [0] * (len(nums) - write)
    return nums

check("move_zeroes", move_zeroes([0, 1, 0, 3, 12]), [1, 3, 12, 0, 0])

# ---------- 6) โจทย์: Product of array except self (ห้ามใช้หาร) ----------
def product_except_self(nums):
    out = [1] * len(nums)
    left = 1
    for i, x in enumerate(nums):
        out[i] = left
        left *= x
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out

check("product_except_self", product_except_self([1, 2, 3, 4]), [24, 12, 8, 6])
