"""บทที่ 3: แยกตัวประกอบยากแค่ไหน — วัดเวลาจริงด้วย Pollard's rho แล้วดูแนวโน้ม
รัน: python 03_factoring.py
"""
import math
import random
import secrets
import time


def is_probable_prime(n, k=20):
    if n < 4:
        return n in (2, 3)
    if n % 2 == 0:
        return False
    d, r = n - 1, 0
    while d % 2 == 0:
        d //= 2
        r += 1
    for _ in range(k):
        x = pow(random.randrange(2, n - 1), d, n)
        if x in (1, n - 1):
            continue
        for _ in range(r - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def random_prime(bits):
    while True:
        c = secrets.randbits(bits) | (1 << (bits - 1)) | 1
        if is_probable_prime(c):
            return c


def pollard_rho(n):
    """หา factor หนึ่งตัวของ n (Brent's variant) เวลาโดยประมาณ ~ sqrt(p)"""
    if n % 2 == 0:
        return 2
    while True:
        y, c, m = random.randrange(1, n), random.randrange(1, n), 128
        g = r = q = 1
        while g == 1:
            x = y
            for _ in range(r):
                y = (y * y + c) % n
            k = 0
            while k < r and g == 1:
                ys = y
                for _ in range(min(m, r - k)):
                    y = (y * y + c) % n
                    q = q * abs(x - y) % n
                g = math.gcd(q, n)
                k += m
            r *= 2
        if g == n:
            g = 1
            while g == 1:
                ys = (ys * ys + c) % n
                g = math.gcd(abs(x - ys), n)
        if g != n:
            return g


random.seed(7)
rows = []
for bits in (32, 40, 48, 56, 64, 72):
    times = []
    for _ in range(3):
        p, q = random_prime(bits // 2), random_prime(bits // 2)
        t = time.perf_counter()
        f = pollard_rho(p * q)
        times.append(time.perf_counter() - t)
        assert f in (p, q)
    rows.append((bits, sorted(times)[1]))
    print(f"n {bits:3d} บิต: แยกได้ใน {sorted(times)[1] * 1000:9.2f} ms (median 3 ครั้ง)")

# Pollard's rho ใช้เวลา ~ n^(1/4): เพิ่ม 8 บิต → ช้าลง ~4 เท่า
b0, t0 = rows[-1]
for target in (128, 256, 512, 2048):
    est = t0 * 2 ** ((target - b0) / 4)
    years = est / (3600 * 24 * 365)
    human = f"~{est:,.0f} วินาที" if years < 1 else f"~10^{math.log10(years):.0f} ปี"
    print(f"ประมาณการ {target:4d} บิตด้วยวิธีเดียวกัน: {human}")
print("หมายเหตุ: RSA-2048 จริงถูกโจมตีด้วย GNFS ที่เร็วกว่านี้มาก แต่ก็ยังเกินกำลังเครื่องคลาสสิกทั้งโลก")
