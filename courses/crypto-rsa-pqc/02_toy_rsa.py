"""บทที่ 2: RSA ด้วยมือ ตัวอย่าง p=61, q=53 (ห้ามใช้จริง ใช้เพื่อเห็นคณิตศาสตร์)
รัน: python 02_toy_rsa.py
"""
from math import gcd

p, q = 61, 53
n = p * q                      # 3233 เปิดเผยได้
phi = (p - 1) * (q - 1)        # 3120 ต้องเป็นความลับ (รู้ phi = รู้ p, q)
e = 17                         # public exponent ต้อง gcd(e, phi) = 1
assert gcd(e, phi) == 1
d = pow(e, -1, phi)            # private exponent: e*d ≡ 1 (mod phi)
print(f"n = {p} × {q} = {n}, phi = {phi}, e = {e}, d = {d}")
print(f"ตรวจ: e*d mod phi = {e * d % phi}")
print("public key  = (n, e) =", (n, e))
print("private key = (n, d) =", (n, d))

# เข้ารหัส: ใครก็ใช้ public key ได้ แต่ถอดได้แค่เจ้าของ private key
m = 65
c = pow(m, e, n)
print(f"\nเข้ารหัส m={m}: c = m^e mod n = {c}")
print(f"ถอดรหัส: c^d mod n = {pow(c, d, n)}")

# ลายเซ็น: กลับด้าน ใช้ private key เซ็น ใครก็ตรวจด้วย public key
h = 123  # ของจริงคือ hash ของข้อความ
s = pow(h, d, n)
print(f"\nเซ็น h={h}: s = h^d mod n = {s}")
print(f"ตรวจ: s^e mod n = {pow(s, e, n)} → {'ตรง' if pow(s, e, n) == h else 'ไม่ตรง'}")

# ทำไมต้องลับ p, q: ใครแยก n ได้ก็คำนวณ d ได้ทันที
for f in range(2, n):
    if n % f == 0:
        p2, q2 = f, n // f
        break
d2 = pow(e, -1, (p2 - 1) * (q2 - 1))
print(f"\nผู้โจมตีแยก {n} = {p2} × {q2} → ได้ d = {d2} เหมือนของจริง")
