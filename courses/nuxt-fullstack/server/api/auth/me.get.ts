// GET /api/auth/me — ผู้ใช้ปัจจุบัน หรือ null ถ้ายังไม่ login
export default defineEventHandler((event) => getSessionUser(event));
