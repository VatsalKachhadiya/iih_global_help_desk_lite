import { z } from 'zod';
export const userListSchema = z.object({ search: z.string().trim().max(120).optional(), role: z.enum(['employee','agent','admin']).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(10) }).strict();
export const roleSchema = z.object({ role: z.enum(['employee','agent','admin']) }).strict();
