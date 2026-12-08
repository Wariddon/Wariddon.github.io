"use server"; // ทุกฟังก์ชันในไฟล์นี้เป็น Server Action: เรียกจาก form/client ได้ แต่รันบน server เท่านั้น

import { revalidatePath } from "next/cache";
import { addReview, getProduct } from "@/lib/products";

export type ReviewState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  values?: { name: string; rating: string; comment: string }; // ส่งค่ากลับไปเติมฟอร์ม (React 19 ล้างฟอร์มหลัง submit)
};

// ⚠ Server Action คือ HTTP endpoint สาธารณะ ใครก็ยิงตรงได้ — ต้อง validate และเช็คสิทธิ์เองทุกครั้ง
export async function submitReview(slug: string, _prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const name = String(formData.get("name") ?? "").trim();
  const comment = String(formData.get("comment") ?? "").trim();
  const rating = Number(formData.get("rating"));

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "กรอกชื่ออย่างน้อย 2 ตัวอักษร";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "ให้คะแนน 1–5";
  if (comment.length < 3 || comment.length > 300) errors.comment = "รีวิว 3–300 ตัวอักษร";
  const values = { name, rating: String(formData.get("rating") ?? "5"), comment };
  if (!(await getProduct(slug))) return { ok: false, message: "ไม่พบสินค้า" };
  if (Object.keys(errors).length) return { ok: false, message: "ข้อมูลไม่ถูกต้อง", errors, values };

  addReview(slug, { name, rating, comment });
  revalidatePath(`/products/${slug}`); // ล้าง cache ของหน้านี้ ให้คนถัดไปเห็นรีวิวใหม่
  return { ok: true, message: "ขอบคุณสำหรับรีวิว" };
}
