import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { getConfig } from '../config/env.js';
import { ApiError } from '../utils/errors.js';
import { ok } from '../utils/http.js';

export const csrfToken: RequestHandler = (_req, res) => {
  const token = randomBytes(32).toString('hex');
  res.setHeader('Cache-Control', 'no-store');
  res.cookie('hd_csrf', token, { httpOnly: true, secure: getConfig().COOKIE_SECURE === 'true', sameSite: 'lax', path: '/' });
  ok(res, { token });
};
export const requireCsrf: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin && origin !== getConfig().CLIENT_URL) return next(new ApiError(403, 'CSRF_DENIED', 'Request origin is not allowed'));
  const cookie = req.cookies?.hd_csrf as string | undefined;
  const header = req.get('x-csrf-token');
  if (!cookie || !header || cookie.length !== header.length || !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) return next(new ApiError(403, 'CSRF_DENIED', 'Security token is missing or invalid'));
  next();
};
