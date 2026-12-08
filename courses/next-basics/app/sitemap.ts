import type { MetadataRoute } from "next";
import { allSlugs } from "@/lib/products";

const BASE = process.env.SITE_URL ?? "http://localhost:3200";

// สร้าง /sitemap.xml ให้ search engine รู้จักทุกหน้า
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/products`, changeFrequency: "daily" },
    { url: `${BASE}/about`, changeFrequency: "yearly" },
    ...allSlugs().map((slug) => ({ url: `${BASE}/products/${slug}` })),
  ];
}
