"use client"; // ต้องเป็น Client Component เพราะใช้ hook usePathname (อ่าน URL ใน browser)

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`); // /products/latte ยังไฮไลต์ "สินค้า"
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={active ? "active" : undefined}>
      {children}
    </Link>
  );
}
