# =============================================================
# 08 — Exception, custom error, raise from, context manager
# =============================================================
import contextlib
from _check import check

# ---------- 1) try / except / else / finally ----------
log = []

def parse_age(text):
    try:
        age = int(text)
    except ValueError:
        log.append("bad")
        return None
    else:                 # ทำเมื่อไม่มี error (แยกโค้ดที่ "อาจพัง" ออกจากโค้ดที่ทำต่อ)
        log.append("ok")
        return age
    finally:              # ทำเสมอ แม้จะ return ไปแล้ว
        log.append("done")

check("try ผ่าน", parse_age("30"), 30)
check("try พัง", parse_age("x"), None)
check("ลำดับ", log, ["ok", "done", "bad", "done"])

# ---------- 2) custom exception hierarchy 🎯 ----------
class AppError(Exception):
    status = 500

class NotFound(AppError):
    status = 404
    def __init__(self, what, id):
        super().__init__(f"{what} {id} not found")
        self.what, self.id = what, id

class Conflict(AppError):
    status = 409

def get_user(uid):
    users = {1: "ann"}
    if uid not in users:
        raise NotFound("user", uid)
    return users[uid]

try:
    get_user(7)
except AppError as e:            # จับแม่ = จับลูกทุกตัว
    check("custom error", (type(e).__name__, e.status, str(e)), ("NotFound", 404, "user 7 not found"))

# ---------- 3) raise ... from: เก็บสาเหตุเดิมไว้ ----------
def load_config(text):
    try:
        return int(text)
    except ValueError as e:
        raise AppError("config is broken") from e

try:
    load_config("x")
except AppError as e:
    check("__cause__", type(e.__cause__).__name__, "ValueError")

# ---------- 4) EAFP vs LBYL ----------
data = {"a": 1}
# LBYL: Look Before You Leap
value = data["b"] if "b" in data else 0
# EAFP: Easier to Ask Forgiveness than Permission (สไตล์ Python, ไม่มี race ระหว่างเช็คกับใช้)
try:
    value = data["b"]
except KeyError:
    value = 0
check("EAFP", value, 0)

# ---------- 5) context manager: with 🎯 ----------
events = []

class Transaction:
    def __enter__(self):
        events.append("begin")
        return self
    def __exit__(self, exc_type, exc, tb):
        events.append("rollback" if exc_type else "commit")
        return False          # False = ปล่อย exception ไปต่อ

with Transaction():
    events.append("work")
try:
    with Transaction():
        raise RuntimeError("boom")
except RuntimeError:
    pass
check("__enter__/__exit__", events, ["begin", "work", "commit", "begin", "rollback"])

@contextlib.contextmanager
def timer(store):
    import time
    start = time.perf_counter()
    try:
        yield                  # โค้ดใน with รันตรงนี้
    finally:
        store.append(round(time.perf_counter() - start, 1))

spent = []
with timer(spent):
    sum(range(1000))
check("contextmanager decorator", spent, [0.0])

with contextlib.suppress(FileNotFoundError):     # เงียบเฉพาะ error ที่ตั้งใจ
    open("ไม่มีไฟล์นี้.txt")
check("suppress", "ไม่พัง", "ไม่พัง")

# ---------- 6) ExceptionGroup (3.11+): หลายงานพังพร้อมกัน ----------
try:
    raise ExceptionGroup("batch", [ValueError("a"), KeyError("b"), ValueError("c")])
except* ValueError as eg:
    check("except* แยกตามชนิด", [str(e) for e in eg.exceptions], ["a", "c"])
except* KeyError as eg:
    check("KeyError ส่วนที่เหลือ", len(eg.exceptions), 1)
