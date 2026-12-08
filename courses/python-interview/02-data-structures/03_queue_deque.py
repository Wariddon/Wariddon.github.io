# =============================================================
# 03 — Queue (FIFO), deque, circular queue, queue ระหว่าง thread
# =============================================================
import queue
import threading
from collections import deque
from _check import check

# ---------- 1) 🎯 อย่าใช้ list.pop(0) ทำ queue: O(n) ----------
q = deque()
q.append("a"); q.append("b"); q.append("c")      # enqueue ท้าย O(1)
check("popleft = dequeue O(1)", q.popleft(), "a")
q.appendleft("z")                                  # deque เติมหัวก็ O(1)
check("deque", list(q), ["z", "b", "c"])

recent = deque(maxlen=3)                           # เก็บแค่ 3 ตัวล่าสุด
for x in range(5):
    recent.append(x)
check("maxlen ทิ้งตัวเก่าเอง", list(recent), [2, 3, 4])

# ---------- 2) Circular queue ขนาดคงที่ (ring buffer) ----------
class CircularQueue:
    def __init__(self, k):
        self._data = [None] * k
        self._head = 0
        self._size = 0

    def enqueue(self, x):
        if self._size == len(self._data):
            return False
        tail = (self._head + self._size) % len(self._data)
        self._data[tail] = x
        self._size += 1
        return True

    def dequeue(self):
        if self._size == 0:
            return None
        x = self._data[self._head]
        self._head = (self._head + 1) % len(self._data)
        self._size -= 1
        return x

cq = CircularQueue(2)
check("เต็มแล้วใส่ไม่ได้", [cq.enqueue(1), cq.enqueue(2), cq.enqueue(3)], [True, True, False])
check("dequeue", cq.dequeue(), 1)
check("วนกลับมาใช้ช่องแรก", cq.enqueue(3), True)
check("ลำดับถูก", [cq.dequeue(), cq.dequeue(), cq.dequeue()], [2, 3, None])

# ---------- 3) Queue จาก 2 stack (amortized O(1)) 🎯 ----------
class QueueFromStacks:
    def __init__(self):
        self._in, self._out = [], []
    def push(self, x):
        self._in.append(x)
    def pop(self):
        if not self._out:
            while self._in:                 # เทกลับด้านเฉพาะตอน out ว่าง
                self._out.append(self._in.pop())
        return self._out.pop()

qs = QueueFromStacks()
for x in [1, 2, 3]:
    qs.push(x)
check("queue จาก stack", [qs.pop(), qs.pop()], [1, 2])

# ---------- 4) Sliding window maximum ด้วย deque (monotonic queue) ----------
def max_sliding_window(nums, k):
    dq, out = deque(), []          # เก็บ index ค่ามาก→น้อย
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out

check("max_sliding_window", max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3), [3, 3, 5, 5, 6, 7])

# ---------- 5) Job queue ระหว่าง thread: queue.Queue ปลอดภัยกับหลาย thread ----------
jobs = queue.Queue()
done = []
lock = threading.Lock()

def worker():
    while True:
        job = jobs.get()
        if job is None:            # ค่าส่งสัญญาณให้หยุด (sentinel)
            jobs.task_done()
            break
        with lock:
            done.append(job * 10)
        jobs.task_done()

threads = [threading.Thread(target=worker) for _ in range(3)]
for t in threads:
    t.start()
for j in range(1, 7):
    jobs.put(j)
for _ in threads:
    jobs.put(None)
jobs.join()                        # รอจนทุกงานถูก task_done
check("job queue ทำครบทุกงาน", sorted(done), [10, 20, 30, 40, 50, 60])
