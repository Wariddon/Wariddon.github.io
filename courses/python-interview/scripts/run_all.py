"""รันทุกไฟล์ .py ในโฟลเดอร์ที่ระบุตามลำดับชื่อ แล้วสรุปว่าพังกี่ไฟล์
ใช้: python scripts/run_all.py                 (ค่าเริ่มต้น: 01–04)
     python scripts/run_all.py 02-data-structures
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
dirs = sys.argv[1:] or ["01-basics", "02-data-structures", "03-algorithms", "04-http"]
failed = []

for d in dirs:
    for f in sorted((ROOT / d).glob("*.py")):
        if f.name.startswith("_"):
            continue
        rel = f.relative_to(ROOT)
        print(f"\n━━━━━━━━ {rel} ━━━━━━━━", flush=True)
        r = subprocess.run([sys.executable, str(f)], cwd=ROOT)
        if r.returncode:
            failed.append(str(rel))

print(f"\n✗ {len(failed)} ไฟล์พัง: {failed}" if failed else "\n✓ ทุกไฟล์รันผ่าน")
sys.exit(1 if failed else 0)
