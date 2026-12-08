// ทดสอบแอปที่รันอยู่ (npm run build แล้ว npm start) แบบไม่ต้องลงไลบรารีเพิ่ม
// ใช้: node scripts/smoke.mjs   (หรือ BASE=http://localhost:3200 node scripts/smoke.mjs)
const BASE = process.env.BASE ?? "http://localhost:3200";
let failed = 0;

function check(label, ok, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed++;
}
const get = (path, init) => fetch(BASE + path, { redirect: "manual", ...init });
const title = (html) => html.match(/<title>(.*?)<\/title>/)?.[1];

// หน้าเว็บ + metadata
let res = await get("/");
let html = await res.text();
check("/ ได้ 200 และมีเมนูใน HTML (render บน server)", res.status === 200 && html.includes("ลาเต้"), title(html));

html = await (await get("/about")).text();
check("title template ของ /about", title(html) === "เกี่ยวกับเรา | Baan Coffee", title(html));

html = await (await get(`/products?q=${encodeURIComponent("ชา")}`)).text();
check("ค้นหา ?q=ชา เจอชาไทย ไม่มีลาเต้", html.includes("ชาไทย") && !html.includes(">ลาเต้<"));

res = await get("/products/latte");
html = await res.text();
check("dynamic route /products/latte", res.status === 200 && title(html) === "ลาเต้ | Baan Coffee", title(html));
check("canonical ของหน้าสินค้า", html.includes('rel="canonical" href="http://localhost:3200/products/latte"'));

res = await get("/products/unknown");
html = await res.text();
check("สินค้าที่ไม่มี → 404 + not-found ของสินค้า", res.status === 404 && html.includes("ไม่พบสินค้านี้"), String(res.status));

res = await get("/no-such-page");
check("URL ที่ไม่มี → 404", res.status === 404, String(res.status));

// Route Handlers
let json = await (await get("/api/products?q=latte")).json();
check("GET /api/products?q=latte", json.total === 1 && json.data[0].slug === "latte", JSON.stringify(json.data.map((p) => p.slug)));

res = await get("/api/products", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "x", price: -1 }) });
json = await res.json();
check("POST ข้อมูลผิด → 422 บอกฟิลด์", res.status === 422 && json.fields.join() === "name,price,category", `${res.status} ${json.fields}`);

res = await get("/api/products", { method: "POST", headers: { "content-type": "application/json" }, body: "{bad json" });
check("POST JSON พัง → 400", res.status === 400, String(res.status));

res = await get("/api/products", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Mocha", price: 70, category: "coffee" }),
});
json = await res.json();
check("POST ถูกต้อง → 201 + Location", res.status === 201 && res.headers.get("location") === `/api/products/${json.slug}`, res.headers.get("location"));

res = await get("/api/products/unknown");
check("GET /api/products/unknown → 404 JSON", res.status === 404 && (await res.json()).error === "not_found");

// proxy.ts + ตรวจ session ซ้ำ
res = await get("/admin");
check("/admin ไม่มี cookie → proxy redirect ไป /login", res.status === 307 && res.headers.get("location")?.includes("/login?next=%2Fadmin"), `${res.status} ${res.headers.get("location")}`);

res = await get("/admin", { headers: { cookie: "session=fake" } });
check("cookie ปลอมผ่าน proxy ได้ แต่หน้า admin ตรวจซ้ำแล้วไล่ไป login", [303, 307].includes(res.status) && res.headers.get("location")?.startsWith("/login"), `${res.status} ${res.headers.get("location")}`);

// SEO files
html = await (await get("/sitemap.xml")).text();
check("sitemap.xml มีหน้าสินค้า", html.includes("/products/cold-brew"));
html = await (await get("/robots.txt")).text();
check("robots.txt ห้าม /admin", html.includes("Disallow: /admin"));

console.log(failed ? `\n✗ พัง ${failed} ข้อ` : "\n✓ ผ่านทุกข้อ");
process.exit(failed ? 1 : 0);
