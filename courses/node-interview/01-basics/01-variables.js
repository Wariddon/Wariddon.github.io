// =============================================================
// 01 — ตัวแปร (Variables): var / let / const
// รัน: node 01-basics/01-variables.js
// =============================================================

// ---------- 1) const : ประกาศแล้ว "เปลี่ยนการผูก (re-assign) ไม่ได้" ----------
const appName = 'SCB Connect';
// appName = 'x';   // ❌ TypeError: Assignment to constant variable.
console.log('const:', appName);

// 🎯 const ไม่ได้แปลว่า "ค่าข้างในเปลี่ยนไม่ได้" — object/array ยังแก้ข้างในได้
const user = { name: 'Wariddon' };
user.name = 'Wa';          // ✅ แก้ property ได้
// user = {};              // ❌ เปลี่ยนการผูกไม่ได้
console.log('const object แก้ข้างในได้:', user);

// ถ้าอยากล็อคจริง ใช้ Object.freeze (แบบตื้น/shallow)
const frozen = Object.freeze({ a: 1, inner: { b: 2 } });
frozen.a = 99;             // เงียบ ๆ ไม่เปลี่ยน (ใน strict mode จะ throw)
frozen.inner.b = 99;       // ข้างในชั้นที่ 2 ยังเปลี่ยนได้! (freeze แค่ชั้นเดียว)
console.log('freeze:', frozen);

// ---------- 2) let : เปลี่ยนค่าได้, มี block scope ----------
let counter = 0;
counter += 1;
console.log('let:', counter);

// ---------- 3) var : แบบเก่า มี function scope + hoisting → ไม่แนะนำ ----------
// 🎯 ความต่าง var vs let/const
//   - scope:    var = function scope   | let/const = block scope { }
//   - hoisting: var ถูกยกขึ้นและมีค่า undefined | let/const ถูกยกแต่อยู่ใน TDZ (ใช้ก่อนประกาศ = ReferenceError)
//   - re-declare: var ประกาศซ้ำได้ | let/const ไม่ได้

if (true) {
  var a = 'var ทะลุ block ออกมาได้';
  let b = 'let อยู่แค่ใน block';
}
console.log(a);
// console.log(b); // ❌ ReferenceError: b is not defined

console.log('hoisting var ->', hoisted); // undefined (ไม่ error)
var hoisted = 'value';

try {
  console.log(tdz); // ❌ อยู่ใน Temporal Dead Zone
  let tdz = 1;
} catch (e) {
  console.log('TDZ ->', e.constructor.name, e.message);
}

// 🎯 คำถามคลาสสิก: var ใน loop + setTimeout
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log('var loop:', i), 0); // 3, 3, 3  (ใช้ i ตัวเดียวกัน)
}
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log('let loop:', j), 0); // 0, 1, 2  (let สร้าง j ใหม่ทุกรอบ)
}

// ---------- 4) การตั้งชื่อ ----------
// camelCase สำหรับตัวแปร/ฟังก์ชัน, PascalCase สำหรับ class, UPPER_SNAKE สำหรับค่าคงที่
const MAX_RETRY = 3;
const userName = 'wa';
class UserService {}
console.log({ MAX_RETRY, userName, UserService: typeof UserService });

// ---------- 5) Destructuring / Spread / Default ----------
const person = { first: 'Wa', age: 31, city: 'BKK' };
const { first, age: years, country = 'TH', ...others } = person; // rename + default + rest
console.log({ first, years, country, others });

const [x, , z = 100, ...restArr] = [1, 2, undefined, 4, 5];
console.log({ x, z, restArr });

// สลับค่า 2 ตัวแปรแบบไม่ใช้ temp
let p = 1, q = 2;
[p, q] = [q, p];
console.log('swap:', p, q);

// ---------- กฎจำง่าย ----------
// ใช้ const เป็นค่าเริ่มต้น → ถ้าต้องเปลี่ยนค่าค่อยใช้ let → ไม่ใช้ var
