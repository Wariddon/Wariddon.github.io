import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_LABEL, getProducts } from "@/lib/products";

export const metadata: Metadata = { title: "สินค้า" };

// โฟลเดอร์ (shop) ในวงเล็บคือ route group: ใช้จัดไฟล์ ไม่โผล่ใน URL → หน้านี้คือ /products
// searchParams เป็น Promise (Next 15+) ต้อง await ก่อนใช้ และการอ่านมันทำให้หน้านี้ render ทุก request
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q = "", category = "" } = await searchParams;
  const products = await getProducts({ q, category });

  return (
    <>
      <h1>สินค้าทั้งหมด</h1>
      {/* form แบบ GET ธรรมดา: ทำงานได้แม้ JavaScript ยังโหลดไม่เสร็จ แล้วเปลี่ยนเป็น ?q=...&category=... */}
      <form className="row" action="/products">
        <input name="q" defaultValue={q} placeholder="ค้นหาเมนู" aria-label="ค้นหาเมนู" />
        <select name="category" defaultValue={category} aria-label="หมวด">
          <option value="">ทุกหมวด</option>
          {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button>ค้นหา</button>
      </form>

      {products.length === 0 ? (
        <p className="muted">ไม่พบเมนูที่ค้นหา</p>
      ) : (
        <ul className="grid">
          {products.map((p) => (
            <li key={p.slug} className="card">
              <h3><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
              <span className="muted">{CATEGORY_LABEL[p.category]}</span> · {p.price} บาท
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
