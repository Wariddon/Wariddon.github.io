"""บทที่ 10: ทำ crypto inventory — รู้ก่อนว่าระบบใช้ RSA / อัลกอริทึมเก่าตรงไหนบ้าง
สแกนเฉพาะโฟลเดอร์ที่ระบุ ไม่พิมพ์เนื้อหา key ออกมา (แสดงแค่ไฟล์ บรรทัด และประเภท)

รัน:  python 09_crypto_inventory.py <โฟลเดอร์>
      python 09_crypto_inventory.py --demo     # สร้างโปรเจกต์ตัวอย่างชั่วคราวแล้วสแกน
"""
import re
import sys
import tempfile
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec, rsa

RULES = [
    # (ระดับ, ชื่อ, regex, คำแนะนำ)
    ("HIGH", "private key ใน repo", r"-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----", "ย้ายไป secret manager แล้ว rotate"),
    ("HIGH", "hash/cipher ที่พังแล้ว", r"\b(?:md5|sha1|des|3des|rc4)\b(?!\w)", "เปลี่ยนเป็น SHA-256 / AES-GCM"),
    ("HIGH", "โหมด ECB", r"\bECB\b", "ใช้ AES-GCM"),
    ("HIGH", "random ไม่ใช่ CSPRNG ทำ token", r"\b(?:Math\.random|random\.(?:random|randint|choice|getrandbits))\b", "ใช้ secrets / crypto.randomBytes"),
    ("MED", "JWT RS256/RS*", r"\b(?:RS|PS)(?:256|384|512)\b", "ล็อก alg ฝั่ง verify; วางแผน ML-DSA เมื่อไลบรารีรองรับ"),
    ("MED", "RSA key exchange/encryption", r"\b(?:RSA[_-]?OAEP|RSA/ECB|PKCS1v15|rsa_encrypt|publicEncrypt)\b", "ย้ายไป hybrid KEM (X25519MLKEM768)"),
    ("INFO", "ECDH/ECDSA (quantum-vulnerable)", r"\b(?:ECDH|ECDSA|secp256r1|prime256v1|P-256|X25519|Ed25519)\b", "ปลอดภัยวันนี้ แต่อยู่ในรายการย้ายสู่ PQC"),
    ("OK", "post-quantum", r"\b(?:ML-KEM|MLKEM|ML-DSA|SLH-DSA|X25519MLKEM768)\b", "—"),
]
EXT = {".py", ".js", ".mjs", ".ts", ".java", ".go", ".rs", ".yml", ".yaml", ".json", ".conf", ".properties", ".pem", ".env", ".toml"}
SKIP = {"node_modules", ".git", "target", "dist", ".next", "venv", ".venv"}


def scan(root: Path):
    found = []
    for f in sorted(root.rglob("*")):
        if not f.is_file() or any(s in f.parts for s in SKIP) or (f.suffix.lower() not in EXT and f.name != ".env"):
            continue
        text = f.read_text(encoding="utf-8", errors="ignore")
        for no, line in enumerate(text.splitlines(), 1):
            for level, name, rx, fix in RULES:
                if re.search(rx, line, re.I if level != "MED" else 0):
                    found.append((level, f.relative_to(root).as_posix(), no, name, fix))
        if "PRIVATE KEY-----" in text or "PUBLIC KEY-----" in text:
            found += key_sizes(f, root, text)
    return found


def key_sizes(f, root, text):
    out = []
    for block in re.findall(r"-----BEGIN [A-Z ]*KEY-----.+?-----END [A-Z ]*KEY-----", text, re.S):
        try:
            k = (serialization.load_pem_private_key(block.encode(), None) if "PRIVATE" in block
                 else serialization.load_pem_public_key(block.encode()))
        except Exception:
            continue
        if isinstance(k, (rsa.RSAPrivateKey, rsa.RSAPublicKey)):
            lvl = "HIGH" if k.key_size < 2048 else "MED"
            out.append((lvl, f.relative_to(root).as_posix(), 0, f"RSA-{k.key_size}", "< 2048 บิต เปลี่ยนทันที" if lvl == "HIGH" else "อยู่ในแผนย้าย PQC"))
        elif isinstance(k, (ec.EllipticCurvePrivateKey, ec.EllipticCurvePublicKey)):
            out.append(("INFO", f.relative_to(root).as_posix(), 0, f"EC {k.curve.name}", "อยู่ในแผนย้าย PQC"))
    return out


def make_demo(root: Path):
    weak = rsa.generate_private_key(public_exponent=65537, key_size=1024)
    (root / "keys").mkdir()
    (root / "keys/legacy.pem").write_bytes(weak.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    (root / "keys/api_pub.pem").write_bytes(rsa.generate_private_key(public_exponent=65537, key_size=3072).public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo))
    (root / "auth.py").write_text('import jwt, random\nTOKEN = str(random.getrandbits(64))\njwt.decode(t, PUB, algorithms=["RS256"])\n')
    (root / "legacy.js").write_text('const h = crypto.createHash("md5");\nconst c = crypto.createCipheriv("aes-128-ecb", k, null);\n')
    (root / "nginx.conf").write_text("ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;\n")


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--demo":
        tmp = tempfile.TemporaryDirectory()
        root = Path(tmp.name)
        make_demo(root)
    elif len(sys.argv) > 1:
        root = Path(sys.argv[1])
    else:
        sys.exit(__doc__)
    rows = scan(root)
    order = {"HIGH": 0, "MED": 1, "INFO": 2, "OK": 3}
    for level, path, no, name, fix in sorted(rows, key=lambda r: (order[r[0]], r[1], r[2])):
        loc = f"{path}:{no}" if no else path
        print(f"[{level:4}] {loc:22} {name:34} → {fix}")
    counts = {k: sum(r[0] == k for r in rows) for k in order}
    print("\nสรุป:", ", ".join(f"{k} {v}" for k, v in counts.items()))


if __name__ == "__main__":
    main()
