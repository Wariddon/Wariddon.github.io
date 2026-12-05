// =============================================================
// 03 — Operators และ Control Flow (if, switch, loops)
// =============================================================

// ---------- Operators ----------
console.log('7 % 3 =', 7 % 3, '| 2 ** 10 =', 2 ** 10, '| Math.floor(7/2) =', Math.floor(7 / 2));
let i = 5;
console.log('i++ คืนค่าก่อนบวก:', i++, '→ ตอนนี้ i =', i);
console.log('++i บวกก่อนคืน:', ++i);

// logical
const isAdmin = true, isActive = false;
console.log('&&', isAdmin && isActive, '| ||', isAdmin || isActive, '| !', !isAdmin);
// short-circuit: ใช้แทน if สั้น ๆ
isAdmin && console.log('short-circuit: เป็น admin');

// ternary
const age = 20;
console.log(age >= 18 ? 'adult' : 'minor');

// ---------- if / else ----------
function grade(score) {
  if (score >= 80) return 'A';
  else if (score >= 70) return 'B';
  else if (score >= 60) return 'C';
  return 'F';
}
console.log('grade:', [95, 72, 61, 10].map(grade));

// ---------- switch ----------
function httpStatusText(code) {
  switch (code) {
    case 200: return 'OK';
    case 201: return 'Created';
    case 400: return 'Bad Request';
    case 401:
    case 403: return 'Auth problem'; // fall-through รวม case
    case 404: return 'Not Found';
    default: return 'Other';
  }
}
console.log('switch:', [200, 401, 403, 404, 500].map(httpStatusText));

// object lookup — มักสะอาดกว่า switch
const STATUS = { 200: 'OK', 404: 'Not Found' };
console.log('lookup:', STATUS[404] ?? 'Unknown');

// ---------- Loops ----------
// for แบบคลาสสิก (ใช้ตอนต้องการ index / ควบคุมเอง)
for (let k = 0; k < 3; k++) process.stdout.write(`for:${k} `);
console.log();

// while / do-while
let n = 3;
while (n > 0) { process.stdout.write(`while:${n} `); n--; }
console.log();
do { console.log('do-while รันอย่างน้อย 1 ครั้ง'); } while (false);

// 🎯 for...of = วนค่า (value) ของ iterable (array, string, Map, Set)
for (const fruit of ['apple', 'banana']) console.log('for...of', fruit);

// 🎯 for...in = วน key ของ object (ไม่แนะนำใช้กับ array)
for (const key in { a: 1, b: 2 }) console.log('for...in', key);

// break / continue
for (const x of [1, 2, 3, 4, 5, 6]) {
  if (x === 2) continue; // ข้าม
  if (x === 5) break;    // หยุด loop
  console.log('break/continue:', x);
}

// labeled break (ออกจาก loop ซ้อน)
outer: for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) {
    if (r * c === 2) { console.log('ออกจาก loop ซ้อนที่', r, c); break outer; }
  }
}
