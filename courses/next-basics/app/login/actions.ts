"use server";

import { redirect } from "next/navigation";
import { checkPassword, createSession, destroySession } from "@/lib/session";

export async function login(_prev: string, formData: FormData): Promise<string> {
  if (!checkPassword(String(formData.get("password") ?? ""))) return "รหัสผ่านไม่ถูกต้อง";
  await createSession();
  const next = String(formData.get("next") ?? "/admin");
  // กัน open redirect: รับเฉพาะ path ภายในเว็บเราเอง
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/");
}
