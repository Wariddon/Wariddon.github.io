import Link from "next/link";

// ใกล้กว่า app/not-found.tsx จึงถูกใช้เมื่อหน้าสินค้าเรียก notFound()
export default function ProductNotFound() {
  return (
    <>
      <h1>ไม่พบสินค้านี้</h1>
      <p>เมนูอาจถูกถอดออกแล้ว <Link href="/products">ดูเมนูทั้งหมด</Link></p>
    </>
  );
}
