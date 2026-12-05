// =============================================================
// 09 — Modules: CommonJS (require) vs ES Modules (import) 🎯
// ไฟล์นี้ = CommonJS, ดู ESM ที่ 09b-modules-esm.mjs
// =============================================================

// ---------- CommonJS ----------
// export: module.exports = ... หรือ exports.x = ...
// import: const x = require('...')
const math = require('./_lib/math.js');               // โมดูลที่เราเขียนเอง (ต้องมี ./)
const { add, PI } = require('./_lib/math.js');         // destructure
const path = require('node:path');                     // built-in module (ใส่ node: prefix ได้)

console.log('math.add:', math.add(2, 3), '| PI:', PI, '| same object (cached):', math.add === add);

// 🎯 require ถูก cache — โหลดไฟล์ครั้งเดียว เรียกซ้ำได้ object เดิม (เลยทำ singleton ได้)
console.log('cached?', require('./_lib/math.js') === math);

// ตัวแปรพิเศษใน CommonJS
console.log('__filename:', path.basename(__filename));
console.log('__dirname :', path.basename(__dirname));

// require.main === module → ไฟล์นี้ถูกรันตรง ๆ (ไม่ได้ถูก require จากไฟล์อื่น)
if (require.main === module) console.log('รันตรง ๆ ด้วย node');

// ---------- ความต่าง CJS vs ESM 🎯 ----------
console.table([
  { topic: 'syntax', CommonJS: 'require / module.exports', ESM: 'import / export' },
  { topic: 'loading', CommonJS: 'sync, runtime', ESM: 'async, static (วิเคราะห์ตอน parse)' },
  { topic: 'tree-shaking', CommonJS: 'ยาก', ESM: 'ได้' },
  { topic: 'top-level await', CommonJS: 'ไม่ได้', ESM: 'ได้' },
  { topic: '__dirname', CommonJS: 'มี', ESM: 'ใช้ import.meta.dirname (Node 20.11+)' },
  { topic: 'เปิดใช้', CommonJS: 'default / .cjs', ESM: '"type":"module" หรือ .mjs' },
]);

// Node 22+ require() ไฟล์ ESM ได้แล้ว (ถ้าไม่มี top-level await); เวอร์ชันเก่าต้องใช้ dynamic import
import('./_lib/greet.mjs').then((m) => console.log('dynamic import ESM จาก CJS:', m.default('Wa')));
