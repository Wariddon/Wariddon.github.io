import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { addProduct, getProducts, type Category } from "@/lib/products";

// Route Handler: ไฟล์ route.ts = HTTP API (ไม่มีหน้าเว็บ) → /api/products
// ใช้เมื่อมีคนนอกเรียก (แอปมือถือ, webhook, ระบบอื่น) ส่วนหน้าเว็บของเราเองเรียก lib ตรง ๆ หรือใช้ Server Action
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? undefined;
  const products = await getProducts({ q });
  return NextResponse.json({ data: products, total: products.length });
}

const CATEGORIES: Category[] = ["coffee", "tea", "bakery"];

export async function POST(request: NextRequest) {
  // จริง ๆ ต้องตรวจสิทธิ์ก่อน (เช่น API key หรือ session) — ดูบท proxy/auth
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const { name, price, category, description = "" } = (body ?? {}) as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof name !== "string" || name.trim().length < 2) errors.push("name");
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) errors.push("price");
  if (!CATEGORIES.includes(category as Category)) errors.push("category");
  if (errors.length) return NextResponse.json({ error: "validation_error", fields: errors }, { status: 422 });

  const product = addProduct({
    name: (name as string).trim(),
    price: price as number,
    category: category as Category,
    description: String(description),
  });
  revalidatePath("/"); // หน้าแรกเป็น ISR — สั่งสร้างใหม่ทันทีไม่ต้องรอครบ 60 วินาที
  return NextResponse.json(product, { status: 201, headers: { Location: `/api/products/${product.slug}` } });
}
