// PATCH /api/tickets/:id
// - เจ้าของแก้ title/body ได้เฉพาะตอนยัง open
// - agent เปลี่ยน status และ assignee ได้ ทุกการเปลี่ยนสถานะบันทึกเป็นความคิดเห็นระบบ
export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const ticket = getVisibleTicket(user, ticketIdParam(event));
  const input = await parseBody(event, ticketUpdateSchema);
  const isAgent = user.role === "agent";

  if ((input.status !== undefined || input.assigneeId !== undefined) && !isAgent) {
    throw createError({ statusCode: 403, statusMessage: "Only agents can change status or assignee" });
  }
  if ((input.title !== undefined || input.body !== undefined) && (ticket.ownerId !== user.id || ticket.status !== "open")) {
    throw createError({ statusCode: 409, statusMessage: "Only the owner can edit, and only while the ticket is open" });
  }
  if (input.assigneeId) {
    const agent = useDb().prepare("SELECT 1 FROM users WHERE id = ? AND role = 'agent'").get(input.assigneeId);
    if (!agent) throw createError({ statusCode: 422, statusMessage: "Invalid input", data: { fields: { assigneeId: ["ต้องเป็นเจ้าหน้าที่"] } } });
  }

  const db = useDb();
  transaction(db, () => {
    const sets: string[] = [];
    const args: (string | number | null)[] = [];
    for (const [col, val] of [["title", input.title], ["body", input.body], ["status", input.status], ["assignee_id", input.assigneeId]] as const) {
      if (val !== undefined) {
        sets.push(`${col} = ?`);
        args.push(val);
      }
    }
    db.prepare(`UPDATE tickets SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...args, ticket.id);
    if (input.status && input.status !== ticket.status) {
      db.prepare("INSERT INTO comments (ticket_id, author_id, body) VALUES (?, ?, ?)").run(
        ticket.id,
        user.id,
        `เปลี่ยนสถานะ: ${STATUS_LABEL[ticket.status]} → ${STATUS_LABEL[input.status]}`,
      );
    }
  });
  return { ...getTicket(ticket.id)!, comments: listComments(ticket.id) };
});
