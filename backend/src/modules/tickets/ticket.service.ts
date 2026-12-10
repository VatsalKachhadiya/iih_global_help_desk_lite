import { ApiError } from '../../utils/errors.js';
import { emitTicket } from '../../socket/index.js';
import { escapeSearch } from '../../utils/search.js';
import type { UserDocument } from '../users/user.model.js';
import { Ticket, type ITicket, type TicketStatus } from './ticket.model.js';
import type { z } from 'zod';
import type { createTicketSchema, listSchema } from './ticket.schema.js';

const userFields = 'name email role';
function canView(ticket: ITicket, user: UserDocument): boolean { return user.role !== 'employee' || String(ticket.createdBy) === String(user._id); }
export async function getTicket(id: string, user: UserDocument) {
  const ticket = await Ticket.findById(id).populate('createdBy assignedTo', userFields).populate('comments.author', userFields);
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  const owner = typeof ticket.createdBy === 'object' && '_id' in ticket.createdBy ? String(ticket.createdBy._id) : String(ticket.createdBy);
  if (user.role === 'employee' && owner !== String(user._id)) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  return ticket;
}
export async function listTickets(input: z.infer<typeof listSchema>, user: UserDocument) {
  const filter: Record<string, unknown> = {};
  if (user.role === 'employee') filter.createdBy = user._id;
  if (input.status) filter.status = input.status;
  if (input.priority) filter.priority = input.priority;
  if (input.search) filter.title = { $regex: escapeSearch(input.search), $options: 'i' };
  const [items, total] = await Promise.all([
    Ticket.find(filter).sort({ createdAt: -1, _id: -1 }).skip((input.page - 1) * input.limit).limit(input.limit).populate('createdBy assignedTo', userFields),
    Ticket.countDocuments(filter),
  ]);
  return { items, total, page: input.page, limit: input.limit, totalPages: Math.ceil(total / input.limit) };
}
export async function getTicketStats(user: UserDocument) {
  const filter = user.role === 'employee' ? { createdBy: user._id } : {};
  const [statuses, priorities, recent] = await Promise.all([
    Ticket.aggregate<{ _id: TicketStatus; count: number }>([{ $match: filter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate<{ _id: string; count: number }>([{ $match: filter }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Ticket.find(filter).sort({ createdAt: -1, _id: -1 }).limit(5).select('title status priority createdAt'),
  ]);
  const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
  const byPriority = { low: 0, medium: 0, high: 0 };
  for (const item of statuses) byStatus[item._id] = item.count;
  for (const item of priorities) if (item._id in byPriority) byPriority[item._id as keyof typeof byPriority] = item.count;
  return { total: Object.values(byStatus).reduce((sum, count) => sum + count, 0), byStatus, byPriority, recent };
}
export async function createTicket(input: z.infer<typeof createTicketSchema>, user: UserDocument) {
  const ticket = await Ticket.create({ ...input, createdBy: user._id });
  const result = await getTicket(String(ticket._id), user);
  emitTicket('ticket:created', String(user._id), { id: result.id, actorId: String(user._id) });
  return result;
}
export async function changeStatus(id: string, status: TicketStatus, user: UserDocument) {
  const ticket = await Ticket.findByIdAndUpdate(id, { $set: { status } }, { returnDocument: 'after' });
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  emitTicket('ticket:updated', String(ticket.createdBy), { id: ticket.id, status, actorId: String(user._id) });
  return getTicket(id, user);
}
export async function assignToMe(id: string, user: UserDocument) {
  const ticket = await Ticket.findByIdAndUpdate(id, { $set: { assignedTo: user._id } }, { returnDocument: 'after' });
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  emitTicket('ticket:assigned', String(ticket.createdBy), { id: ticket.id, actorId: String(user._id) });
  return getTicket(id, user);
}
export async function addComment(id: string, text: string, user: UserDocument) {
  const filter: Record<string, unknown> = { _id: id };
  if (user.role === 'employee') filter.createdBy = user._id;
  const ticket = await Ticket.findOneAndUpdate(filter, { $push: { comments: { text, author: user._id, createdAt: new Date() } } }, { returnDocument: 'after' });
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  emitTicket('comment:added', String(ticket.createdBy), { id: ticket.id, actorId: String(user._id) });
  return getTicket(id, user);
}
export async function deleteTicket(id: string, user: UserDocument): Promise<void> {
  const existing = await Ticket.findById(id);
  if (!existing || !canView(existing, user)) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  if (String(existing.createdBy) !== String(user._id)) throw new ApiError(403, 'FORBIDDEN', 'Only the owner can delete a ticket');
  if (existing.status !== 'open') throw new ApiError(409, 'NOT_OPEN', 'Only open tickets can be deleted');
  const deleted = await Ticket.findOneAndDelete({ _id: id, createdBy: user._id, status: 'open' });
  if (!deleted) throw new ApiError(409, 'NOT_OPEN', 'Ticket changed before deletion');
  emitTicket('ticket:deleted', String(user._id), { id, actorId: String(user._id) });
}
