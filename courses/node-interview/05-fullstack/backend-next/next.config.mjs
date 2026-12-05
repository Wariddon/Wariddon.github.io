/** @type {import('next').NextConfig} */
const nextConfig = {
  // backend นี้ใช้เป็น API อย่างเดียว ไม่ต้องมีอะไรพิเศษ
  // ตัวอย่างถ้าอยาก proxy ไป service อื่น:
  // async rewrites() { return [{ source: '/legacy/:path*', destination: 'http://localhost:4001/:path*' }]; },
};

export default nextConfig;
