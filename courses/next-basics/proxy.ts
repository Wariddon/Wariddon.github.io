import { NextResponse, type NextRequest } from "next/server";

// Next 16: middleware.ts เปลี่ยนชื่อเป็น proxy.ts (ฟังก์ชันชื่อ proxy) รันก่อนทุก request ที่ตรง matcher
// ใช้ทำ redirect/rewrite/ใส่ header แบบเร็ว ๆ — เช็คแค่ "มี cookie ไหม" ไม่ใช่ที่ตรวจสิทธิ์จริง
export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
