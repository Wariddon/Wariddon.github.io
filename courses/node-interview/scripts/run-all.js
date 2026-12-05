// รันทุกไฟล์ .js / .mjs ในโฟลเดอร์ที่ระบุ ตามลำดับชื่อไฟล์
// ใช้: node scripts/run-all.js 01-basics 02-data-structures
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

const root = join(__dirname, '..');
const dirs = process.argv.slice(2);
let failed = 0;

for (const dir of dirs) {
  const files = readdirSync(join(root, dir))
    .filter((f) => /\.(c|m)?js$/.test(f) && !f.startsWith('_'))
    .sort();
  for (const file of files) {
    const rel = join(dir, file);
    console.log(`\n\x1b[36m━━━━━━━━ ${rel} ━━━━━━━━\x1b[0m`);
    const r = spawnSync(process.execPath, [join(root, rel)], { stdio: 'inherit', cwd: root });
    if (r.status !== 0) {
      failed++;
      console.log(`\x1b[31m✗ ${rel} exited with ${r.status}\x1b[0m`);
    }
  }
}

console.log(failed ? `\n\x1b[31m${failed} file(s) failed\x1b[0m` : '\n\x1b[32m✓ all files ran OK\x1b[0m');
process.exit(failed ? 1 : 0);
