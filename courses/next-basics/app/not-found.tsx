import Link from "next/link";

// แสดงเมื่อไม่มี route ตรงกับ URL หรือเรียก notFound() แล้วไม่มี not-found.tsx ที่ใกล้กว่า
export default function NotFound() {
  return (
    <>
      <h1>ไม่พบหน้านี้</h1>
      <p><Link href="/">กลับหน้าแรก</Link></p>
    </>
  );
}
