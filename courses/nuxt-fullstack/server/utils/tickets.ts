import type { Ticket } from "~~/shared/utils/schemas";

// คำสั่ง SQL ของ ticket รวมไว้ที่เดียว: API แต่ละไฟล์เรียกฟังก์ชันเหล่านี้ ไม่เขียน SQL ซ้ำ
const SELECT = `
  SELECT t.id, t.title, t.body, t.category, t.priority, t.status,
         t.owner_id AS ownerId, o.name AS ownerName,
         t.assignee_id AS assigneeId, a.name AS assigneeName,
         t.created_at AS createdAt, t.updated_at AS updatedAt,
         (SELECT COUNT(*) FROM comments c WHERE c.ticket_id = t.id) AS commentCount
  FROM tickets t
  JOIN users o ON o.id = t.owner_id
  LEFT JOIN users a ON a.id = t.assignee_id`;

export const PAGE_SIZE = 10;

export function listTickets(user: SessionUser, f: { q: string; status?: string; page: number; mine?: string }) {
  const where: string[] = [];
  const args: (string | number)[] = [];
  // ผู้ใช้ทั่วไปเห็นเฉพาะของตัวเองเสมอ (ตรวจที่ server ไม่ใช่ซ่อนปุ่มในหน้าเว็บ)
  if (user.role !== "agent" || f.mine) {
    where.push(user.role === "agent" ? "t.assignee_id = ?" : "t.owner_id = ?");
    args.push(user.id);
  }
  if (f.status) {
    where.push("t.status = ?");
    args.push(f.status);
  }
  if (f.q) {
    // ใช้ parameter เสมอ ห้ามต่อ string ลง SQL (SQL injection)
    where.push("(t.title LIKE ? ESCAPE '\\' OR t.body LIKE ? ESCAPE '\\')");
    const like = `%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
    args.push(like, like);
  }
  const clause = where.length ? ` WHERE ${where.join(" AND ")}` : "";
  const db = useDb();
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM tickets t${clause}`).get(...args) as { n: number }).n;
  const items = db
    .prepare(`${SELECT}${clause} ORDER BY t.id DESC LIMIT ? OFFSET ?`)
    .all(...args, PAGE_SIZE, (f.page - 1) * PAGE_SIZE) as Ticket[];
  return { items, total, page: f.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export function getTicket(id: number) {
  return (useDb().prepare(`${SELECT} WHERE t.id = ?`).get(id) as Ticket | undefined) ?? null;
}

/** ดึง ticket ที่ผู้ใช้มีสิทธิ์เห็น: ไม่ใช่ของตัวเองตอบ 404 (ไม่บอกว่ามีอยู่จริง) */
export function getVisibleTicket(user: SessionUser, id: number) {
  const ticket = getTicket(id);
  if (!ticket || (user.role !== "agent" && ticket.ownerId !== user.id)) {
    throw createError({ statusCode: 404, statusMessage: "Ticket not found" });
  }
  return ticket;
}

export function ticketIdParam(event: Parameters<typeof getRouterParam>[0]) {
  const id = Number(getRouterParam(event, "id"));
  if (!Number.isInteger(id) || id < 1) throw createError({ statusCode: 404, statusMessage: "Ticket not found" });
  return id;
}

export function listComments(ticketId: number) {
  return useDb()
    .prepare(
      `SELECT c.id, c.body, c.created_at AS createdAt, u.name AS authorName, u.role AS authorRole
       FROM comments c JOIN users u ON u.id = c.author_id WHERE c.ticket_id = ? ORDER BY c.id`,
    )
    .all(ticketId) as { id: number; body: string; createdAt: string; authorName: string; authorRole: string }[];
}
