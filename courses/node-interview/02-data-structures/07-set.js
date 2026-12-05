// =============================================================
// 07 — Set: เก็บค่าไม่ซ้ำ, เช็ค "มีไหม" O(1)
// =============================================================
const { check } = require('./_assert');

const tags = new Set(['node', 'js']);
tags.add('node').add('nuxt');          // add ซ้ำไม่มีผล
check('size', tags.size, 3);
check('has', [tags.has('js'), tags.has('go')], [true, false]);
tags.delete('js');
check('after delete', [...tags], ['node', 'nuxt']);

// Set operations (Node 22+ มี method ในตัว: union, intersection, difference ...)
const a = new Set([1, 2, 3, 4]);
const b = new Set([3, 4, 5]);
const union = new Set([...a, ...b]);
const inter = new Set([...a].filter((x) => b.has(x)));
const diff = new Set([...a].filter((x) => !b.has(x)));
check('union', [...union], [1, 2, 3, 4, 5]);
check('intersection', [...inter], [3, 4]);
check('difference a-b', [...diff], [1, 2]);
if (typeof a.union === 'function') {
  check('built-in a.intersection(b)', [...a.intersection(b)], [3, 4]);
}

// 🎯 ระวัง: Set เทียบ object ด้วย reference ไม่ใช่ค่า
const s = new Set([{ id: 1 }, { id: 1 }]);
check('object ไม่ถูก dedupe', s.size, 2);
// dedupe object ตาม key ใช้ Map
const users = [{ id: 1, n: 'a' }, { id: 2, n: 'b' }, { id: 1, n: 'a2' }];
const uniq = [...new Map(users.map((u) => [u.id, u])).values()];
check('dedupe by id (ตัวหลังชนะ)', uniq.map((u) => u.n), ['a2', 'b']);

// ---------- โจทย์ ----------
// Contains duplicate
const hasDup = (arr) => new Set(arr).size !== arr.length;
check('hasDup', [hasDup([1, 2, 3, 1]), hasDup([1, 2, 3])], [true, false]);

// Longest substring without repeating chars (sliding window + Set) 🎯
function lengthOfLongestSubstring(str) {
  const win = new Set();
  let l = 0, best = 0;
  for (let r = 0; r < str.length; r++) {
    while (win.has(str[r])) win.delete(str[l++]);
    win.add(str[r]);
    best = Math.max(best, r - l + 1);
  }
  return best;
}
check('longest substring "abcabcbb"', lengthOfLongestSubstring('abcabcbb'), 3);
check('longest substring "pwwkew"', lengthOfLongestSubstring('pwwkew'), 3);

// ใช้จริง: idempotency — กัน message ซ้ำจาก Kafka (at-least-once delivery)
const processed = new Set();
const handle = (msgId) => (processed.has(msgId) ? 'skip duplicate' : (processed.add(msgId), 'processed'));
check('idempotent consumer', ['m1', 'm2', 'm1'].map(handle), ['processed', 'processed', 'skip duplicate']);
// (ในระบบจริงเก็บใน Redis SET + TTL แทน memory เพราะมีหลาย pod)
