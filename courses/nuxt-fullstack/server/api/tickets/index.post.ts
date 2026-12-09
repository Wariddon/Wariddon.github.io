// POST /api/tickets — แจ้งซ่อมใหม่ owner คือคนที่ login อยู่ (ไม่รับ ownerId จาก body)
export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const input = await parseBody(event, ticketCreateSchema);
  const { lastInsertRowid } = useDb()
    .prepare("INSERT INTO tickets (title, body, category, priority, owner_id) VALUES (?, ?, ?, ?, ?)")
    .run(input.title, input.body, input.category, input.priority, user.id);
  const ticket = getTicket(Number(lastInsertRowid))!;
  setResponseStatus(event, 201);
  setHeader(event, "location", `/api/tickets/${ticket.id}`);
  return ticket;
});
