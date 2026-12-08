"""helper เล็ก ๆ สำหรับเช็คผลลัพธ์ในแต่ละบท"""


def check(label, actual, expected):
    assert actual == expected, f"{label}: ได้ {actual!r} แต่ควรได้ {expected!r}"
    print(f"  ✓ {label}: {actual!r}")
