// helper เล็ก ๆ สำหรับเช็คผลลัพธ์ในแต่ละบท
const assert = require('node:assert/strict');

function check(label, actual, expected) {
  assert.deepEqual(actual, expected, label);
  console.log(`  ✓ ${label}:`, JSON.stringify(actual));
}

module.exports = { check };
