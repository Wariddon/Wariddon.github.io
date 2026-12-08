# Cryptography: RSA, AI & Post-Quantum

ไฟล์ประกอบคอร์สใน Workspace (shelf "Cryptography: RSA, AI & Post-Quantum")
ต่อยอดจากวิดีโอ [AI เจาะ RSA ได้แล้วจริงไหม? | CodingGun](https://www.youtube.com/watch?v=UvYPZHTHr1A)
แต่ทุกหัวข้อมีโค้ดให้รันเองและเห็นผลจริง

> ตัวอย่าง RSA ที่เขียนเองด้วย `pow()` มีไว้เรียนคณิตศาสตร์เท่านั้น ของจริงให้ใช้ไลบรารี (`cryptography`, `node:crypto`)

## เตรียมเครื่อง

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
node --version   # ต้อง 24 ขึ้นไป (OpenSSL 3.5) สำหรับ 08_pqc.mjs
```

## ไฟล์

| ไฟล์ | เรื่อง |
| --- | --- |
| `01_symmetric.py` | AES-256-GCM, ตรวจจับการแก้ข้อมูล, ปัญหาแจกกุญแจ n(n-1)/2 |
| `02_toy_rsa.py` | RSA ด้วยมือ p=61, q=53 → n=3233, e=17, d=2753 ทั้งเข้ารหัสและเซ็น |
| `03_factoring.py` | วัดเวลาแยกตัวประกอบด้วย Pollard's rho แล้วประมาณการถึง 2048 บิต |
| `04_textbook_rsa.py` | RSA ไม่มี padding: ทายได้, แก้ได้, e=3 รากที่สาม → ทางแก้ OAEP / PSS |
| `05_weak_random.py` | token จาก `random` เดา seed ได้, ทำนาย Mersenne Twister, prime ซ้ำ → gcd |
| `06_jwt_rs256.py` | JWT RS256 และ alg confusion (HS256 ด้วย public key, alg=none) |
| `07_shor_classical.py` | จำลอง Shor: หา period แล้ว gcd ได้ตัวประกอบของ 15 และ 3233 |
| `08_pqc.mjs` | ML-KEM-768, hybrid X25519 + ML-KEM, ML-DSA-65, SLH-DSA เทียบขนาด/เวลา |
| `09_crypto_inventory.py` | สแกนโฟลเดอร์หา key, RSA ขนาดเล็ก, อัลกอริทึมเก่า (`--demo` สร้างตัวอย่างชั่วคราว) |

```powershell
python 02_toy_rsa.py
node 08_pqc.mjs
python 09_crypto_inventory.py --demo
python 09_crypto_inventory.py C:\path\to\your\repo
```

`09_crypto_inventory.py` ไม่พิมพ์เนื้อหา key ออกมา แสดงแค่ไฟล์ บรรทัด และประเภทที่เจอ
