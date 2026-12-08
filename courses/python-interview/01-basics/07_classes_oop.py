# =============================================================
# 07 — Class, dunder method, property, dataclass, inheritance, ABC
# =============================================================
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from _check import check

# ---------- 1) class พื้นฐาน + กับดัก class attribute 🎯 ----------
class Cart:
    tax_rate = 0.07              # class attribute: ทุก instance แชร์กัน (ใช้กับค่าคงที่)
    # items = []                 # ❌ ถ้าเป็น list ทุก Cart จะใช้ list เดียวกัน

    def __init__(self, owner):
        self.owner = owner       # instance attribute: ของใครของมัน
        self.items = []

    def add(self, name, price):
        self.items.append((name, price))
        return self              # คืน self เพื่อเรียกต่อกันได้

    @property
    def total(self):             # เรียกเหมือน attribute: cart.total
        return round(sum(p for _, p in self.items) * (1 + self.tax_rate), 2)

    def __len__(self):
        return len(self.items)

    def __repr__(self):          # ที่เห็นตอน debug / print ใน list
        return f"Cart({self.owner!r}, {len(self)} items)"

c = Cart("ann").add("latte", 100).add("tea", 60)
check("property", c.total, 171.2)
check("__len__", len(c), 2)
check("__repr__", repr(c), "Cart('ann', 2 items)")

# ---------- 2) property มี setter สำหรับตรวจค่า ----------
class Account:
    def __init__(self, balance=0):
        self._balance = balance          # _ = "ภายใน อย่าแตะ" (ตกลงกันเอง)
        self.__pin = "1234"              # __ = name mangling → _Account__pin

    @property
    def balance(self):
        return self._balance

    @balance.setter
    def balance(self, value):
        if value < 0:
            raise ValueError("balance cannot be negative")
        self._balance = value

acc = Account()
acc.balance = 50
try:
    acc.balance = -1
except ValueError:
    check("setter ตรวจค่า", acc.balance, 50)
check("name mangling", hasattr(acc, "__pin"), False)

# ---------- 3) dataclass: ไม่ต้องเขียน __init__/__repr__/__eq__ เอง 🎯 ----------
@dataclass(frozen=True, order=True)
class Money:
    amount: int                   # เก็บเป็นสตางค์
    currency: str = "THB"

    def __add__(self, other):
        if self.currency != other.currency:
            raise ValueError("currency mismatch")
        return Money(self.amount + other.amount, self.currency)

check("dataclass __eq__", Money(100) == Money(100), True)
check("operator overloading", Money(100) + Money(50), Money(150))
check("order=True ทำให้เรียงได้", sorted([Money(3), Money(1)])[0], Money(1))
check("frozen = hash ได้ ใช้เป็น key", {Money(1): "x"}[Money(1)], "x")

@dataclass
class Order:
    id: int
    lines: list[str] = field(default_factory=list)   # ห้ามใช้ = [] (กับดักเดียวกับ default arg)

check("default_factory แยกกัน", Order(1).lines is not Order(2).lines, True)

# ---------- 4) inheritance, super(), ABC ----------
class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

    def describe(self):
        return f"{type(self).__name__} area={self.area():.1f}"

class Rect(Shape):
    def __init__(self, w, h):
        self.w, self.h = w, h
    def area(self):
        return self.w * self.h

class Square(Rect):
    def __init__(self, side):
        super().__init__(side, side)     # เรียก __init__ ของแม่

try:
    Shape()
except TypeError:
    check("ABC สร้างตรง ๆ ไม่ได้", "TypeError", "TypeError")
check("polymorphism", [s.describe() for s in [Rect(2, 3), Square(2)]], ["Rect area=6.0", "Square area=4.0"])
check("isinstance ตามสายแม่", isinstance(Square(1), Shape), True)

# ---------- 5) MRO: ลำดับค้นหา method เมื่อมีหลายแม่ ----------
class A:
    def who(self): return "A"
class B(A):
    def who(self): return "B>" + super().who()
class C(A):
    def who(self): return "C>" + super().who()
class D(B, C):
    pass

check("MRO", [k.__name__ for k in D.__mro__], ["D", "B", "C", "A", "object"])
check("super() เดินตาม MRO", D().who(), "B>C>A")

# ---------- 6) classmethod / staticmethod ----------
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius

    @classmethod
    def from_fahrenheit(cls, f):         # constructor ทางเลือก
        return cls((f - 32) * 5 / 9)

    @staticmethod
    def is_valid(c):                     # ไม่ใช้ self/cls แค่จัดกลุ่มไว้ใน class
        return c >= -273.15

check("classmethod", Temperature.from_fahrenheit(212).celsius, 100.0)
check("staticmethod", Temperature.is_valid(-300), False)
