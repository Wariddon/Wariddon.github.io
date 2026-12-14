// ยิง request พร้อมกันจำนวนมาก แล้ววัดเวลารวม
//   node scripts/load.mjs <จำนวน> <url>
//   node scripts/load.mjs 1000 http://localhost:8080/stub/holidays/2027-01-01
const [n = 1000, url = "http://localhost:8080/stub/holidays/2027-01-01"] = process.argv.slice(2);
const t0 = performance.now();
const codes = await Promise.all(Array.from({ length: Number(n) }, () => fetch(url).then((r) => r.status, () => "error")));
const count = {};
for (const c of codes) count[c] = (count[c] ?? 0) + 1;
console.log(`${n} request: ${Object.entries(count).map(([c, k]) => `${c} × ${k}`).join(", ")} ใน ${((performance.now() - t0) / 1000).toFixed(2)} วินาที`);
