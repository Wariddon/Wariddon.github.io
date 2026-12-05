// =============================================================
// 03 — Searching: Linear & Binary Search 🎯
// =============================================================
const { check } = require('../02-data-structures/_assert');

// Linear O(n) — ใช้ได้กับทุก array
const linearSearch = (a, t) => { for (let i = 0; i < a.length; i++) if (a[i] === t) return i; return -1; };

// Binary O(log n) — ต้องเรียงแล้วเท่านั้น! แบ่งครึ่งทุกครั้ง (1 ล้านตัว ≈ 20 ครั้ง)
function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1); // กัน overflow (สำคัญในภาษาอื่น)
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function binarySearchRecursive(a, t, lo = 0, hi = a.length - 1) {
  if (lo > hi) return -1;
  const mid = (lo + hi) >> 1;
  if (a[mid] === t) return mid;
  return a[mid] < t ? binarySearchRecursive(a, t, mid + 1, hi) : binarySearchRecursive(a, t, lo, mid - 1);
}

const sorted = [1, 3, 5, 7, 9, 11, 13];
check('linear', linearSearch(sorted, 9), 4);
check('binary', [binarySearch(sorted, 9), binarySearch(sorted, 4)], [4, -1]);
check('binary recursive', binarySearchRecursive(sorted, 13), 6);

// ---------- Variations 🎯 ----------
// Lower bound: index แรกที่ >= target (ใช้หาตำแหน่งแทรก)
function lowerBound(a, t) {
  let lo = 0, hi = a.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; a[mid] < t ? (lo = mid + 1) : (hi = mid); }
  return lo;
}
check('lowerBound / search insert position', [lowerBound([1, 3, 5, 6], 5), lowerBound([1, 3, 5, 6], 2), lowerBound([1, 3, 5, 6], 7)], [2, 1, 4]);

// First & last position of target
function searchRange(a, t) {
  const first = lowerBound(a, t);
  if (a[first] !== t) return [-1, -1];
  return [first, lowerBound(a, t + 1) - 1];
}
check('searchRange 8', searchRange([5, 7, 7, 8, 8, 10], 8), [3, 4]);

// Search in rotated sorted array [4,5,6,7,0,1,2]
function searchRotated(a, t) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === t) return mid;
    if (a[lo] <= a[mid]) { // ฝั่งซ้ายเรียงอยู่
      if (a[lo] <= t && t < a[mid]) hi = mid - 1; else lo = mid + 1;
    } else {               // ฝั่งขวาเรียงอยู่
      if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;
    }
  }
  return -1;
}
check('searchRotated 0', searchRotated([4, 5, 6, 7, 0, 1, 2], 0), 4);

// Binary search on answer: หา sqrt แบบปัดลง
function mySqrt(x) {
  let lo = 0, hi = x;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); mid * mid <= x ? (lo = mid) : (hi = mid - 1); }
  return lo;
}
check('mySqrt(8)', mySqrt(8), 2);

// Find peak element
function findPeak(a) {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; a[mid] < a[mid + 1] ? (lo = mid + 1) : (hi = mid); }
  return lo;
}
check('findPeak', findPeak([1, 2, 3, 1]), 2);
