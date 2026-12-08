import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/add-to-cart";
import ReviewForm from "@/components/review-form";
import { allSlugs, CATEGORY_LABEL, getProduct, getReviews } from "@/lib/products";

type Props = { params: Promise<{ slug: string }> }; // [slug] → params.slug, เป็น Promise ตั้งแต่ Next 15

// สร้างหน้าของทุก slug ไว้ตอน build (SSG) — slug ใหม่ที่ไม่อยู่ในรายการยัง render ตอนขอได้
export function generateStaticParams() {
  return allSlugs().map((slug) => ({ slug }));
}

// title/description แต่ละสินค้าไม่ซ้ำกัน — สำคัญกับ SEO และตอนแชร์ลิงก์
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug); // เรียกซ้ำกับใน page ได้ เพราะ getProduct ห่อด้วย cache() จึง query จริงครั้งเดียว
  if (!product) return { title: "ไม่พบสินค้า" };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title: product.name, description: product.description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  // ดึงสองอย่างพร้อมกัน ไม่ใช่ทีละอย่าง (waterfall): รวมเวลา = ตัวที่ช้าสุด ไม่ใช่ผลบวก
  const [product, reviews] = await Promise.all([getProduct(slug), getReviews(slug)]);
  if (!product) notFound(); // โยนให้ not-found.tsx ที่ใกล้ที่สุด + ตอบ 404

  return (
    <article>
      <p><Link href="/products">← สินค้าทั้งหมด</Link></p>
      <h1>{product.name}</h1>
      <p className="muted">{CATEGORY_LABEL[product.category]} · {product.description}</p>
      <p><strong>{product.price} บาท</strong></p>
      {/* ส่งแค่ข้อมูลที่ client ต้องใช้ (serializable) ไม่ส่งทั้ง object หรือฟังก์ชัน */}
      <AddToCart name={product.name} price={product.price} />

      <h2>รีวิว ({reviews.length})</h2>
      <ul>
        {reviews.map((r) => (
          <li key={r.id}>
            {"★".repeat(r.rating)} <strong>{r.name}</strong>: {r.comment}
          </li>
        ))}
      </ul>
      <ReviewForm slug={product.slug} />
    </article>
  );
}
