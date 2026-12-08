import type { Metadata } from "next";
import Link from "next/link";
import NavLink from "@/components/nav-link";
import "./globals.css";

// metadata ของ root layout เป็นค่าเริ่มต้นของทุกหน้า หน้าย่อยเขียนทับเฉพาะส่วนที่ต้องการ
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3200"),
  title: { default: "Baan Coffee", template: "%s | Baan Coffee" }, // หน้าย่อยตั้ง title: "สินค้า" → "สินค้า | Baan Coffee"
  description: "ร้านกาแฟตัวอย่างสำหรับเรียน Next.js App Router",
  openGraph: { siteName: "Baan Coffee", locale: "th_TH", type: "website" },
};

// layout ไม่ถูก render ใหม่ตอนเปลี่ยนหน้า (state ใน header ยังอยู่) มีแค่ {children} ที่เปลี่ยน
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            {process.env.NEXT_PUBLIC_SHOP_NAME ?? "Baan Coffee"}
          </Link>
          <nav>
            <NavLink href="/products">สินค้า</NavLink>
            <NavLink href="/about">เกี่ยวกับเรา</NavLink>
            <NavLink href="/admin">หลังร้าน</NavLink>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
