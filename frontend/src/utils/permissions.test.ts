import { describe, expect, it } from 'vitest';
import { canDeleteTicket, canManageTicket } from './permissions';
import type { Ticket, User } from '../types';

const employee: User = { id: 'one', name: 'One', email: 'one@example.com', role: 'employee', createdAt: '' };
const agent: User = { ...employee, id: 'two', role: 'agent' };
const ticket = { createdBy: { _id: 'one' }, status: 'open' } as Ticket;
describe('ticket control permissions', () => {
  it('only shows management controls to staff', () => { expect(canManageTicket(employee)).toBe(false); expect(canManageTicket(agent)).toBe(true); });
  it('only shows deletion for the owner while open', () => {
    expect(canDeleteTicket(employee, ticket)).toBe(true);
    expect(canDeleteTicket(agent, ticket)).toBe(false);
    expect(canDeleteTicket(employee, { ...ticket, status: 'resolved' })).toBe(false);
  });
});
