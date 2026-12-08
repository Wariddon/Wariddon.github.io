import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logout } from "@/app/login/actions";
import { allSlugs, countReviews } from "@/lib/products";
import { isLoggedIn } from "@/lib/session";

export const metadata: Metadata = { title: "หลังร้าน", robots: { index: false } };

export default async function AdminPage() {
  // proxy.ts ปล่อยผ่านเพราะ "มี cookie" แต่ cookie ปลอมได้ → ตรวจ session จริงอีกครั้งที่นี่
  if (!(await isLoggedIn())) redirect("/login?next=/admin");
  return (
    <>
      <h1>หลังร้าน</h1>
      <p>สินค้า {allSlugs().length} รายการ · รีวิวทั้งหมด {countReviews()} รายการ</p>
      <form action={logout}><button>ออกจากระบบ</button></form>
    </>
  );
}
