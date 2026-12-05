// =============================================================
// 05 — Object และ Array พื้นฐาน + Map / Set / JSON
// =============================================================

// ---------- Object ----------
const key = 'dynamicKey';
const account = {
  id: 1,
  'owner-name': 'Wa',             // key มีขีดต้องใส่ quote
  [key]: 'computed property',     // key จากตัวแปร
  balance: 1000,
  deposit(amount) { this.balance += amount; return this; }, // method + return this = chainable
};
console.log(account.id, account['owner-name'], account.dynamicKey);
account.deposit(100).deposit(50);
console.log('balance:', account.balance);

account.branch = 'Silom';   // เพิ่ม property
delete account.branch;      // ลบ
console.log('has balance?', 'balance' in account, Object.hasOwn(account, 'balance'));

// วนลูป object
console.log('keys   :', Object.keys(account));
console.log('values :', Object.values({ a: 1, b: 2 }));
console.log('entries:', Object.entries({ a: 1, b: 2 }));
console.log('fromEntries:', Object.fromEntries([['x', 1], ['y', 2]]));

// รวม object
const defaults = { timeout: 1000, retry: 3 };
const custom = { retry: 5 };
console.log('merge:', { ...defaults, ...custom }, Object.assign({}, defaults, custom));

// getter / setter
const temp = {
  _c: 25,
  get f() { return this._c * 9 / 5 + 32; },
  set f(v) { this._c = (v - 32) * 5 / 9; },
};
temp.f = 212;
console.log('getter/setter: C =', temp._c, 'F =', temp.f);

// ---------- Array ----------
const nums = [5, 1, 4];
nums.push(9);          // ต่อท้าย          O(1)
nums.unshift(0);       // แทรกหน้าสุด      O(n) ← ต้องเลื่อนทุกตัว
const last = nums.pop();   // ดึงตัวท้าย   O(1)
const first = nums.shift(); // ดึงตัวหน้า   O(n)
console.log({ nums, last, first, length: nums.length });

// splice = แก้ array เดิม (ลบ/แทรก), slice = ตัดออกมาเป็น array ใหม่
const arr = ['a', 'b', 'c', 'd', 'e'];
const sliced = arr.slice(1, 3);           // ['b','c'] ของเดิมไม่เปลี่ยน
const removed = arr.splice(1, 2, 'X', 'Y'); // ลบ 2 ตัวตั้งแต่ index 1 แล้วแทรก X,Y
console.log({ sliced, removed, arr });

console.log('indexOf:', arr.indexOf('X'), '| includes:', arr.includes('e'), '| at(-1):', arr.at(-1));
console.log('join:', arr.join('-'), '| reverse:', [...arr].reverse(), '| concat:', [1].concat([2, 3]));
console.log('flat:', [1, [2, [3, [4]]]].flat(Infinity));
console.log('Array.from:', Array.from({ length: 5 }, (_, i) => i * i));
console.log('fill:', new Array(3).fill(0));

// 🎯 sort แปลงเป็น string ก่อนเทียบ ถ้าไม่ใส่ compare function!
console.log('sort ผิด:', [10, 9, 1, 100].sort());
console.log('sort ถูก:', [10, 9, 1, 100].sort((a, b) => a - b));
// ES2023: toSorted / toReversed / with → ไม่แก้ array เดิม
const orig = [3, 1, 2];
console.log('toSorted:', orig.toSorted(), 'orig ยังเป็น', orig);

// ---------- Map 🎯 (key เป็นอะไรก็ได้, เก็บลำดับการใส่, หา size ได้ O(1)) ----------
const sessions = new Map();
sessions.set('u1', { loginAt: 1 });
sessions.set(42, 'number key');
const objKey = { id: 1 };
sessions.set(objKey, 'object as key');
console.log('Map size:', sessions.size, '| get:', sessions.get(objKey), '| has:', sessions.has('u1'));
for (const [k, v] of sessions) console.log('  map entry:', k, v);

// ---------- Set (เก็บค่าไม่ซ้ำ) ----------
const ids = new Set([1, 2, 2, 3, 3, 3]);
ids.add(4);
console.log('Set:', ids, '| ลบ dup ใน array:', [...new Set([1, 1, 2, 3, 3])]);
const A = new Set([1, 2, 3]), B = new Set([2, 3, 4]);
console.log('union       :', [...new Set([...A, ...B])]);
console.log('intersection:', [...A].filter((x) => B.has(x)));
console.log('difference  :', [...A].filter((x) => !B.has(x)));

// WeakMap: key ต้องเป็น object และไม่กัน garbage collection (ใช้เก็บ metadata ผูกกับ object)
const meta = new WeakMap();
meta.set(objKey, { createdBy: 'system' });
console.log('WeakMap:', meta.get(objKey));

// ---------- JSON ----------
const payload = { id: 1, tags: ['a'], createdAt: new Date(0), fn() {}, u: undefined };
const json = JSON.stringify(payload);   // function และ undefined หายไป, Date → string
console.log('stringify:', json);
console.log('pretty:\n' + JSON.stringify({ a: 1, b: [1, 2] }, null, 2));
console.log('parse:', JSON.parse('{"ok":true,"n":1}'));
try { JSON.parse('{bad json}'); } catch (e) { console.log('JSON.parse error ต้อง try/catch เสมอ:', e.name); }
