import { z } from 'zod';
export const signupSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password: z.string().min(8).max(128) }).strict();
export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) }).strict();
