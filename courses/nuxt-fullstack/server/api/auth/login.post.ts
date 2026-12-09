// POST /api/auth/login
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==";

export default defineEventHandler(async (event) => {
  const { email, password } = await parseBody(event, loginSchema);
  const user = useDb()
    .prepare("SELECT id, email, name, role, password_hash AS hash FROM users WHERE email = ?")
    .get(email) as (SessionUser & { hash: string }) | undefined;
  // ตรวจรหัสผ่านเสมอแม้ไม่มีอีเมลนี้ ให้เวลาตอบใกล้กัน และตอบข้อความเดียวกัน
  // (กันคนใช้หน้า login ไล่เช็คว่าอีเมลไหนเป็นสมาชิก)
  const ok = await verifyPassword(password, user?.hash ?? DUMMY_HASH);
  if (!user || !ok) throw createError({ statusCode: 401, statusMessage: "Wrong email or password" });
  createSession(event, user.id);
  return { id: user.id, email: user.email, name: user.name, role: user.role };
});
