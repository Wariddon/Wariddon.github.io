// =============================================================
// 02 — ชนิดข้อมูล (Data Types), typeof, == vs ===, truthy/falsy
// =============================================================

// 🎯 JS มี 8 ชนิด: 7 primitive + 1 object
//   primitive: string, number, bigint, boolean, undefined, null, symbol
//   object:    object (รวม array, function, Date, Map, Set ...)
const samples = {
  string: 'hello',
  number: 42.5,
  bigint: 9007199254740993n,
  boolean: true,
  undefined: undefined,
  null: null,
  symbol: Symbol('id'),
  object: { a: 1 },
  array: [1, 2],
  function: () => {},
};
for (const [k, v] of Object.entries(samples)) {
  console.log(k.padEnd(10), '→ typeof =', typeof v);
}
// 🎯 ข้อควรจำ: typeof null === 'object' (บั๊กประวัติศาสตร์), typeof [] === 'object'
console.log('Array.isArray([]) =', Array.isArray([]));
console.log('ตรวจ null ให้ใช้ value === null');

// ---------- Number ----------
console.log('0.1 + 0.2 =', 0.1 + 0.2);            // 0.30000000000000004 (floating point IEEE-754)
console.log('ปัดให้ถูก:', Number((0.1 + 0.2).toFixed(2)));
// 🎯 เรื่องเงินในระบบธนาคาร: อย่าใช้ float — เก็บเป็นสตางค์ (integer) หรือใช้ BigInt / decimal lib
const priceSatang = 1999; // 19.99 บาท
console.log('เงินเก็บเป็นสตางค์:', priceSatang / 100);
console.log('MAX_SAFE_INTEGER:', Number.MAX_SAFE_INTEGER);
console.log('NaN === NaN ?', NaN === NaN, '| Number.isNaN(NaN) =', Number.isNaN(NaN));
console.log('parseInt("42px") =', parseInt('42px', 10), '| Number("42px") =', Number('42px'));

// ---------- String ----------
const name = 'Wariddon';
console.log(`template literal: Hello ${name}, len=${name.length}`);
console.log(name.toUpperCase(), name.slice(0, 3), name.includes('dd'), name.split('d'));
console.log('  trim  '.trim(), '|', 'a-b-c'.replaceAll('-', '+'), '|', '5'.padStart(3, '0'));
// string เป็น immutable — method ทุกตัวคืน string ใหม่

// ---------- == vs === 🎯 ----------
// ==  แปลงชนิดก่อนเทียบ (type coercion)  |  === เทียบทั้งค่าและชนิด (ใช้อันนี้เสมอ)
console.log("'5' == 5  :", '5' == 5);
console.log("'5' === 5 :", '5' === 5);
console.log('null == undefined :', null == undefined, '| null === undefined :', null === undefined);
console.log('[] == false :', [] == false, '(งงใช่ไหม → ใช้ === ไปเลย)');

// ---------- truthy / falsy 🎯 ----------
// falsy มีแค่: false, 0, -0, 0n, '', null, undefined, NaN  — นอกนั้น truthy หมด (รวม [] และ {})
const values = [false, 0, '', null, undefined, NaN, '0', [], {}, 'false'];
values.forEach((v) => console.log(JSON.stringify(v) ?? String(v), '→', Boolean(v) ? 'truthy' : 'falsy'));

// ---------- ?? vs || ----------
const port = 0;
console.log('port || 3000 =', port || 3000); // 3000 (เพราะ 0 เป็น falsy) ← อาจเป็นบั๊ก
console.log('port ?? 3000 =', port ?? 3000); // 0    (?? สนใจแค่ null/undefined)

// ---------- Optional chaining ----------
const resp = { data: { user: null } };
console.log('resp.data.user?.name =', resp.data.user?.name); // undefined ไม่ crash

// ---------- Primitive (copy by value) vs Object (copy by reference) 🎯 ----------
let n1 = 1;
let n2 = n1;
n2 = 2;
console.log('primitive:', n1, n2); // 1 2

const o1 = { v: 1 };
const o2 = o1;      // ชี้ไปที่ object เดียวกัน
o2.v = 2;
console.log('reference:', o1.v, o2.v); // 2 2

// shallow copy vs deep copy
const nested = { a: 1, inner: { b: 2 } };
const shallow = { ...nested };
const deep = structuredClone(nested); // Node 17+
shallow.inner.b = 99;
console.log('shallow ทำให้ของเดิมเปลี่ยน:', nested.inner.b, '| deep ไม่กระทบ:', deep.inner.b);

// ---------- Type conversion ----------
console.log(String(123), Number('3.14'), Boolean('x'), +'7', `${1}` + 1, '3' * '4');
