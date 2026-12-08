// session แบบง่ายสำหรับเดโม: token สุ่มเก็บในตาราง sessions พร้อมวันหมดอายุ
// งานจริงพิจารณาไลบรารีอย่าง Auth.js หรือ better-auth ที่ทำเรื่องนี้ครบกว่า
import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

export const SESSION_COOKIE = "session";
const MAX_AGE = 60 * 60 * 8; // 8 ชั่วโมง

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false; // ไม่ตั้งรหัส = ปิดการ login ไม่ใช่ปล่อยผ่าน
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession(): Promise<void> {
  const token = randomUUID();
  db.prepare("INSERT INTO sessions (token, expires_at) VALUES (?, ?)").run(token, Date.now() + MAX_AGE * 1000);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript ในหน้าเว็บอ่านไม่ได้ กัน XSS ขโมย
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

// ตรวจของจริง "ใกล้ข้อมูล" ทุกครั้ง — proxy.ts เป็นแค่ด่านหน้า
export async function isLoggedIn(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return !!db.prepare("SELECT 1 FROM sessions WHERE token = ? AND expires_at > ?").get(token, Date.now());
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  store.delete(SESSION_COOKIE);
}
