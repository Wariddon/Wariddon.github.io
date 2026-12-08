# =============================================================
# 12 — Standard library ที่ใช้ทุกวัน: pathlib, datetime, logging, csv, hashlib/secrets, subprocess
# =============================================================
import csv
import hashlib
import hmac
import io
import logging
import os
import secrets
import subprocess
import sys
import tempfile
from datetime import UTC, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
from _check import check

# ---------- 1) pathlib: จัดการ path ข้ามระบบ ----------
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    report = root / "reports" / "2026-12.txt"     # ต่อ path ด้วย /
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text("สรุปยอด\n", encoding="utf-8")   # ระบุ encoding เสมอบน Windows
    check("read_text", report.read_text(encoding="utf-8"), "สรุปยอด\n")
    check("ส่วนประกอบ", (report.name, report.stem, report.suffix), ("2026-12.txt", "2026-12", ".txt"))
    check("glob", [p.name for p in root.rglob("*.txt")], ["2026-12.txt"])

# ---------- 2) ตัวแปรแวดล้อม (config/secret) ----------
check("getenv พร้อม default", os.getenv("APP_ENV_NOT_SET", "dev"), "dev")

# ---------- 3) datetime + timezone 🎯 ----------
# เก็บเวลาเป็น UTC เสมอ แปลงเป็นเวลาไทยตอนแสดงผล
# Windows ไม่มีฐานข้อมูล timezone ในเครื่อง ต้อง pip install tzdata (อยู่ใน requirements.txt แล้ว)
try:
    bkk = ZoneInfo("Asia/Bangkok")
except Exception:                       # ZoneInfoNotFoundError: ยังไม่ได้ลง tzdata
    from datetime import timezone
    bkk = timezone(timedelta(hours=7), "ICT")   # ไทยไม่มี daylight saving จึงใช้ offset คงที่แทนได้
utc_time = datetime(2026, 12, 8, 3, 0, tzinfo=UTC)
check("แปลงเป็นเวลาไทย", utc_time.astimezone(bkk).strftime("%Y-%m-%d %H:%M"), "2026-12-08 10:00")
check("ISO 8601", utc_time.isoformat(), "2026-12-08T03:00:00+00:00")
check("parse ISO", datetime.fromisoformat("2026-12-08T10:00:00+07:00") == utc_time, True)
check("timedelta", (utc_time + timedelta(days=30)).date().isoformat(), "2027-01-07")
check("ปี พ.ศ.", utc_time.astimezone(bkk).year + 543, 2569)

# ---------- 4) logging (แทน print ในงานจริง) ----------
stream = io.StringIO()
logger = logging.getLogger("orders")
handler = logging.StreamHandler(stream)
handler.setFormatter(logging.Formatter("%(levelname)s %(name)s: %(message)s"))
logger.addHandler(handler)
logger.setLevel(logging.INFO)
logger.debug("ไม่แสดงเพราะต่ำกว่า INFO")
logger.info("order %s created", 42)           # ส่ง argument แยก ไม่ต่อ string เอง
check("logging", stream.getvalue(), "INFO orders: order 42 created\n")

# ---------- 5) csv ----------
buf = io.StringIO()
writer = csv.DictWriter(buf, fieldnames=["name", "note"])
writer.writeheader()
writer.writerow({"name": "ann", "note": 'มี "คำพูด", และจุลภาค'})
rows = list(csv.DictReader(io.StringIO(buf.getvalue())))
check("csv จัดการ quote ให้", rows[0]["note"], 'มี "คำพูด", และจุลภาค')

# ---------- 6) hashing และ random ที่ปลอดภัย 🎯 ----------
token = secrets.token_urlsafe(16)                 # ใช้ secrets ไม่ใช่ random สำหรับ token
check("token ยาวพอ", len(token) >= 21, True)

def hash_password(password: str, salt: bytes | None = None) -> tuple[bytes, bytes]:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return salt, digest

def verify_password(password: str, salt: bytes, digest: bytes) -> bool:
    _, candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, digest)   # เทียบแบบเวลาคงที่ กัน timing attack

salt, digest = hash_password("s3cret")
check("verify ถูก", verify_password("s3cret", salt, digest), True)
check("verify ผิด", verify_password("wrong", salt, digest), False)
check("sha256 ใช้ทำ checksum ไม่ใช่เก็บรหัสผ่าน", hashlib.sha256(b"abc").hexdigest()[:8], "ba7816bf")

# ---------- 7) subprocess: เรียกโปรแกรมอื่น ----------
result = subprocess.run([sys.executable, "-c", "print(6*7)"], capture_output=True, text=True, check=True)
check("subprocess", result.stdout.strip(), "42")
# ส่ง list ของ argument เสมอ อย่าใช้ shell=True กับข้อความจากผู้ใช้ (command injection)
