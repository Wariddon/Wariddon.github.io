"""บทที่ 1: Symmetric encryption ด้วย AES-256-GCM และปัญหา "ส่งกุญแจยังไง"
รัน: python 01_symmetric.py
"""
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

key = AESGCM.generate_key(bit_length=256)  # กุญแจเดียว ใช้ทั้งล็อกและปลดล็อก
aes = AESGCM(key)

msg = "โอนเงิน 500 บาทให้บัญชี 123".encode()
nonce = os.urandom(12)  # ห้ามใช้ nonce ซ้ำกับกุญแจเดิม
ct = aes.encrypt(nonce, msg, b"order-42")  # b"order-42" = associated data: ไม่ถูกเข้ารหัสแต่ถูกตรวจ
print("ciphertext + tag:", len(ct), "ไบต์ (ข้อความ", len(msg), "+ tag 16)")
print("ถอดได้:", aes.decrypt(nonce, ct, b"order-42").decode())

# GCM ไม่ใช่แค่ซ่อนข้อมูล แต่จับได้ถ้ามีคนแก้ ciphertext
tampered = bytearray(ct)
tampered[0] ^= 1
try:
    aes.decrypt(nonce, bytes(tampered), b"order-42")
except InvalidTag:
    print("แก้ไป 1 บิต → InvalidTag (ถูกปฏิเสธ)")

# ปัญหาจริงของ symmetric: ทั้งสองฝั่งต้องมีกุญแจเดียวกันก่อน
# n คนคุยกันแบบคู่ใครคู่มันต้องมีกุญแจ n(n-1)/2 ดอก
for n in (2, 10, 1000):
    print(f"{n} คน → ต้องแจกกุญแจ {n * (n - 1) // 2:,} ดอก")
