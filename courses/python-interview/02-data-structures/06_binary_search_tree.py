# =============================================================
# 06 — Binary tree / Binary Search Tree + traversal
# =============================================================
from __future__ import annotations
from collections import deque
from dataclasses import dataclass
from _check import check

@dataclass
class TreeNode:
    val: int
    left: TreeNode | None = None
    right: TreeNode | None = None

class BST:
    def __init__(self):
        self.root = None

    def insert(self, val):                  # เฉลี่ย O(log n), แย่สุด O(n) ถ้าใส่เรียงลำดับ
        if not self.root:
            self.root = TreeNode(val)
            return
        cur = self.root
        while True:
            if val < cur.val:
                if not cur.left:
                    cur.left = TreeNode(val)
                    return
                cur = cur.left
            else:
                if not cur.right:
                    cur.right = TreeNode(val)
                    return
                cur = cur.right

    def contains(self, val):
        cur = self.root
        while cur:
            if val == cur.val:
                return True
            cur = cur.left if val < cur.val else cur.right
        return False

    def delete(self, val):
        def _delete(node, val):
            if not node:
                return None
            if val < node.val:
                node.left = _delete(node.left, val)
            elif val > node.val:
                node.right = _delete(node.right, val)
            else:
                if not node.left:
                    return node.right
                if not node.right:
                    return node.left
                succ = node.right                     # ตัวที่เล็กที่สุดทางขวา
                while succ.left:
                    succ = succ.left
                node.val = succ.val
                node.right = _delete(node.right, succ.val)
            return node
        self.root = _delete(self.root, val)

tree = BST()
for v in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    tree.insert(v)

# ---------- traversal 🎯 ----------
def inorder(n):                 # ซ้าย ราก ขวา → BST ได้ค่าเรียงจากน้อยไปมาก
    return inorder(n.left) + [n.val] + inorder(n.right) if n else []

def preorder(n):                # ราก ซ้าย ขวา → ใช้คัดลอก/serialize ต้นไม้
    return [n.val] + preorder(n.left) + preorder(n.right) if n else []

def postorder(n):               # ซ้าย ขวา ราก → ใช้ลบ/คำนวณจากลูกขึ้นไป
    return postorder(n.left) + postorder(n.right) + [n.val] if n else []

def level_order(root):          # BFS ทีละชั้น
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            n = q.popleft()
            level.append(n.val)
            q.extend(c for c in (n.left, n.right) if c)
        out.append(level)
    return out

check("inorder เรียงแล้ว", inorder(tree.root), [1, 3, 4, 6, 7, 8, 10, 13, 14])
check("preorder", preorder(tree.root), [8, 3, 1, 6, 4, 7, 10, 14, 13])
check("postorder", postorder(tree.root), [1, 4, 7, 6, 3, 13, 14, 10, 8])
check("level_order", level_order(tree.root), [[8], [3, 10], [1, 6, 14], [4, 7, 13]])
check("contains", (tree.contains(7), tree.contains(5)), (True, False))
tree.delete(3)                  # ลบ node ที่มีลูก 2 ข้าง
check("delete", inorder(tree.root), [1, 4, 6, 7, 8, 10, 13, 14])

# ---------- โจทย์ 1: ความลึกสูงสุด ----------
def max_depth(n):
    return 1 + max(max_depth(n.left), max_depth(n.right)) if n else 0

check("max_depth", max_depth(tree.root), 4)

# ---------- โจทย์ 2: เป็น BST ที่ถูกต้องไหม 🎯 ----------
def is_valid_bst(n, low=float("-inf"), high=float("inf")):
    if not n:
        return True
    if not low < n.val < high:          # ต้องเทียบกับช่วงของบรรพบุรุษ ไม่ใช่แค่พ่อ
        return False
    return is_valid_bst(n.left, low, n.val) and is_valid_bst(n.right, n.val, high)

bad = TreeNode(5, TreeNode(1), TreeNode(6, TreeNode(4), TreeNode(7)))   # 4 อยู่ขวาของ 5
check("is_valid_bst", (is_valid_bst(tree.root), is_valid_bst(bad)), (True, False))

# ---------- โจทย์ 3: Lowest common ancestor ใน BST ----------
def lca(root, p, q):
    while root:
        if p < root.val and q < root.val:
            root = root.left
        elif p > root.val and q > root.val:
            root = root.right
        else:
            return root.val

check("lca", (lca(tree.root, 1, 7), lca(tree.root, 13, 14)), (4, 14))

# ---------- โจทย์ 4: Invert tree ----------
def invert(n):
    if n:
        n.left, n.right = invert(n.right), invert(n.left)
    return n

check("invert", inorder(invert(TreeNode(2, TreeNode(1), TreeNode(3)))), [3, 2, 1])

# ---------- โจทย์ 5: ค่าที่เล็กเป็นอันดับ k (inorder แบบ iterative) ----------
def kth_smallest(root, k):
    stack, cur = [], root
    while stack or cur:
        while cur:
            stack.append(cur)
            cur = cur.left
        cur = stack.pop()
        k -= 1
        if k == 0:
            return cur.val
        cur = cur.right

fresh = BST()
for v in [5, 3, 6, 2, 4, 1]:
    fresh.insert(v)
check("kth_smallest", kth_smallest(fresh.root, 3), 3)
