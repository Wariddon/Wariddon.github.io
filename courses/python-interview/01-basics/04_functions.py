# =============================================================
# 04 — Function: argument แบบต่าง ๆ, closure, decorator, retry, cache
# =============================================================
import functools
import time
from _check import check

# ---------- 1) argument ----------
def create_user(name, /, age=0, *tags, active=True, **extra):
    # name: positional-only (ก่อน /)   age: ปกติ   *tags: positional ที่เหลือ
    # active: keyword-only (หลัง *)   **extra: keyword ที่เหลือ
    return {"name": name, "age": age, "tags": tags, "active": active, **extra}

check("args ครบทุกแบบ",
      create_user("ann", 30, "admin", "dev", active=False, team="core"),
      {"name": "ann", "age": 30, "tags": ("admin", "dev"), "active": False, "team": "core"})
try:
    create_user(name="ann")       # name เป็น positional-only
except TypeError:
    check("positional-only", "TypeError", "TypeError")

def area(w, h):
    return w * h

dims = {"w": 3, "h": 4}
check("unpack dict เป็น kwargs", area(**dims), 12)
check("unpack list เป็น args", area(*[3, 4]), 12)

# ---------- 2) function เป็นค่า (first-class) ----------
ops = {"+": lambda a, b: a + b, "*": lambda a, b: a * b}
check("ใส่ใน dict", ops["*"](3, 4), 12)
check("sorted ด้วย key", sorted(["bb", "a", "ccc"], key=len), ["a", "bb", "ccc"])

# ---------- 3) closure และกับดัก late binding 🎯 ----------
def multiplier(n):
    def mul(x):
        return x * n          # จำ n ของรอบที่สร้างไว้
    return mul

check("closure", multiplier(3)(5), 15)

bad = [lambda x: x * i for i in range(3)]
check("late binding: ทุกตัวเห็น i สุดท้าย", [f(10) for f in bad], [20, 20, 20])
good = [lambda x, i=i: x * i for i in range(3)]   # ผูกค่า ณ ตอนสร้างด้วย default
check("แก้ด้วย default arg", [f(10) for f in good], [0, 10, 20])

# ---------- 4) decorator 🎯🎯 ----------
calls = []

def log_calls(fn):
    @functools.wraps(fn)                 # เก็บชื่อและ docstring ของฟังก์ชันเดิม
    def wrapper(*args, **kwargs):
        calls.append(fn.__name__)
        return fn(*args, **kwargs)
    return wrapper

@log_calls
def greet(name):
    """ทักทาย"""
    return f"hi {name}"

check("decorator ทำงาน", (greet("bo"), calls), ("hi bo", ["greet"]))
check("wraps เก็บชื่อเดิม", greet.__name__, "greet")

# decorator ที่รับพารามิเตอร์ = function ที่คืน decorator
def retry(times, exceptions=(Exception,), delay=0.0):
    def decorate(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise
                    time.sleep(delay * 2 ** (attempt - 1))   # exponential backoff
        return wrapper
    return decorate

attempts = {"n": 0}

@retry(times=3, exceptions=(ConnectionError,))
def flaky():
    attempts["n"] += 1
    if attempts["n"] < 3:
        raise ConnectionError("down")
    return "ok"

check("retry สำเร็จครั้งที่ 3", (flaky(), attempts["n"]), ("ok", 3))

# ---------- 5) ของสำเร็จรูปใน functools ----------
@functools.cache                       # memoize (เหมือน lru_cache(maxsize=None))
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

check("fib(80) เร็วเพราะ cache", fib(80), 23416728348467685)

to_int_base2 = functools.partial(int, base=2)
check("partial", to_int_base2("1010"), 10)

# ---------- 6) throttle แบบง่าย (เรียกได้ไม่ถี่กว่า interval) ----------
def throttle(interval, clock=time.monotonic):
    def decorate(fn):
        last = [float("-inf")]
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            now = clock()
            if now - last[0] >= interval:
                last[0] = now
                return fn(*args, **kwargs)
            return None
        return wrapper
    return decorate

fake_now = [0.0]
@throttle(1.0, clock=lambda: fake_now[0])
def save():
    return "saved"

results = []
for t in [0.0, 0.3, 0.9, 1.0, 1.5, 2.2]:
    fake_now[0] = t
    results.append(save())
check("throttle", results, ["saved", None, None, "saved", None, "saved"])
