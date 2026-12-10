// ทดสอบทั้งระบบผ่าน HTTP จริง: client → Nuxt (proxy) → Go API → PostgreSQL
// ต้องรัน Go API (มี SEED_PASSWORD) และ Nuxt ไว้ก่อน แล้ว:  npm run smoke
const BASE = process.env.BASE_URL ?? "http://localhost:3500";
const SEED = process.env.SEED_PASSWORD ?? "bookroom-demo-123";
const run = Date.now().toString(36);
let passed = 0;

function check(name, ok, detail = "") {
  if (!ok) {
    console.error(`✗ ${name} ${detail}`);
    process.exit(1);
  }
  passed++;
  console.log(`✓ ${name}`);
}

// client เล็ก ๆ ที่จำ cookie เองเหมือน browser
function client() {
  let cookie = "";
  return async function call(path, { method = "GET", body, raw = false } = {}) {
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...(cookie && { cookie }) },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    for (const c of res.headers.getSetCookie()) {
      if (c.startsWith("br_session=")) cookie = /Max-Age=0|Max-Age=-|Expires=Thu, 01 Jan 1970/i.test(c) ? "" : c.split(";")[0];
    }
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, json, text, headers: res.headers, setCookie: res.headers.getSetCookie() };
  };
}

// วันทดสอบ: 7 วันข้างหน้า (เวลาไทย) และสร้างห้องใหม่ทุกครั้ง รันซ้ำได้ไม่ชนของเดิม
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(Date.now() + 7 * 864e5));
const at = (hhmm) => `${day}T${hhmm}:00+07:00`;

const anon = client();
const alice = client();
const bob = client();
const admin = client();
const aliceEmail = `alice-${run}@test.local`;

// ---- auth ----
let r = await alice("/api/auth/register", { method: "POST", body: { email: aliceEmail, name: "Alice", password: "alice-password-1", role: "admin" } });
check("สมัครพร้อม field role แปลกปลอม → 400 (Go ไม่รับ field ที่ไม่รู้จัก)", r.status === 400 && r.json?.error?.code === "bad_json", r.text);
r = await alice("/api/auth/register", { method: "POST", body: { email: aliceEmail, name: "Alice", password: "alice-password-1" } });
check("สมัคร → 201 และ role เป็น user", r.status === 201 && r.json.role === "user", r.text);
r = await alice("/api/auth/register", { method: "POST", body: { email: aliceEmail.toUpperCase(), name: "Alice", password: "alice-password-1" } });
check("สมัครอีเมลซ้ำ (ตัวพิมพ์ใหญ่) → 409 email_taken", r.status === 409 && r.json.error.code === "email_taken", r.text);
r = await alice("/api/auth/register", { method: "POST", body: { email: "not-an-email", name: "A", password: "short" } });
check("สมัครข้อมูลผิด → 422 พร้อม fields 3 ช่อง", r.status === 422 && ["email", "name", "password"].every((f) => r.json.error.fields[f]), r.text);
r = await alice("/api/auth/login", { method: "POST", body: { email: aliceEmail, password: "wrong-password" } });
check("login รหัสผิด → 401", r.status === 401);
r = await alice("/api/auth/login", { method: "POST", body: { email: aliceEmail, password: "alice-password-1" } });
const sc = r.setCookie.join(";");
check("login → 200 + cookie HttpOnly, SameSite=Lax (ผ่าน proxy ของ Nuxt)", r.status === 200 && /HttpOnly/i.test(sc) && /SameSite=Lax/i.test(sc), sc);
r = await alice("/api/auth/me");
check("/api/auth/me รู้ว่าเป็น Alice", r.json?.email === aliceEmail);
r = await anon("/api/auth/me");
check("/api/auth/me ไม่ login → 200 null", r.status === 200 && r.json === null);

await bob("/api/auth/register", { method: "POST", body: { email: `bob-${run}@test.local`, name: "Bob", password: "bob-password-12" } });
await bob("/api/auth/login", { method: "POST", body: { email: `bob-${run}@test.local`, password: "bob-password-12" } });

// ---- rooms ----
r = await alice("/api/rooms", { method: "POST", body: { name: "x", floor: "1", capacity: 4 } });
check("ผู้ใช้ทั่วไปสร้างห้อง → 403", r.status === 403);
r = await admin("/api/auth/login", { method: "POST", body: { email: "admin@bookroom.local", password: SEED } });
check("admin จากข้อมูล seed login ได้", r.status === 200 && r.json.role === "admin", r.text);
r = await admin("/api/rooms", { method: "POST", body: { name: `ห้องทดสอบ ${run}`, floor: "ชั้น 9", capacity: 6 } });
check("admin สร้างห้อง → 201", r.status === 201, r.text);
const room = r.json.id;
r = await alice("/api/rooms");
check("รายการห้องมีห้องจาก seed + ห้องใหม่", r.status === 200 && r.json.length >= 4 && r.json.some((x) => x.id === room));

// ---- bookings ----
const book = (c, start, end, title = "ประชุมทดสอบ") =>
  c("/api/bookings", { method: "POST", body: { roomId: room, title, start: at(start), end: at(end) } });

