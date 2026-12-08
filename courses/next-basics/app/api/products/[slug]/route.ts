import { NextResponse } from "next/server";
import { getProduct } from "@/lib/products";

// dynamic segment ใน Route Handler ใช้เหมือนหน้า: params เป็น Promise
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(product);
}
