// ทุกการอ่าน/เขียนข้อมูลร้านอยู่ไฟล์นี้ที่เดียว หน้าเว็บ, Server Action และ Route Handler เรียกผ่านที่นี่
// "server-only" ทำให้ build พังทันทีถ้ามี Client Component เผลอ import ไฟล์นี้
import "server-only";
import { cache } from "react";
import { db } from "./db";

export type Category = "coffee" | "tea" | "bakery";

export type Product = {
  slug: string;
  name: string;
  price: number;
  category: Category;
  description: string;
};

export type Review = { id: number; name: string; rating: number; comment: string; at: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// จำลองว่าฐานข้อมูลช้า 400ms เพื่อให้เห็น loading.tsx
export async function getProducts(filter: { q?: string; category?: string } = {}): Promise<Product[]> {
  await sleep(400);
  if (filter.q === "error") throw new Error("ฐานข้อมูลล่ม (จำลอง)"); // ใช้ทดสอบ error.tsx
  const q = filter.q?.trim().toLowerCase() ?? "";
  // ค่าจากผู้ใช้ส่งเป็น parameter (?) เสมอ ห้ามต่อ string เข้า SQL
  return db
    .prepare(
      `SELECT * FROM products
       WHERE (? = '' OR lower(name) LIKE '%' || ? || '%' OR slug LIKE '%' || ? || '%')
         AND (? = '' OR category = ?)
       ORDER BY rowid`,
    )
    .all(q, q, q, filter.category ?? "", filter.category ?? "") as Product[];
}

// cache() ของ React: เรียกซ้ำด้วย slug เดิมใน request เดียวกัน (generateMetadata + page) query จริงแค่ครั้งเดียว
export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  await sleep(200);
  return (db.prepare("SELECT * FROM products WHERE slug = ?").get(slug) as Product | undefined) ?? null;
});

export function allSlugs(): string[] {
  return (db.prepare("SELECT slug FROM products ORDER BY rowid").all() as { slug: string }[]).map((r) => r.slug);
}

export function addProduct(input: Omit<Product, "slug">): Product {
  const base = input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  let slug = base;
  for (let i = 2; db.prepare("SELECT 1 FROM products WHERE slug = ?").get(slug); i++) slug = `${base}-${i}`;
  const product = { ...input, slug };
  db.prepare("INSERT INTO products (slug, name, price, category, description) VALUES (?, ?, ?, ?, ?)")
    .run(slug, product.name, product.price, product.category, product.description);
  return product;
}

export async function getReviews(slug: string): Promise<Review[]> {
  await sleep(150);
  return db.prepare("SELECT id, name, rating, comment, at FROM reviews WHERE slug = ? ORDER BY id DESC").all(slug) as Review[];
}

export function addReview(slug: string, review: Omit<Review, "id" | "at">): void {
  db.prepare("INSERT INTO reviews (slug, name, rating, comment, at) VALUES (?, ?, ?, ?, ?)")
    .run(slug, review.name, review.rating, review.comment, new Date().toISOString());
}

export function countReviews(): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM reviews").get() as { n: number }).n;
}

export const CATEGORY_LABEL: Record<Category, string> = { coffee: "กาแฟ", tea: "ชา", bakery: "เบเกอรี่" };
