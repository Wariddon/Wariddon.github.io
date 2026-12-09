// POST /api/tickets/:id/comments — เจ้าของหรือ agent ตอบได้ ปิดงานแล้วตอบไม่ได้
export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const ticket = getVisibleTicket(user, ticketIdParam(event));
  if (ticket.status === "closed") throw createError({ statusCode: 409, statusMessage: "Ticket is closed" });
  const { body } = await parseBody(event, commentSchema);
  useDb().prepare("INSERT INTO comments (ticket_id, author_id, body) VALUES (?, ?, ?)").run(ticket.id, user.id, body);
  setResponseStatus(event, 201);
  return listComments(ticket.id);
});
