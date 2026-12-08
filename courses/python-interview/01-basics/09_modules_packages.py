# =============================================================
# 09 — module, package, import, __name__, venv
# =============================================================
import importlib
import sys
from _check import check

# ---------- 1) module = ไฟล์ .py หนึ่งไฟล์ / package = โฟลเดอร์ที่มี __init__.py ----------
from _lib import mathx                 # import ทั้ง module
from _lib.mathx import clamp           # import เฉพาะชื่อ
from _lib import pricing as pr         # ตั้งชื่อย่อ

check("ใช้ function จาก module", mathx.mean([1, 2, 3]), 2)
check("from ... import", clamp(15, 0, 10), 10)
check("relative import ภายใน package", pr.with_vat(100), 107.0)
check("__all__ กำหนดว่า import * ได้อะไร", sorted(mathx.__all__), ["clamp", "mean"])

# ---------- 2) module ถูกโหลดครั้งเดียวแล้ว cache ไว้ใน sys.modules 🎯 ----------
check("อยู่ใน sys.modules", "_lib.mathx" in sys.modules, True)
again = importlib.import_module("_lib.mathx")
check("import ซ้ำได้ตัวเดิม", again is mathx, True)
check("โค้ดระดับบนของ module รันครั้งเดียว", mathx.LOADED_TIMES, 1)

# ---------- 3) if __name__ == "__main__" 🎯 ----------
# ตอนรัน "python file.py" → __name__ == "__main__"
# ตอนถูก import         → __name__ == ชื่อ module เช่น "_lib.mathx"
check("ชื่อตอนถูก import", mathx.__name__, "_lib.mathx")
check("ชื่อไฟล์ที่รันอยู่", __name__, "__main__")

# ---------- 4) Python หา module จากไหน ----------
# sys.path[0] = โฟลเดอร์ของไฟล์ที่รัน → จึง import _lib และ _check ได้
# ระวัง: ตั้งชื่อไฟล์ชนกับ stdlib เช่น json.py, random.py จะ import ผิดตัว
check("sys.path[0] คือโฟลเดอร์นี้", sys.path[0].replace("\\", "/").endswith("01-basics"), True)

# ---------- 5) circular import ----------
# a.py import b และ b.py import a ที่ระดับบนสุด → ได้ module ที่โหลดไม่ครบ (AttributeError)
# แก้: ย้ายของที่ใช้ร่วมไป module ที่สาม, หรือ import ภายใน function, หรือใช้ import module แทน from-import

# ---------- 6) venv และ dependency (ดู 00-setup) ----------
check("อยู่ใน venv หรือไม่ (prefix ต่างจาก base_prefix)", isinstance(sys.prefix != sys.base_prefix, bool), True)
