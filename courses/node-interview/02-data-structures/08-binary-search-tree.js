// =============================================================
// 08 — Tree & Binary Search Tree (BST) 🎯
// BST: ซ้าย < root < ขวา  → ค้นหา/เพิ่ม/ลบ O(log n) ถ้าต้นไม้สมดุล
//
//          8
//        /   \
//       3     10
//      / \      \
//     1   6      14
//        / \    /
//       4   7  13
// =============================================================
const { check } = require('./_assert');

class TreeNode {
  constructor(value) { this.value = value; this.left = null; this.right = null; }
}

class BST {
  root = null;
  size = 0;

  insert(value) {
    const node = new TreeNode(value);
    this.size++;
    if (!this.root) { this.root = node; return this; }
    let cur = this.root;
    while (true) {
      if (value < cur.value) {
        if (!cur.left) { cur.left = node; break; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = node; break; }
        cur = cur.right;
      }
    }
    return this;
  }

  has(value) {
    let cur = this.root;
    while (cur) {
      if (value === cur.value) return true;
      cur = value < cur.value ? cur.left : cur.right;
    }
    return false;
  }

  min(node = this.root) { while (node?.left) node = node.left; return node?.value; }
  max(node = this.root) { while (node?.right) node = node.right; return node?.value; }

  // ลบ node มี 3 กรณี 🎯: ไม่มีลูก / มีลูก 1 / มีลูก 2 (ใช้ตัวที่น้อยสุดของฝั่งขวามาแทน)
  remove(value) {
    const removeNode = (node, v) => {
      if (!node) return null;
      if (v < node.value) node.left = removeNode(node.left, v);
      else if (v > node.value) node.right = removeNode(node.right, v);
      else {
        if (!node.left) return node.right;
        if (!node.right) return node.left;
        const successor = this.min(node.right);
        node.value = successor;
        node.right = removeNode(node.right, successor);
      }
      return node;
    };
    this.root = removeNode(this.root, value);
    this.size--;
    return this;
  }

  // ---------- Traversal (DFS 3 แบบ + BFS) 🎯🎯 ----------
  inOrder(node = this.root, out = []) {      // ซ้าย → root → ขวา  = ได้ค่าเรียงจากน้อยไปมาก
    if (node) { this.inOrder(node.left, out); out.push(node.value); this.inOrder(node.right, out); }
    return out;
  }
  preOrder(node = this.root, out = []) {     // root → ซ้าย → ขวา  = ใช้ copy/serialize tree
    if (node) { out.push(node.value); this.preOrder(node.left, out); this.preOrder(node.right, out); }
    return out;
  }
  postOrder(node = this.root, out = []) {    // ซ้าย → ขวา → root  = ใช้ลบ tree / คำนวณจากลูกขึ้นไป
    if (node) { this.postOrder(node.left, out); this.postOrder(node.right, out); out.push(node.value); }
    return out;
  }
  levelOrder() {                              // BFS ใช้ queue — ทีละชั้น
    const levels = [];
    let queue = this.root ? [this.root] : [];
    while (queue.length) {
      levels.push(queue.map((n) => n.value));
      queue = queue.flatMap((n) => [n.left, n.right].filter(Boolean));
    }
    return levels;
  }

  // in-order แบบไม่ใช้ recursion (ใช้ stack) — ถามบ่อยเหมือนกัน
  inOrderIterative() {
    const out = [], st = [];
    let cur = this.root;
    while (cur || st.length) {
      while (cur) { st.push(cur); cur = cur.left; }
      cur = st.pop();
      out.push(cur.value);
      cur = cur.right;
    }
    return out;
  }

  height(node = this.root) {
    return node ? 1 + Math.max(this.height(node.left), this.height(node.right)) : 0;
  }

  isBalanced(node = this.root) {
    if (!node) return true;
    return Math.abs(this.height(node.left) - this.height(node.right)) <= 1
      && this.isBalanced(node.left) && this.isBalanced(node.right);
  }
}

