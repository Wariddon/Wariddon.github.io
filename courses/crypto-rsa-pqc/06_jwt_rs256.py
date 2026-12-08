"""บทที่ 6: JWT RS256 ทำงานยังไง และบั๊ก alg confusion ที่ทำให้ RSA "ถูกเจาะ" โดยไม่ต้องแตะคณิตศาสตร์
รัน: python 06_jwt_rs256.py
"""
import base64
import hashlib
import hmac
import json

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa


def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def unb64u(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
PUBLIC_PEM = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)


def sign_rs256(payload: dict) -> str:
    head = b64u(json.dumps({"alg": "RS256", "typ": "JWT"}).encode()) + "." + b64u(json.dumps(payload).encode())
    sig = key.sign(head.encode(), padding.PKCS1v15(), hashes.SHA256())
    return head + "." + b64u(sig)


def verify_naive(token: str) -> dict:
    """เชื่อ alg ใน header — ผิด"""
    h, p, s = token.split(".")
    alg = json.loads(unb64u(h))["alg"]
    if alg == "RS256":
        serialization.load_pem_public_key(PUBLIC_PEM).verify(unb64u(s), f"{h}.{p}".encode(), padding.PKCS1v15(), hashes.SHA256())
    elif alg == "HS256":  # ไลบรารีเก่าบางตัวใช้ "key" ตัวเดียวกันกับทุก alg
        expect = hmac.new(PUBLIC_PEM, f"{h}.{p}".encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(expect, unb64u(s)):
            raise InvalidSignature
    elif alg == "none":
        pass
    return json.loads(unb64u(p))


def verify_pinned(token: str) -> dict:
    """ล็อก alg ฝั่ง server: รับ RS256 เท่านั้น"""
    h, p, s = token.split(".")
    if json.loads(unb64u(h)).get("alg") != "RS256":
        raise InvalidSignature("alg not allowed")
    serialization.load_pem_public_key(PUBLIC_PEM).verify(unb64u(s), f"{h}.{p}".encode(), padding.PKCS1v15(), hashes.SHA256())
    return json.loads(unb64u(p))


good = sign_rs256({"sub": "alice", "role": "user"})
print("token ปกติ:", verify_naive(good))

# ผู้โจมตีมีแค่ public key (ซึ่งเปิดเผยอยู่แล้ว เช่นที่ /.well-known/jwks.json)
h = b64u(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
p = b64u(json.dumps({"sub": "alice", "role": "admin"}).encode())
forged = f"{h}.{p}." + b64u(hmac.new(PUBLIC_PEM, f"{h}.{p}".encode(), hashlib.sha256).digest())
print("token ปลอม (HS256 ใช้ public key เป็น secret) ผ่าน verify_naive:", verify_naive(forged))
none_tok = b64u(json.dumps({"alg": "none"}).encode()) + "." + p + "."
print("token alg=none ผ่าน verify_naive:", verify_naive(none_tok))

for name, tok in (("ปกติ", good), ("ปลอม HS256", forged), ("alg=none", none_tok)):
    try:
        verify_pinned(tok)
        print(f"verify_pinned {name}: ผ่าน")
    except InvalidSignature as ex:
        print(f"verify_pinned {name}: ปฏิเสธ ({ex or 'bad signature'})")
