// POST /api/auth/register — สมัครสมาชิก (ได้ role user เสมอ ห้ามรับ role จาก body)
export default defineEventHandler(async (event) => {
  const input = await parseBody(event, registerSchema);
  const db = useDb();
  const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(input.email);
  if (exists) {
    throw createError({ statusCode: 409, statusMessage: "Email already registered", data: { fields: { email: ["อีเมลนี้สมัครแล้ว"] } } });
  }
  const hash = await hashPassword(input.password);
  const { lastInsertRowid } = db
    .prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)")
    .run(input.email, input.name, hash);
  createSession(event, Number(lastInsertRowid));
  setResponseStatus(event, 201);
  return { id: Number(lastInsertRowid), email: input.email, name: input.name, role: "user" as const };
});
