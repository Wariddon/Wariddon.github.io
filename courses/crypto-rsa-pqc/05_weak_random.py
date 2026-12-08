"""บทที่ 5: จุดอ่อนที่ AI (และคน) หาเจอบ่อยกว่าการ "เจาะคณิตศาสตร์" — randomness ที่อ่อน
รัน: python 05_weak_random.py
"""
import math
import random
import secrets
import time

# ปัญหา A: สร้าง token ด้วย random (Mersenne Twister) seed ด้วยเวลา
issued_at = int(time.time())
random.seed(issued_at)
token = "%032x" % random.getrandbits(128)
print("token ที่ระบบออกให้:", token)

# ผู้โจมตีรู้แค่ว่า token ออกภายใน 1 ชั่วโมงที่ผ่านมา → ลองแค่ 3600 seed
t0 = time.perf_counter()
for guess in range(issued_at - 3600, issued_at + 1):
    random.seed(guess)
    if "%032x" % random.getrandbits(128) == token:
        print(f"เดา seed ได้ {guess} ใน {(time.perf_counter() - t0) * 1000:.0f} ms → ปลอม token ได้")
        break

# แม้ไม่ seed ด้วยเวลา: Mersenne Twister เห็น output 624 ค่า (32 บิต) ก็ทำนายค่าต่อไปได้ทั้งหมด
def untemper(y):
    y ^= y >> 18
    y ^= (y << 15) & 0xEFC60000
    x = y
    for _ in range(5):
        x = y ^ ((x << 7) & 0x9D2C5680)
    y = x
    x = y
    for _ in range(2):
        x = y ^ (x >> 11)
    return x & 0xFFFFFFFF

victim = random.Random()
leaked = [victim.getrandbits(32) for _ in range(624)]
clone = random.Random()
clone.setstate((3, tuple(untemper(v) for v in leaked) + (624,), None))
nxt = [victim.getrandbits(32) for _ in range(5)]
print("เห็น output 624 ค่า → ทำนาย 5 ค่าถัดไปถูก:", [clone.getrandbits(32) for _ in range(5)] == nxt)

# ทางแก้: secrets (CSPRNG จาก OS)
print("token ที่ถูกต้อง:", secrets.token_urlsafe(32))

# ปัญหา B: RSA สองกุญแจที่สุ่ม prime ซ้ำกันเพราะ entropy ตอนบูตต่ำ → gcd เดียวพังทั้งคู่
p, q1, q2 = 1000000007, 998244353, 1000000009  # ย่อขนาดให้เห็นภาพ
n1, n2 = p * q1, p * q2
g = math.gcd(n1, n2)
print(f"\ngcd(n1, n2) = {g} → n1 = {g} × {n1 // g}, n2 = {g} × {n2 // g}")
print("การสแกน public key ทั้งอินเทอร์เน็ตแบบนี้เคยเจอกุญแจพังจริงจำนวนมาก (Heninger et al. 2012)")
