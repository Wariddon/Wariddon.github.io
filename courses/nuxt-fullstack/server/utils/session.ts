import { createHash, randomBytes } from "node:crypto";
import type { H3Event } from "h3";

const COOKIE = "fixit_session";
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type SessionUser = { id: number; email: string; name: string; role: "user" | "agent" };

export function createSession(event: H3Event, userId: number) {
  const db = useDb();
  const days = Number(useRuntimeConfig().sessionDays) || 7;
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + days * 86_400_000);
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(
    hashToken(token),
    userId,
    expires.toISOString().replace("T", " ").slice(0, 19),
  );
  setCookie(event, COOKIE, token, {
    httpOnly: true, // JavaScript ในหน้าเว็บอ่านไม่ได้ กัน XSS ขโมย session
    sameSite: "lax", // เว็บอื่นส่ง POST มาพร้อม cookie นี้ไม่ได้ (กัน CSRF แบบพื้นฐาน)
    secure: !import.meta.dev,
    path: "/",
    expires,
  });
}

export function getSessionUser(event: H3Event): SessionUser | null {
  if (event.context.user !== undefined) return event.context.user;
  const token = getCookie(event, COOKIE);
  const user = token
    ? ((useDb()
        .prepare(
          `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
           WHERE s.id = ? AND s.expires_at > datetime('now')`,
        )
        .get(hashToken(token)) as SessionUser | undefined) ?? null)
    : null;
  event.context.user = user;
  return user;
}

export function requireUser(event: H3Event, role?: SessionUser["role"]): SessionUser {
  const user = getSessionUser(event);
  if (!user) throw createError({ statusCode: 401, statusMessage: "Please sign in" });
  if (role && user.role !== role) throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  return user;
}

export function destroySession(event: H3Event) {
  const token = getCookie(event, COOKIE);
  if (token) useDb().prepare("DELETE FROM sessions WHERE id = ?").run(hashToken(token));
  deleteCookie(event, COOKIE, { path: "/" });
}
