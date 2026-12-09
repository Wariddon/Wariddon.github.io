// POST /api/auth/logout — ลบ session ในฐานข้อมูลด้วย ไม่ใช่แค่ลบ cookie
export default defineEventHandler((event) => {
  destroySession(event);
  return { ok: true };
});
