// =============================================================
// 01 — Big-O Notation 🎯: วัดว่า "เวลา/หน่วยความจำ โตเร็วแค่ไหนเมื่อ input ใหญ่ขึ้น"
// =============================================================
//
//  O(1)        constant      arr[i], map.get(k), stack.push
//  O(log n)    logarithmic   binary search, heap push/pop, BST (สมดุล)
//  O(n)        linear        loop เดียว, linear search
//  O(n log n)  linearithmic  merge sort, quick sort (เฉลี่ย), Array.sort
//  O(n²)       quadratic     loop ซ้อน 2 ชั้น, bubble sort
//  O(2ⁿ)       exponential   fib แบบ recursive ไม่ memo, subsets
//  O(n!)       factorial     permutations ทั้งหมด
//
// กฎการนับ:
//  1. ตัดค่าคงที่ทิ้ง        O(2n) → O(n)
//  2. เก็บตัวที่โตเร็วสุด    O(n² + n) → O(n²)
//  3. input ต่างกันใช้ตัวแปรต่างกัน  loop a แล้ว loop b → O(a + b), ซ้อนกัน → O(a·b)
//  4. Space complexity = memory เพิ่มเติมที่ใช้ (ไม่นับ input)

const n = 2000;
const arr = Array.from({ length: n }, (_, i) => i);

function bench(label, fn) {
  const t = performance.now();
  const r = fn();
  console.log(`${label.padEnd(34)} ${(performance.now() - t).toFixed(2).padStart(8)} ms   result=${r}`);
}

bench('O(1)  access arr[n-1]', () => arr[n - 1]);
bench('O(log n) binary search', () => {
  let lo = 0, hi = n - 1, steps = 0;
  while (lo <= hi) { steps++; const mid = (lo + hi) >> 1; if (arr[mid] === n - 1) return `found in ${steps} steps`; arr[mid] < n - 1 ? (lo = mid + 1) : (hi = mid - 1); }
});
bench('O(n)  sum', () => arr.reduce((a, b) => a + b, 0));
bench('O(n log n) sort', () => [...arr].reverse().sort((a, b) => a - b).length);
bench('O(n²) all pairs', () => { let c = 0; for (const a of arr) for (const b of arr) if (a < b) c++; return c; });

// 🎯 ตัวอย่างเดียวกัน 2 วิธี: หาว่ามีเลขซ้ำไหม
const hasDupN2 = (a) => { for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] === a[j]) return true; return false; };
const hasDupN = (a) => new Set(a).size !== a.length; // แลก space O(n) กับเวลา O(n)
bench('hasDup O(n²) time, O(1) space', () => hasDupN2(arr));
bench('hasDup O(n)  time, O(n) space', () => hasDupN(arr));

// Big-O ของ method ใน JS ที่ควรรู้
console.table([
  { op: 'arr.push / pop', bigO: 'O(1)' },
  { op: 'arr.shift / unshift', bigO: 'O(n)' },
  { op: 'arr.includes / indexOf / find', bigO: 'O(n)' },
  { op: 'arr.slice / concat / spread', bigO: 'O(n)' },
  { op: 'arr.sort', bigO: 'O(n log n)' },
  { op: 'Map/Set get/set/has/delete', bigO: 'O(1) avg' },
  { op: 'Object key lookup', bigO: 'O(1) avg' },
  { op: 'str + str ใน loop', bigO: 'O(n) ต่อครั้ง → ใช้ array.join' },
]);
