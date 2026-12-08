"""บทที่ 4: RSA ตามตำรา (ไม่มี padding) พังยังไง และทำไมต้อง OAEP / PSS
รัน: python 04_textbook_rsa.py
"""
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa

key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
pub = key.public_key().public_numbers()
n, e = pub.n, pub.e
d = key.private_numbers().d


def raw_encrypt(m: int) -> int:  # textbook RSA: c = m^e mod n
    return pow(m, e, n)


# ปัญหา 1: deterministic — ข้อความเดิมได้ ciphertext เดิม ทายคำตอบสั้น ๆ ได้
vote = raw_encrypt(int.from_bytes(b"YES"))
for guess in (b"NO", b"YES"):
    if raw_encrypt(int.from_bytes(guess)) == vote:
        print("1) ทาย ciphertext ได้: โหวตคือ", guess.decode())

# ปัญหา 2: malleable — คูณ ciphertext แล้วข้อความในนั้นถูกคูณตาม โดยไม่ต้องรู้ private key
amount = 100
c = raw_encrypt(amount)
c_evil = c * raw_encrypt(50) % n
print("2) แก้ ciphertext ของ 100 → ถอดได้", pow(c_evil, d, n))

# ปัญหา 3: e เล็ก + ข้อความสั้น → m^e < n ไม่มีการ mod เลย ถอดด้วยรากที่ e ธรรมดา
def iroot(x, k):
    lo, hi = 0, 1 << (x.bit_length() // k + 1)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid ** k <= x:
            lo = mid
        else:
            hi = mid - 1
    return lo

secret = int.from_bytes(b"PIN=4821")
c3 = pow(secret, 3, n)  # ถ้าระบบตั้ง e=3
print("3) e=3 ข้อความสั้น: รากที่สามได้", iroot(c3, 3).to_bytes(8).decode())

# ทางแก้: ใช้ OAEP (เข้ารหัส) และ PSS (ลายเซ็น) จากไลบรารี ห้ามเขียน pow(m, e, n) เอง
oaep = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
c1 = key.public_key().encrypt(b"YES", oaep)
c2 = key.public_key().encrypt(b"YES", oaep)
print("OAEP: ข้อความเดิมสองครั้ง ciphertext ต่างกัน =", c1 != c2, "| ถอดได้", key.decrypt(c1, oaep))
print("OAEP เข้ารหัสได้สูงสุด", 2048 // 8 - 2 * 32 - 2, "ไบต์ต่อครั้ง → ข้อมูลยาวใช้ hybrid (RSA/ECDH ห่อกุญแจ AES)")

sig = key.sign(b"invoice#42 total=500", padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=padding.PSS.MAX_LENGTH), hashes.SHA256())
key.public_key().verify(sig, b"invoice#42 total=500", padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=padding.PSS.MAX_LENGTH), hashes.SHA256())
print("PSS: ลายเซ็น", len(sig), "ไบต์ ตรวจผ่าน")
