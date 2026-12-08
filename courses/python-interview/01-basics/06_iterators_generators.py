# =============================================================
# 06 — iterator, generator, itertools, map/filter/reduce เขียนเอง
# =============================================================
import itertools
from functools import reduce
from _check import check

# ---------- 1) iterator protocol: __iter__ + __next__ ----------
class Countdown:
    def __init__(self, start):
        self.n = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.n <= 0:
            raise StopIteration       # for loop จับตัวนี้แล้วหยุดเอง
        self.n -= 1
        return self.n + 1

check("iterator class", list(Countdown(3)), [3, 2, 1])
it = iter([1, 2])
check("next()", (next(it), next(it), next(it, "หมด")), (1, 2, "หมด"))

# ---------- 2) generator: เขียน iterator ง่ายกว่าด้วย yield 🎯 ----------
def countdown(n):
    while n > 0:
        yield n           # หยุดตรงนี้ คืนค่า แล้วทำต่อเมื่อถูกขอค่าถัดไป
        n -= 1

check("generator", list(countdown(3)), [3, 2, 1])

def read_in_chunks(items, size):
    for i in range(0, len(items), size):
        yield items[i:i + size]

check("chunk", list(read_in_chunks(list(range(7)), 3)), [[0, 1, 2], [3, 4, 5], [6]])

# generator ใช้ได้รอบเดียว
g = (x * 2 for x in range(3))
check("รอบแรก", list(g), [0, 2, 4])
check("รอบสองว่าง", list(g), [])

# pipeline แบบ lazy: อ่านไฟล์ใหญ่ทีละบรรทัดโดยไม่โหลดทั้งไฟล์
log = ["INFO ok", "ERROR db down", "INFO ok", "ERROR timeout"]
errors = (line.split(" ", 1)[1] for line in log if line.startswith("ERROR"))
check("pipeline", list(errors), ["db down", "timeout"])

def infinite_ids(start=1):
    while True:
        yield start
        start += 1

check("ตัดจาก generator ไม่รู้จบ", list(itertools.islice(infinite_ids(), 3)), [1, 2, 3])

# yield from ส่งต่อทุกค่าจาก iterable อื่น
def flatten(nested):
    for item in nested:
        if isinstance(item, list):
            yield from flatten(item)
        else:
            yield item

check("flatten", list(flatten([1, [2, [3, 4]], 5])), [1, 2, 3, 4, 5])

# ---------- 3) itertools ที่ใช้บ่อย ----------
check("chain", list(itertools.chain([1], [2, 3])), [1, 2, 3])
check("batched (3.12+)", list(itertools.batched("abcde", 2)), [("a", "b"), ("c", "d"), ("e",)])
rows = [("BKK", 1), ("BKK", 2), ("CNX", 5)]
check("groupby (ต้องเรียงก่อน)",
      {k: sum(v for _, v in grp) for k, grp in itertools.groupby(rows, key=lambda r: r[0])},
      {"BKK": 3, "CNX": 5})
check("accumulate", list(itertools.accumulate([1, 2, 3])), [1, 3, 6])
check("combinations", list(itertools.combinations("abc", 2)), [("a", "b"), ("a", "c"), ("b", "c")])

# ---------- 4) map / filter / reduce และเขียนเอง 🎯 ----------
check("map", list(map(str.upper, ["a", "b"])), ["A", "B"])
check("filter", list(filter(None, [0, 1, "", "x"])), [1, "x"])
check("reduce", reduce(lambda acc, x: acc + x, [1, 2, 3], 10), 16)

def my_map(fn, items):
    for x in items:
        yield fn(x)

def my_filter(pred, items):
    for x in items:
        if pred(x):
            yield x

def my_reduce(fn, items, initial):
    acc = initial
    for x in items:
        acc = fn(acc, x)
    return acc

check("my_map", list(my_map(lambda x: x + 1, [1, 2])), [2, 3])
check("my_filter", list(my_filter(lambda x: x > 1, [1, 2, 3])), [2, 3])
check("my_reduce", my_reduce(max, [3, 9, 2], float("-inf")), 9)
check("any / all", (any(x > 2 for x in [1, 3]), all(x > 0 for x in [1, -1])), (True, False))