console.log('BST');
const t = new BST();
[8, 3, 10, 1, 6, 14, 4, 7, 13].forEach((v) => t.insert(v));
check('inOrder (sorted)', t.inOrder(), [1, 3, 4, 6, 7, 8, 10, 13, 14]);
check('inOrderIterative', t.inOrderIterative(), [1, 3, 4, 6, 7, 8, 10, 13, 14]);
check('preOrder', t.preOrder(), [8, 3, 1, 6, 4, 7, 10, 14, 13]);
check('postOrder', t.postOrder(), [1, 4, 7, 6, 3, 13, 14, 10, 8]);
check('levelOrder (BFS)', t.levelOrder(), [[8], [3, 10], [1, 6, 14], [4, 7, 13]]);
check('has / min / max / height', [t.has(6), t.has(99), t.min(), t.max(), t.height()], [true, false, 1, 14, 4]);
t.remove(3); // node มีลูก 2 ตัว
check('remove(3)', t.inOrder(), [1, 4, 6, 7, 8, 10, 13, 14]);
check('isBalanced', t.isBalanced(), false);

// 🎯 BST เบี้ยว: ใส่ข้อมูลเรียงแล้ว → กลายเป็น linked list → O(n)
const skewed = new BST();
[1, 2, 3, 4, 5].forEach((v) => skewed.insert(v));
check('skewed height = n', skewed.height(), 5);
// แก้ด้วย self-balancing tree: AVL, Red-Black Tree (ใช้ใน Java TreeMap, DB index ใช้ B-Tree/B+Tree)

// =============================================================
// โจทย์ Tree
// =============================================================
console.log('\nTree problems');
const fromArr = (arr) => { const b = new BST(); arr.forEach((v) => b.insert(v)); return b.root; };

// Max depth (recursive 1 บรรทัด)
const maxDepth = (n) => (n ? 1 + Math.max(maxDepth(n.left), maxDepth(n.right)) : 0);
check('maxDepth', maxDepth(fromArr([5, 3, 8, 1])), 3);

// Invert binary tree (mirror)
function invert(n) {
  if (!n) return null;
  [n.left, n.right] = [invert(n.right), invert(n.left)];
  return n;
}
const inv = new BST(); inv.root = invert(fromArr([4, 2, 7, 1, 3, 6, 9]));
check('invert → inOrder กลับด้าน', inv.inOrder(), [9, 7, 6, 4, 3, 2, 1]);

// Validate BST 🎯 (ต้องส่งช่วง min/max ลงไป ไม่ใช่แค่เทียบกับลูก)
function isValidBST(n, lo = -Infinity, hi = Infinity) {
  if (!n) return true;
  if (n.value <= lo || n.value >= hi) return false;
  return isValidBST(n.left, lo, n.value) && isValidBST(n.right, n.value, hi);
}
const bad = new TreeNode(5); bad.left = new TreeNode(1); bad.right = new TreeNode(4); bad.right.left = new TreeNode(3);
check('isValidBST', [isValidBST(fromArr([5, 3, 8])), isValidBST(bad)], [true, false]);

// Lowest Common Ancestor ใน BST
function lca(n, p, q) {
  while (n) {
    if (p < n.value && q < n.value) n = n.left;
    else if (p > n.value && q > n.value) n = n.right;
    else return n.value;
  }
}
check('lca(4,7) / lca(4,14)', [lca(fromArr([8, 3, 10, 1, 6, 14, 4, 7]), 4, 7), lca(fromArr([8, 3, 10, 1, 6, 14, 4, 7]), 4, 14)], [6, 8]);

// Kth smallest (in-order แล้วหยุดที่ตัวที่ k)
function kthSmallest(root, k) {
  const st = [];
  let cur = root;
  while (cur || st.length) {
    while (cur) { st.push(cur); cur = cur.left; }
    cur = st.pop();
    if (--k === 0) return cur.value;
    cur = cur.right;
  }
}
check('kthSmallest k=3', kthSmallest(fromArr([5, 3, 6, 2, 4, 1]), 3), 3);

// Path sum: มีเส้นทางจาก root ถึง leaf ที่รวมได้ target ไหม
function hasPathSum(n, target) {
  if (!n) return false;
  if (!n.left && !n.right) return n.value === target;
  return hasPathSum(n.left, target - n.value) || hasPathSum(n.right, target - n.value);
}
check('hasPathSum 8→3→6→7 = 24', hasPathSum(fromArr([8, 3, 10, 1, 6, 14, 4, 7]), 24), true);
