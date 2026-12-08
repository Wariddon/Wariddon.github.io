# =============================================================
# 10 — Type hints: ช่วยคนอ่านและเครื่องมือ (mypy, pyright, IDE) แต่ Python ไม่บังคับตอนรัน
# =============================================================
from typing import Literal, Protocol, TypedDict, get_type_hints
from _check import check

# ---------- 1) พื้นฐาน ----------
def full_name(first: str, last: str | None = None) -> str:
    return f"{first} {last}" if last else first

check("hint ไม่บังคับตอนรัน: ส่ง int ก็รันผ่าน", full_name(123), 123)   # mypy ถึงจะเตือน
check("อ่าน hint ได้ตอนรัน", get_type_hints(full_name)["return"], str)

# ---------- 2) collection และ generic (3.12+ syntax) ----------
def first[T](items: list[T]) -> T | None:
    return items[0] if items else None

check("generic function", (first([3, 4]), first([])), (3, None))

type UserId = int                         # type alias (3.12+)
def load(uid: UserId) -> dict[str, int]:
    return {"id": uid}

check("type alias", load(7), {"id": 7})

# ---------- 3) Literal / TypedDict ----------
Status = Literal["pending", "approved", "rejected"]

class RequestRow(TypedDict):
    id: int
    status: Status

row: RequestRow = {"id": 1, "status": "approved"}
check("TypedDict เป็น dict ธรรมดาตอนรัน", type(row), dict)

# ---------- 4) Protocol = duck typing ที่ตรวจได้ (เหมือน interface ใน Go) 🎯 ----------
class Notifier(Protocol):
    def send(self, to: str, text: str) -> bool: ...

class EmailNotifier:                       # ไม่ต้องสืบทอด Notifier
    def send(self, to: str, text: str) -> bool:
        return "@" in to

class SmsNotifier:
    def send(self, to: str, text: str) -> bool:
        return to.isdigit()

def notify_all(channels: list[Notifier], to: str) -> list[bool]:
    return [c.send(to, "hi") for c in channels]

check("Protocol", notify_all([EmailNotifier(), SmsNotifier()], "a@b.co"), [True, False])

# ---------- 5) ตรวจตอนรันจริงต้องใช้ไลบรารี เช่น Pydantic (ใช้ใน FastAPI) ----------
# from pydantic import BaseModel
# class User(BaseModel):
#     id: int
# User(id="12")  → แปลงเป็น 12 ให้   User(id="x") → ValidationError
# ดูใช้งานจริงในบท 04-http/03_fastapi_basics.py

# รัน type checker:  python -m pip install mypy  แล้ว  mypy 01-basics/10_typing.py
