import type { MetadataRoute } from "next";

// สร้าง /robots.txt: ห้าม index หน้าหลังร้านและ API
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/api/"] },
    sitemap: `${process.env.SITE_URL ?? "http://localhost:3200"}/sitemap.xml`,
  };
}
