// =============================================================
// 02 — Sorting Algorithms 🎯
// | Algorithm      | Best      | Average   | Worst     | Space    | Stable |
// | Bubble         | O(n)      | O(n²)     | O(n²)     | O(1)     | ✓      |
// | Selection      | O(n²)     | O(n²)     | O(n²)     | O(1)     | ✗      |
// | Insertion      | O(n)      | O(n²)     | O(n²)     | O(1)     | ✓      |
// | Merge          | O(n log n)| O(n log n)| O(n log n)| O(n)     | ✓      |
// | Quick          | O(n log n)| O(n log n)| O(n²)     | O(log n) | ✗      |
// | Counting       | O(n+k)    | O(n+k)    | O(n+k)    | O(k)     | ✓      |
// Stable = ค่าที่เท่ากันยังอยู่ลำดับเดิม (สำคัญตอน sort หลาย key)
// V8 Array.prototype.sort ใช้ TimSort (merge + insertion) → stable, O(n log n)
// =============================================================
const { check } = require('../02-data-structures/_assert');

// Bubble: เทียบคู่ติดกัน สลับถ้าผิด → ตัวใหญ่สุด "ลอย" ไปท้ายทุกรอบ
function bubbleSort(input) {
  const a = [...input];
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - 1 - i; j++) {
      if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swapped = true; }
    }
    if (!swapped) break; // เรียงแล้ว → best case O(n)
  }
  return a;
}

// Selection: หาตัวที่เล็กที่สุดในส่วนที่เหลือ แล้วสลับมาไว้หน้า
function selectionSort(input) {
  const a = [...input];
  for (let i = 0; i < a.length; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) if (a[j] < a[min]) min = j;
    if (min !== i) [a[i], a[min]] = [a[min], a[i]];
  }
  return a;
}

// Insertion: หยิบทีละตัวไปแทรกในส่วนที่เรียงแล้ว (เหมือนจัดไพ่ในมือ) — เร็วมากกับข้อมูลเกือบเรียง
function insertionSort(input) {
  const a = [...input];
  for (let i = 1; i < a.length; i++) {
    const cur = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > cur) { a[j + 1] = a[j]; j--; }
    a[j + 1] = cur;
  }
  return a;
}

// Merge Sort 🎯: Divide & Conquer — แบ่งครึ่งจนเหลือ 1 ตัว แล้ว merge กลับแบบเรียง
function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  return out.concat(left.slice(i), right.slice(j));
}

// Quick Sort 🎯: เลือก pivot → แบ่งเป็น < pivot | pivot | > pivot → ทำซ้ำแต่ละฝั่ง
function quickSort(a) {
  if (a.length <= 1) return a;
  const pivot = a[a.length >> 1];
  const less = [], equal = [], more = [];
  for (const x of a) (x < pivot ? less : x > pivot ? more : equal).push(x);
  return [...quickSort(less), ...equal, ...quickSort(more)];
}

// Quick sort แบบ in-place (Lomuto partition) — ประหยัด memory
function quickSortInPlace(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; i++; }
  [a[i], a[hi]] = [a[hi], a[i]];
  quickSortInPlace(a, lo, i - 1);
  quickSortInPlace(a, i + 1, hi);
  return a;
}

// Counting sort: ใช้ได้เมื่อค่าเป็น integer ช่วงไม่กว้าง (เช่น อายุ, คะแนน 0-100)
function countingSort(a, max = Math.max(...a)) {
  const count = new Array(max + 1).fill(0);
  for (const x of a) count[x]++;
  return count.flatMap((c, v) => new Array(c).fill(v));
}

const data = [38, 27, 43, 3, 9, 82, 10, 3];
const expected = [3, 3, 9, 10, 27, 38, 43, 82];
for (const fn of [bubbleSort, selectionSort, insertionSort, mergeSort, quickSort, (a) => quickSortInPlace([...a]), countingSort]) {
  check(fn.name || 'quickSortInPlace', fn(data), expected);
}

// Benchmark
const big = Array.from({ length: 5000 }, () => Math.floor(Math.random() * 10000));
console.log('\nbenchmark n=5000');
for (const [name, fn] of [['bubble', bubbleSort], ['insertion', insertionSort], ['merge', mergeSort], ['quick', quickSort], ['built-in', (a) => [...a].sort((x, y) => x - y)]]) {
  const t = performance.now(); fn(big);
  console.log(`  ${name.padEnd(10)} ${(performance.now() - t).toFixed(1)} ms`);
}

// Stable sort demo
const people = [{ n: 'A', age: 30 }, { n: 'B', age: 25 }, { n: 'C', age: 30 }, { n: 'D', age: 25 }];
check('\nstable built-in sort (A ยังมาก่อน C)', [...people].sort((a, b) => a.age - b.age).map((p) => p.n), ['B', 'D', 'A', 'C']);
