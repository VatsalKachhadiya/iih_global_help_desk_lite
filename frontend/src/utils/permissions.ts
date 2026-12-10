import type { Ticket, User } from '../types';
export function canManageTicket(user: User): boolean { return user.role === 'agent' || user.role === 'admin'; }
export function canDeleteTicket(user: User, ticket: Ticket): boolean { return user.id === ticket.createdBy._id && ticket.status === 'open'; }