r = await book(alice, "10:00", "09:00");
check("จองเวลาจบก่อนเริ่ม → 422 fields.end", r.status === 422 && r.json.error.fields.end, r.text);
r = await book(alice, "19:30", "20:30");
check("จองเลยเวลาปิด 20:00 → 422", r.status === 422, r.text);
r = await book(alice, "09:10", "10:00");
check("นาทีไม่ลงช่อง 15 นาที → 422", r.status === 422 && r.json.error.fields.start, r.text);
r = await book(alice, "09:00", "10:00", "ทบทวนแผนไตรมาส");
check("Alice จอง 09:00–10:00 → 201 + Location", r.status === 201 && r.headers.get("location") === `/api/bookings/${r.json.id}`, r.text);
const aliceBooking = r.json.id;
r = await book(bob, "09:30", "10:30");
check("Bob จองทับ 09:30–10:30 → 409 slot_taken", r.status === 409 && r.json.error.code === "slot_taken", r.text);
r = await book(bob, "10:00", "11:00", "Bob ต่อคิว");
check("Bob จองต่อท้ายพอดี 10:00–11:00 → 201 (ช่วง [เริ่ม, จบ) ไม่นับว่าชน)", r.status === 201, r.text);
const bobBooking = r.json.id;

const results = await Promise.all(Array.from({ length: 15 }, (_, i) => book(i % 2 ? alice : bob, "14:00", "15:00", `แย่งกันจอง ${i}`)));
const count = results.reduce((m, x) => ({ ...m, [x.status]: (m[x.status] ?? 0) + 1 }), {});
check(`15 request จองช่อง 14:00 พร้อมกัน → สำเร็จ 1 ที่เหลือ 409 ${JSON.stringify(count)}`, count[201] === 1 && count[409] === 14);

r = await alice(`/api/schedule?date=${day}`);
const mine = r.json.rooms.find((x) => x.id === room).bookings;
check("ตารางวันนั้นของห้องทดสอบมี 3 การจอง เรียงตามเวลา", mine.length === 3 && mine[0].start < mine[1].start, JSON.stringify(mine));
check("ตารางบอกว่าอันไหนเป็นของ Alice (mine)", mine.find((b) => b.id === aliceBooking).mine === true && mine.find((b) => b.id === bobBooking).mine === false);
r = await alice("/api/schedule?date=12/12/2026");
check("วันที่ผิดรูปแบบ → 422", r.status === 422);

// ---- SSR ผ่าน Nuxt ----
r = await alice(`/schedule?date=${day}`);
check("หน้า /schedule render บน server พร้อมข้อมูลจาก Go (cookie ส่งต่อถึง Go)", r.status === 200 && r.text.includes("ทบทวนแผนไตรมาส"));
await book(alice, "16:00", "16:30", "<script>alert(1)</script>");
r = await alice(`/schedule?date=${day}`);
check("หัวข้อที่มี <script> ถูก escape ใน HTML", r.text.includes("&lt;script&gt;alert(1)&lt;/script&gt;") && !r.text.includes("<script>alert(1)</script>"));
r = await anon("/schedule");
check("ไม่ login เปิด /schedule → redirect ไป /login?next=", [301, 302].includes(r.status) && r.headers.get("location")?.startsWith("/login?next="), r.headers.get("location"));
r = await anon(`/api/schedule?date=${day}`);
check("ไม่ login เรียก API → 401", r.status === 401);
r = await alice("/");
check("security headers จาก Nuxt", r.headers.get("x-frame-options") === "DENY" && r.headers.get("x-content-type-options") === "nosniff");

// ---- ยกเลิก ----
r = await bob(`/api/bookings/${aliceBooking}`, { method: "DELETE" });
check("Bob ยกเลิกของ Alice → 404 (ไม่บอกว่ามีอยู่)", r.status === 404);
r = await admin(`/api/bookings/${bobBooking}`, { method: "DELETE" });
check("admin ยกเลิกของ Bob → 204", r.status === 204);
r = await alice(`/api/bookings/${aliceBooking}`, { method: "DELETE" });
check("Alice ยกเลิกของตัวเอง → 204", r.status === 204);
r = await book(bob, "09:00", "10:00");
check("ช่วงที่ยกเลิกแล้วจองใหม่ได้ → 201", r.status === 201, r.text);
r = await alice("/api/bookings/mine");
check("การจองของฉันไม่มีอันที่ยกเลิก", r.status === 200 && !r.json.some((b) => b.id === aliceBooking));

r = await alice("/api/bookings", { method: "POST", body: JSON.stringify({ roomId: room, title: "x".repeat(70_000), start: at("17:00"), end: at("17:30") }) });
check("body ใหญ่เกิน 64 KB → 413", r.status === 413, String(r.status));

// ---- logout ----
r = await alice("/api/auth/logout", { method: "POST" });
check("logout → 204", r.status === 204);
r = await alice("/api/auth/me");
check("หลัง logout ไม่มี session แล้ว", r.json === null);

console.log(`\nผ่านทั้งหมด ${passed} ข้อ`);
