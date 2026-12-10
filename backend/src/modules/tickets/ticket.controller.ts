import { z } from 'zod';
import { asyncHandler } from '../../utils/errors.js';
import { ok } from '../../utils/http.js';
import { addComment, assignToMe, changeStatus, createTicket, deleteTicket, getTicket, getTicketStats, listTickets } from './ticket.service.js';
import { commentSchema, createTicketSchema, idSchema, listSchema, statusSchema } from './ticket.schema.js';

export const createTicketController = asyncHandler(async (req, res) => ok(res, await createTicket(createTicketSchema.parse(req.body), req.user!), 'Ticket created', 201));
export const listTicketsController = asyncHandler(async (req, res) => ok(res, await listTickets(listSchema.parse(req.query), req.user!)));
export const ticketStatsController = asyncHandler(async (req, res) => ok(res, await getTicketStats(req.user!)));
export const getTicketController = asyncHandler(async (req, res) => ok(res, await getTicket(idSchema.parse(req.params).id, req.user!)));
export const statusController = asyncHandler(async (req, res) => ok(res, await changeStatus(idSchema.parse(req.params).id, statusSchema.parse(req.body).status, req.user!), 'Status updated'));
export const assignController = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params).id;
  z.object({}).strict().parse(req.body ?? {});
  ok(res, await assignToMe(id, req.user!), 'Ticket assigned');
});
export const commentController = asyncHandler(async (req, res) => ok(res, await addComment(idSchema.parse(req.params).id, commentSchema.parse(req.body).text, req.user!), 'Comment added', 201));
export const deleteTicketController = asyncHandler(async (req, res) => { await deleteTicket(idSchema.parse(req.params).id, req.user!); ok(res, null, 'Ticket deleted'); });
