import Link from "next/link";
import { getProducts } from "@/lib/products";

// ISR: สร้าง HTML ครั้งเดียวแล้วใช้ซ้ำ ผ่านไป 60 วินาทีค่อยสร้างใหม่เบื้องหลัง (คนแรกหลังหมดอายุยังได้ของเก่าทันที)
export const revalidate = 60;

// Server Component (ค่าเริ่มต้นของทุกไฟล์ใน app/) — เป็น async แล้ว await ข้อมูลได้ตรง ๆ ไม่ต้อง useEffect
export default async function HomePage() {
  const coffee = await getProducts({ category: "coffee" });
  return (
    <>
      <h1>ร้านกาแฟบ้าน ๆ ที่สร้างด้วย Next.js</h1>
      <p className="muted">หน้านี้ render บน server: browser ได้ HTML ที่มีรายการสินค้าแล้ว</p>
      <h2>กาแฟแนะนำ</h2>
      <ul className="grid">
        {coffee.map((p) => (
          <li key={p.slug} className="card">
            <h3><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
            <span>{p.price} บาท</span>
          </li>
        ))}
      </ul>
      <p><Link href="/products">ดูสินค้าทั้งหมด →</Link></p>
    </>
  );
}
