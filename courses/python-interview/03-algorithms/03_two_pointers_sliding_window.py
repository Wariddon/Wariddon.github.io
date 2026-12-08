# =============================================================
# 03 — Two pointers และ Sliding window: ลด O(n²) เหลือ O(n)
# =============================================================
from collections import Counter
from _check import check

# ---------- Two pointers ----------
def is_palindrome(s):
    s = [c.lower() for c in s if c.isalnum()]
    i, j = 0, len(s) - 1
    while i < j:
        if s[i] != s[j]:
            return False
        i, j = i + 1, j - 1
    return True

check("palindrome", (is_palindrome("A man, a plan, a canal: Panama"), is_palindrome("race a car")), (True, False))

def two_sum_sorted(nums, target):            # array เรียงแล้ว → ไม่ต้องใช้ dict
    i, j = 0, len(nums) - 1
    while i < j:
        s = nums[i] + nums[j]
        if s == target:
            return [i, j]
        if s < target:
            i += 1
        else:
            j -= 1
    return None

check("two_sum_sorted", two_sum_sorted([1, 3, 4, 6, 9], 10), [0, 4])

def three_sum(nums):                          # 🎯 หา 3 ตัวที่รวมได้ 0 ไม่ซ้ำ
    nums = sorted(nums)
    out = []
    for k in range(len(nums) - 2):
        if k and nums[k] == nums[k - 1]:
            continue
        i, j = k + 1, len(nums) - 1
        while i < j:
            s = nums[k] + nums[i] + nums[j]
            if s < 0:
                i += 1
            elif s > 0:
                j -= 1
            else:
                out.append([nums[k], nums[i], nums[j]])
                i += 1
                while i < j and nums[i] == nums[i - 1]:
                    i += 1
    return out

check("three_sum", three_sum([-1, 0, 1, 2, -1, -4]), [[-1, -1, 2], [-1, 0, 1]])

def max_area(heights):                        # container with most water
    i, j, best = 0, len(heights) - 1, 0
    while i < j:
        best = max(best, (j - i) * min(heights[i], heights[j]))
        if heights[i] < heights[j]:
            i += 1
        else:
            j -= 1
    return best

check("max_area", max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]), 49)

def remove_duplicates(nums):                  # in-place ใน array เรียงแล้ว คืนความยาวใหม่
    write = 0
    for x in nums:
        if write == 0 or x != nums[write - 1]:
            nums[write] = x
            write += 1
    return write, nums[:write]

check("remove_duplicates", remove_duplicates([0, 0, 1, 1, 1, 2, 3, 3]), (4, [0, 1, 2, 3]))

# ---------- Sliding window ----------
def max_sum_k(nums, k):                       # หน้าต่างขนาดคงที่
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]       # เพิ่มตัวใหม่ ลบตัวที่หลุด
        best = max(best, window)
    return best

check("max_sum_k", max_sum_k([2, 1, 5, 1, 3, 2], 3), 9)

def longest_unique_substring(s):              # 🎯🎯 หน้าต่างยืดหด
    last, start, best = {}, 0, 0
    for i, ch in enumerate(s):
        if ch in last and last[ch] >= start:
            start = last[ch] + 1              # เลื่อนขอบซ้ายข้ามตัวซ้ำ
        last[ch] = i
        best = max(best, i - start + 1)
    return best

check("longest_unique_substring", [longest_unique_substring(s) for s in ["abcabcbb", "bbbbb", "pwwkew", ""]], [3, 1, 3, 0])

def min_subarray_len(target, nums):           # ช่วงสั้นสุดที่ผลรวม >= target
    left = total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best

check("min_subarray_len", min_subarray_len(7, [2, 3, 1, 2, 4, 3]), 2)

def min_window(s, t):                         # ช่วงสั้นสุดใน s ที่มีทุกตัวของ t
    need = Counter(t)
    missing = len(t)
    left = 0
    best = (0, float("inf"))
    for right, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        while missing == 0:
            if right - left < best[1] - best[0]:
                best = (left, right)
            need[s[left]] += 1
            if need[s[left]] > 0:
                missing += 1
            left += 1
    return "" if best[1] == float("inf") else s[best[0]:best[1] + 1]

check("min_window", min_window("ADOBECODEBANC", "ABC"), "BANC")

def find_anagrams(s, p):                      # ตำแหน่งที่เป็น anagram ของ p
    need, window, out = Counter(p), Counter(), []
    for i, ch in enumerate(s):
        window[ch] += 1
        if i >= len(p):
            old = s[i - len(p)]
            window[old] -= 1
            if window[old] == 0:
                del window[old]
        if window == need:
            out.append(i - len(p) + 1)
    return out

check("find_anagrams", find_anagrams("cbaebabacd", "abc"), [0, 6])
