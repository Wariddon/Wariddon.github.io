// GET /api/tickets?q=&status=&page=&mine=1
export default defineEventHandler((event) => {
  const user = requireUser(event);
  return listTickets(user, parseQuery(event, ticketListQuery));
});
