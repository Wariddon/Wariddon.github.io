# =============================================================
# 11 — GIL, thread, process, asyncio 🎯🎯
# =============================================================
import asyncio
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from _check import check

# ---------- 1) เลือกเครื่องมือให้ถูกงาน ----------
# งานรอ I/O (เรียก API, DB, อ่านไฟล์)  → asyncio หรือ thread
# งานใช้ CPU (คำนวณ, ย่อรูป)          → process (multiprocessing) เพราะ GIL
# GIL = ล็อกที่ให้ bytecode ของ Python รันได้ทีละ thread ใน process เดียว
#        (มี build แบบ free-threaded ตั้งแต่ 3.13 แต่ยังไม่ใช่ค่าเริ่มต้น)

def fake_io(n):
    time.sleep(0.2)          # ระหว่าง sleep/รอเน็ต GIL ถูกปล่อย thread อื่นทำงานได้
    return n * 2

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=5) as pool:
    results = list(pool.map(fake_io, range(5)))
elapsed = time.perf_counter() - start
check("thread กับงาน I/O", results, [0, 2, 4, 6, 8])
check("5 งาน x 0.2s ใช้เวลาไม่ถึง 0.5s", elapsed < 0.5, True)

def cpu_heavy(n):
    return sum(i * i for i in range(n))

if __name__ == "__main__":       # process pool บน Windows ต้องอยู่ใต้ guard นี้
    with ProcessPoolExecutor(max_workers=2) as pool:
        check("process กับงาน CPU", list(pool.map(cpu_heavy, [10, 100])), [285, 328350])

# ---------- 2) asyncio: thread เดียว สลับงานตอนรอ ----------
async def fetch(name, delay, log):
    log.append(f"start {name}")
    await asyncio.sleep(delay)   # await = "ระหว่างรอ ไปทำงานอื่นก่อน"
    log.append(f"end {name}")
    return name

async def main():
    log = []
    t0 = time.perf_counter()
    got = await asyncio.gather(fetch("a", 0.2, log), fetch("b", 0.1, log))
    check("gather คืนผลตามลำดับที่ส่ง ไม่ใช่ลำดับที่เสร็จ", got, ["a", "b"])
    check("รันพร้อมกัน", log, ["start a", "start b", "end b", "end a"])
    check("ใช้เวลาเท่างานที่นานสุด", time.perf_counter() - t0 < 0.3, True)

    # จำกัดจำนวนงานพร้อมกันด้วย Semaphore 🎯
    sem = asyncio.Semaphore(2)
    running = {"now": 0, "max": 0}

    async def limited(i):
        async with sem:
            running["now"] += 1
            running["max"] = max(running["max"], running["now"])
            await asyncio.sleep(0.05)
            running["now"] -= 1
            return i

    check("semaphore", await asyncio.gather(*(limited(i) for i in range(6))), list(range(6)))
    check("พร้อมกันสูงสุด 2", running["max"], 2)

    # timeout (3.11+)
    try:
        async with asyncio.timeout(0.05):
            await asyncio.sleep(1)
    except TimeoutError:
        check("timeout", "TimeoutError", "TimeoutError")

    # TaskGroup (3.11+): งานหนึ่งพัง งานที่เหลือถูกยกเลิก แล้ว error รวมเป็น ExceptionGroup
    async def boom():
        await asyncio.sleep(0.01)
        raise ValueError("bad")

    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(asyncio.sleep(1))
            tg.create_task(boom())
    except* ValueError as eg:
        check("TaskGroup", str(eg.exceptions[0]), "bad")

    # 🎯 กับดัก: เรียกฟังก์ชันที่ block (time.sleep, requests) ใน async จะหยุดทุกงาน
    #    ถ้าจำเป็น ส่งไปรันใน thread
    t0 = time.perf_counter()
    await asyncio.gather(asyncio.to_thread(time.sleep, 0.1), asyncio.to_thread(time.sleep, 0.1))
    check("to_thread ไม่ block event loop", time.perf_counter() - t0 < 0.19, True)

if __name__ == "__main__":
    asyncio.run(main())
