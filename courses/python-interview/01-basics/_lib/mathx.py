"""module ตัวอย่าง: ฟังก์ชันคณิตศาสตร์เล็ก ๆ"""

__all__ = ["mean", "clamp"]

LOADED_TIMES = 0
LOADED_TIMES += 1          # โค้ดระดับบนรันตอน import ครั้งแรกเท่านั้น


def mean(nums):
    return sum(nums) / len(nums)


def clamp(x, low, high):
    return max(low, min(x, high))


def _private_helper():     # ขึ้นต้นด้วย _ = ใช้ภายใน
    return "internal"


if __name__ == "__main__":  # รันตรง ๆ: python -m _lib.mathx
    print(mean([1, 2, 3]))
