import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/admin" } = await searchParams;
  return (
    <>
      <h1>เข้าสู่ระบบหลังร้าน</h1>
      <LoginForm next={next} />
    </>
  );
}
