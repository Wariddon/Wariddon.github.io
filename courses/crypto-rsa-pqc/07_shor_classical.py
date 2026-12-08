"""บทที่ 8: Shor's algorithm — จำลองด้วยเครื่องธรรมดาเพื่อเห็นว่า "ส่วนไหน" ที่ควอนตัมเร่ง
Shor = (1) หา period r ของ a^x mod N  ← ส่วนนี้ที่ quantum computer ทำได้เร็วแบบ polynomial
       (2) คณิตศาสตร์ธรรมดา: gcd(a^(r/2) ± 1, N) ได้ตัวประกอบ
รัน: python 07_shor_classical.py
"""
import math
import time


def find_period(a, N):
    """เครื่องคลาสสิก: ไล่ทีละ x — เวลาโตแบบ exponential ตามจำนวนบิตของ N"""
    x, v = 1, a % N
    while v != 1:
        v = v * a % N
        x += 1
    return x


def shor(N):
    for a in range(2, N):
        if math.gcd(a, N) > 1:
            continue  # โชคดีเกินไป ข้ามเพื่อให้เห็นขั้นตอนเต็ม
        r = find_period(a, N)
        if r % 2:
            print(f"  a={a}: r={r} เป็นเลขคี่ ลอง a ถัดไป")
            continue
        y = pow(a, r // 2, N)
        if y == N - 1:
            print(f"  a={a}: a^(r/2) ≡ -1 ลอง a ถัดไป")
            continue
        p, q = math.gcd(y - 1, N), math.gcd(y + 1, N)
        return a, r, p, q


for N in (15, 3233, 1000000016000000063):  # ตัวสุดท้าย = 1000000007 × 1000000009
    if N > 10**12:
        print(f"\nN = {N} ({N.bit_length()} บิต): period อาจยาวถึง ~10^18 ขั้น — เครื่องธรรมดาไม่รอด ข้าม")
        continue
    print(f"\nN = {N}:")
    t = time.perf_counter()
    a, r, p, q = shor(N)
    ms = (time.perf_counter() - t) * 1000
    print(f"  เลือก a={a} ได้ period r={r} (a^{r} mod {N} = 1)")
    print(f"  gcd({a}^{r // 2} - 1, N) = {p}, gcd({a}^{r // 2} + 1, N) = {q} → {N} = {p} × {q}  [{ms:.2f} ms]")

print("\nประมาณการทรัพยากร (งานวิจัย ไม่ใช่เครื่องที่มีอยู่):")
print("  Gidney & Ekerå 2019: RSA-2048 ใช้ ~20 ล้าน noisy qubit ~8 ชั่วโมง")
print("  Gidney 2025: ลดเหลือ < 1 ล้าน noisy qubit ภายใน < 1 สัปดาห์")
print("  เครื่องจริงปี 2026 ยังอยู่ระดับหลักพันถึงหมื่น physical qubit และยังแยกได้แค่ตัวเลขเล็กมาก")
