import { z } from 'zod';
export const idSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier') });
export const createTicketSchema = z.object({ title: z.string().trim().min(5).max(120), description: z.string().trim().min(1).max(10000), priority: z.enum(['low', 'medium', 'high']).default('medium') }).strict();
export const statusSchema = z.object({ status: z.enum(['open', 'in_progress', 'resolved', 'closed']) }).strict();
export const commentSchema = z.object({ text: z.string().trim().min(1).max(5000) }).strict();
export const listSchema = z.object({ search: z.string().trim().max(120).optional(), status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(), priority: z.enum(['low', 'medium', 'high']).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(10) }).strict();
