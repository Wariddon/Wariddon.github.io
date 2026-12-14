// จองหลายรายการผ่าน Nuxt เหมือนผู้ใช้จริง (ใช้สร้าง event ในคอร์ส Kafka)
//   $env:SEED_PASSWORD = "bookroom-demo-123"; node scripts/book-many.mjs <จำนวน> <วันที่ของเดือน ม.ค. 2027 ที่เริ่ม>
// วนห้อง 1–3 ช่วง 09:00–12:00 วันละ 3 รายการ
const BASE = process.env.BASE_URL ?? "http://localhost:3500";
const [n = 6, day = 20] = process.argv.slice(2).map(Number);
let cookie = "";
async function call(path, body) {
  const res = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
  return res;
}
await call("/api/auth/login", { email: "somchai@bookroom.local", password: process.env.SEED_PASSWORD });
let ok = 0;
for (let i = 0; i < n; i++) {
  const start = new Date(Date.UTC(2027, 0, day + Math.floor(i / 3), 2 + (i % 3), 0));
  const end = new Date(start.getTime() + 3600e3);
  const r = await call("/api/bookings", { roomId: (i % 3) + 1, title: `ประชุม ${i + 1}`, start, end });
  if (r.status === 201) ok++; else console.log(r.status, await r.text());
}
console.log(`จองสำเร็จ ${ok}/${n}`);
