// GET /api/tickets/:id — ticket พร้อมความคิดเห็น
export default defineEventHandler((event) => {
  const user = requireUser(event);
  const ticket = getVisibleTicket(user, ticketIdParam(event));
  return { ...ticket, comments: listComments(ticket.id) };
});
