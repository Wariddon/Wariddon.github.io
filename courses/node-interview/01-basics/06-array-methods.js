// =============================================================
// 06 — Array Methods (functional) 🎯 ใช้ทุกวันและโดนถามบ่อย
// map, filter, reduce, find, some, every, forEach, flatMap, groupBy
// =============================================================

const transactions = [
  { id: 1, user: 'alice', type: 'deposit', amount: 500, channel: 'LINE' },
  { id: 2, user: 'bob', type: 'withdraw', amount: 200, channel: 'APP' },
  { id: 3, user: 'alice', type: 'withdraw', amount: 100, channel: 'APP' },
  { id: 4, user: 'carol', type: 'deposit', amount: 1000, channel: 'LINE' },
  { id: 5, user: 'bob', type: 'deposit', amount: 300, channel: 'SMS' },
];

// map → แปลงทุกตัว ได้ array ความยาวเท่าเดิม
console.log('map ids:', transactions.map((t) => t.id));

// filter → คัดเฉพาะตัวที่ผ่านเงื่อนไข
console.log('filter deposits:', transactions.filter((t) => t.type === 'deposit').map((t) => t.id));

// find / findIndex / findLast → คืนตัวแรกที่เจอ (ไม่เจอ = undefined / -1)
console.log('find bob:', transactions.find((t) => t.user === 'bob'));
console.log('findIndex carol:', transactions.findIndex((t) => t.user === 'carol'));

// some / every → คืน boolean
console.log('some > 900 ?', transactions.some((t) => t.amount > 900));
console.log('every > 0 ?', transactions.every((t) => t.amount > 0));

// reduce 🎯 → ยุบ array ให้เหลือค่าเดียว (อะไรก็ได้: number, object, array)
const total = transactions.reduce((sum, t) => sum + (t.type === 'deposit' ? t.amount : -t.amount), 0);
console.log('reduce net total:', total);

// reduce ทำ group by
const byUser = transactions.reduce((acc, t) => {
  (acc[t.user] ??= []).push(t.id);
  return acc;
}, {});
console.log('reduce groupBy:', byUser);

// Node 21+: Object.groupBy มีให้ในตัว
if (Object.groupBy) {
  console.log('Object.groupBy channel:', Object.keys(Object.groupBy(transactions, (t) => t.channel)));
}

// reduce นับความถี่ (frequency counter — ใช้ในโจทย์บ่อย)
const freq = 'mississippi'.split('').reduce((m, ch) => m.set(ch, (m.get(ch) ?? 0) + 1), new Map());
console.log('frequency:', Object.fromEntries(freq));

// chain หลาย method
const lineDepositTotal = transactions
  .filter((t) => t.channel === 'LINE')
  .filter((t) => t.type === 'deposit')
  .map((t) => t.amount)
  .reduce((a, b) => a + b, 0);
console.log('chain LINE deposit total:', lineDepositTotal);

// flatMap = map แล้ว flat 1 ชั้น
console.log('flatMap:', ['a b', 'c d'].flatMap((s) => s.split(' ')));

// forEach → แค่วนทำ side effect, ไม่คืนค่า, break ไม่ได้ (ถ้าต้อง break ใช้ for...of)
transactions.forEach((t, i) => i < 2 && console.log('forEach', i, t.user));

// sort ด้วยหลาย key
const sorted = transactions.toSorted((a, b) => a.user.localeCompare(b.user) || b.amount - a.amount);
console.log('sort user asc, amount desc:', sorted.map((t) => `${t.user}:${t.amount}`));

// 🎯 เขียน map / filter / reduce เองจาก 0 (ชอบให้ implement)
Array.prototype.myMap = function (cb) {
  const out = [];
  for (let i = 0; i < this.length; i++) out.push(cb(this[i], i, this));
  return out;
};
Array.prototype.myFilter = function (cb) {
  const out = [];
  for (let i = 0; i < this.length; i++) if (cb(this[i], i, this)) out.push(this[i]);
  return out;
};
Array.prototype.myReduce = function (cb, init) {
  let i = 0;
  let acc = init;
  if (acc === undefined) {
    if (this.length === 0) throw new TypeError('Reduce of empty array with no initial value');
    acc = this[0];
    i = 1;
  }
  for (; i < this.length; i++) acc = cb(acc, this[i], i, this);
  return acc;
};
console.log('myMap:', [1, 2, 3].myMap((x) => x * 10));
console.log('myFilter:', [1, 2, 3, 4].myFilter((x) => x % 2 === 0));
console.log('myReduce:', [1, 2, 3, 4].myReduce((a, b) => a + b));

// ลบ method ที่เพิ่มไว้ (การแก้ prototype ของ built-in ไม่ควรทำในโค้ดจริง)
delete Array.prototype.myMap;
delete Array.prototype.myFilter;
delete Array.prototype.myReduce;
