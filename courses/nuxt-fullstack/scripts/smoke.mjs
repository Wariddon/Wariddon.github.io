// ทดสอบทั้งระบบผ่าน HTTP จริง: npm run build → npm start (อีกหน้าต่าง) → npm run smoke
// ต้องเปิด server ด้วย NUXT_SEED_PASSWORD (บัญชีตัวอย่าง) และใช้ฐานข้อมูลที่ seed ใหม่
const BASE = process.env.BASE_URL ?? "http://localhost:3400";
const SEED = process.env.NUXT_SEED_PASSWORD ?? "fixit-demo-123";
let passed = 0;

function check(name, ok, detail = "") {
  if (!ok) {
    console.error(`✗ ${name} ${detail}`);
    process.exit(1);
  }
  passed++;
  console.log(`✓ ${name}`);
}

/** client เล็ก ๆ ที่จำ cookie เหมือน browser หนึ่งตัว */
function client() {
  let cookie = "";
  return async (path, { method = "GET", body } = {}) => {
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: { ...(cookie && { cookie }), ...(body && { "content-type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("fixit_session="));
    // ไม่สนคำสั่งลบ cookie: จะได้ทดสอบว่า token เก่าใช้ไม่ได้จริงหลัง logout
    if (set && !/Max-Age=0|1970/i.test(set)) cookie = set.split(";")[0];
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text, headers: res.headers, setCookie: set };
  };
}

const anon = client();
const alice = client();
const bob = client();
const agent = client();
const stamp = Date.now();

// 1) ไม่ login
check("API ไม่มี session → 401", (await anon("/api/tickets")).status === 401);
const page = await anon("/tickets");
check("หน้า /tickets ไม่ login → redirect ไป /login?next=", [301, 302, 307].includes(page.status) || page.text.includes("/login"));

// 2) สมัคร + validation
const bad = await alice("/api/auth/register", { method: "POST", body: { email: "x", name: "a", password: "short" } });
check("สมัครข้อมูลผิด → 422 + error รายช่อง", bad.status === 422 && bad.json.data.fields.email && bad.json.data.fields.password);
const reg = await alice("/api/auth/register", { method: "POST", body: { email: `alice${stamp}@test.local`, name: "Alice", password: "alice-password-1", role: "agent" } });
check("สมัครสำเร็จ → 201 และได้ role user แม้ส่ง role: agent มา", reg.status === 201 && reg.json.role === "user");
check("cookie เป็น HttpOnly + SameSite=Lax", /HttpOnly/i.test(reg.setCookie) && /SameSite=Lax/i.test(reg.setCookie));
check("สมัครอีเมลซ้ำ → 409", (await anon("/api/auth/register", { method: "POST", body: { email: `ALICE${stamp}@test.local`, name: "Alice2", password: "alice-password-1" } })).status === 409);
await bob("/api/auth/register", { method: "POST", body: { email: `bob${stamp}@test.local`, name: "Bob", password: "bob-password-12" } });

// 3) login
check("login รหัสผิด → 401", (await anon("/api/auth/login", { method: "POST", body: { email: "agent@fixit.local", password: "nope" } })).status === 401);
const login = await agent("/api/auth/login", { method: "POST", body: { email: "agent@fixit.local", password: SEED } });
check("login agent จากข้อมูล seed → 200", login.status === 200 && login.json.role === "agent");

// 4) สร้าง ticket
const badT = await alice("/api/tickets", { method: "POST", body: { title: "x", body: "", category: "car" } });
check("แจ้งซ่อมข้อมูลผิด → 422 (title, body, category)", badT.status === 422 && ["title", "body", "category"].every((k) => badT.json.data.fields[k]));
const created = await alice("/api/tickets", { method: "POST", body: { title: "จอคอมดับเอง", body: "ใช้ไปสักพักจอดับ แต่เครื่องยังทำงาน", category: "it", ownerId: 999 } });
const id = created.json?.id;
check("แจ้งซ่อม → 201 + Location + owner เป็นคนที่ login", created.status === 201 && created.headers.get("location") === `/api/tickets/${id}` && created.json.ownerName === "Alice");

// 5) สิทธิ์
check("Bob ดู ticket ของ Alice → 404 (ไม่บอกว่ามีอยู่)", (await bob(`/api/tickets/${id}`)).status === 404);
check("Bob ไม่เห็น ticket ของ Alice ในรายการ", !(await bob("/api/tickets")).json.items.some((t) => t.id === id));
check("Alice เปลี่ยนสถานะเอง → 403", (await alice(`/api/tickets/${id}`, { method: "PATCH", body: { status: "resolved" } })).status === 403);
check("agent เห็น ticket ของทุกคน", (await agent("/api/tickets?q=" + encodeURIComponent("จอคอม"))).json.items.some((t) => t.id === id));

// 6) workflow
const take = await agent(`/api/tickets/${id}`, { method: "PATCH", body: { status: "in_progress", assigneeId: login.json.id } });
check("agent รับงาน → in_progress + ความคิดเห็นระบบ", take.status === 200 && take.json.status === "in_progress" && take.json.comments.at(-1).body.includes("กำลังดำเนินการ"));
check("Alice แก้หัวข้อหลังเริ่มงานแล้ว → 409", (await alice(`/api/tickets/${id}`, { method: "PATCH", body: { title: "แก้หัวข้อใหม่นะ" } })).status === 409);
const c = await alice(`/api/tickets/${id}/comments`, { method: "POST", body: { body: "<script>alert(1)</script> ขอบคุณครับ" } });
check("Alice ตอบกลับ → 201", c.status === 201 && c.json.length === 2);
await agent(`/api/tickets/${id}`, { method: "PATCH", body: { status: "closed" } });
check("ปิดงานแล้วตอบไม่ได้ → 409", (await alice(`/api/tickets/${id}/comments`, { method: "POST", body: { body: "ยังเสียอยู่" } })).status === 409);

// 7) หน้าเว็บ SSR + XSS
const html = (await alice(`/tickets/${id}`)).text;
check("หน้า ticket render บน server พร้อมข้อมูลจริง", html.includes("จอคอมดับเอง") && html.includes("ปิดงาน"));
check("ข้อความ <script> ถูก escape ไม่กลายเป็น tag", !html.includes("<script>alert(1)</script>") && html.includes("&lt;script&gt;"));
check("หน้า ticket ที่ไม่มี → 404", (await alice("/tickets/999999")).status === 404);
check("security headers", (await anon("/")).headers.get("x-frame-options") === "DENY");

// 8) ค้นหา + แบ่งหน้า + SQL injection
for (let i = 1; i <= 11; i++) {
  await bob("/api/tickets", { method: "POST", body: { title: `ปัญหาทดสอบ ${i}`, body: "รายละเอียดทดสอบการแบ่งหน้า", category: "other" } });
}
const p1 = (await bob("/api/tickets")).json;
const p2 = (await bob("/api/tickets?page=2")).json;
check("แบ่งหน้า 10 ต่อหน้า (11 เรื่อง → 2 หน้า)", p1.items.length === 10 && p2.items.length === 1 && p1.pages === 2);
check("ค้นด้วย ' OR 1=1 -- ไม่หลุดข้อมูล", (await bob("/api/tickets?q=" + encodeURIComponent("' OR 1=1 --"))).json.total === 0);
check("ค้นด้วย % ไม่กลายเป็น wildcard", (await bob("/api/tickets?q=%25")).json.total === 0);

// 9) logout ลบ session จริง
await alice("/api/auth/logout", { method: "POST" });
check("หลัง logout ใช้ cookie เดิมไม่ได้", (await alice("/api/tickets")).status === 401);

console.log(`\nผ่านทั้งหมด ${passed} ข้อ`);
