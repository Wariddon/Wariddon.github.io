import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "เกี่ยวกับเรา", // ได้ "เกี่ยวกับเรา | Baan Coffee" จาก template ใน layout
  description: "เรื่องราวของร้าน Baan Coffee",
};

// หน้าไม่มีข้อมูลเปลี่ยน → Next สร้างเป็น HTML ตอน build (static) ส่งเร็วที่สุด
export default function AboutPage() {
  return (
    <>
      <h1>เกี่ยวกับเรา</h1>
      <p>ร้านเล็ก ๆ ที่คั่วเมล็ดเองทุกสัปดาห์ ไฟล์นี้คือ app/about/page.tsx → URL /about</p>
    </>
  );
}
