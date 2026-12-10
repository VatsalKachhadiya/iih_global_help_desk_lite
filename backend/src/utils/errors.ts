import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { getConfig } from '../config/env.js';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export const asyncHandler = (handler: RequestHandler): RequestHandler => (req, res, next) => { Promise.resolve(handler(req, res, next)).catch(next); };
export const notFound: RequestHandler = (_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Resource not found'));
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  void _next;
  if (error instanceof ApiError) return void res.status(error.status).json({ success: false, message: error.message, code: error.code });
  if (error instanceof ZodError) return void res.status(400).json({ success: false, message: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '), code: 'VALIDATION_ERROR' });
  if (error instanceof mongoose.Error.CastError) return void res.status(400).json({ success: false, message: 'Invalid identifier', code: 'INVALID_ID' });
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) return void res.status(409).json({ success: false, message: 'Record already exists', code: 'CONFLICT' });
  if (getConfig().NODE_ENV !== 'production') console.error(error);
  return void res.status(500).json({ success: false, message: 'Internal server error', code: 'INTERNAL_ERROR' });
};
