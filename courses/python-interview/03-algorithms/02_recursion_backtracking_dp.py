# =============================================================
# 02 — Recursion, Backtracking, Dynamic Programming
# =============================================================
from functools import cache
from _check import check

# ---------- 1) Recursion: base case + ปัญหาที่เล็กลง ----------
def power(x, n):                       # O(log n) แบบ fast exponentiation
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)

check("power", power(2, 30), 2**30)

# ---------- 2) Backtracking: ลอง → ไปต่อ → ถอยกลับ ----------
def subsets(nums):
    out, path = [], []
    def go(i):
        if i == len(nums):
            out.append(path[:])
            return
        path.append(nums[i]); go(i + 1); path.pop()     # เลือก
        go(i + 1)                                       # ไม่เลือก
    go(0)
    return out

check("subsets", subsets([1, 2, 3]), [[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []])

def permutations(nums):
    out = []
    def go(path, remaining):
        if not remaining:
            out.append(path)
            return
        for i, x in enumerate(remaining):
            go(path + [x], remaining[:i] + remaining[i + 1:])
    go([], nums)
    return out

check("permutations", len(permutations([1, 2, 3, 4])), 24)

def combination_sum(candidates, target):
    out = []
    def go(start, path, remain):
        if remain == 0:
            out.append(path)
            return
        for i in range(start, len(candidates)):
            if candidates[i] <= remain:
                go(i, path + [candidates[i]], remain - candidates[i])   # ใช้ตัวเดิมซ้ำได้
    go(0, [], target)
    return out

check("combination_sum", combination_sum([2, 3, 6, 7], 7), [[2, 2, 3], [7]])

def solve_n_queens(n):
    cols, d1, d2, count = set(), set(), set(), 0
    def place(r):
        nonlocal count
        if r == n:
            count += 1
            return
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue                          # ตัดกิ่งที่ไม่มีทางถูก (pruning)
            cols.add(c); d1.add(r - c); d2.add(r + c)
            place(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
    place(0)
    return count

check("8 queens มี 92 คำตอบ", solve_n_queens(8), 92)

# ---------- 3) DP = recursion + จำคำตอบย่อย 🎯🎯 ----------
# top-down (memo) ใช้ @cache
@cache
def climb(n):                         # ขึ้นบันได n ขั้น ทีละ 1 หรือ 2 ได้กี่วิธี
    return 1 if n <= 1 else climb(n - 1) + climb(n - 2)

check("climb stairs", climb(40), 165580141)

# bottom-up (ตาราง) — ไม่ติด RecursionError
def coin_change(coins, amount):       # เหรียญน้อยสุดที่รวมได้ amount
    INF = float("inf")
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] != INF else -1

check("coin_change", (coin_change([1, 5, 10, 25], 63), coin_change([2], 3)), (6, -1))

def house_robber(nums):               # เลือกบ้านที่ไม่ติดกันให้ได้เงินมากสุด
    take, skip = 0, 0
    for x in nums:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)

check("house_robber", house_robber([2, 7, 9, 3, 1]), 12)

def lis(nums):                        # longest increasing subsequence O(n²)
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)

check("lis", lis([10, 9, 2, 5, 3, 7, 101, 18]), 4)

def edit_distance(a, b):              # 2D DP: แก้ a ให้เป็น b ด้วยการ เพิ่ม/ลบ/แทน กี่ครั้ง
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) + 1):
        dp[i][0] = i
    for j in range(len(b) + 1):
        dp[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[-1][-1]

check("edit_distance", edit_distance("kitten", "sitting"), 3)

def knapsack(items, capacity):        # 0/1 knapsack: (น้ำหนัก, มูลค่า)
    dp = [0] * (capacity + 1)
    for w, v in items:
        for c in range(capacity, w - 1, -1):    # วนถอยหลังเพื่อใช้ของแต่ละชิ้นครั้งเดียว
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[capacity]

check("knapsack", knapsack([(1, 1), (3, 4), (4, 5), (5, 7)], 7), 9)
