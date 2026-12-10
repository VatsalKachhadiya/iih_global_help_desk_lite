import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getConfig } from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { User, type Role } from '../modules/users/user.model.js';

export const authenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.hd_auth as string | undefined;
  if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in');
  let payload: JwtPayload;
  try { payload = jwt.verify(token, getConfig().JWT_SECRET) as JwtPayload; }
  catch { throw new ApiError(401, 'SESSION_EXPIRED', 'Session expired. Please sign in again'); }
  if (typeof payload.sub !== 'string' || !mongoose.isValidObjectId(payload.sub)) throw new ApiError(401, 'INVALID_SESSION', 'Invalid session');
  const user = await User.findById(payload.sub).select('+authVersion');
  if (!user || user.authVersion !== payload.version) throw new ApiError(401, 'INVALID_SESSION', 'Session is no longer valid');
  req.user = user;
  next();
});
export function authorize(...roles: Role[]): RequestHandler {
  return (req, _res, next) => req.user && roles.includes(req.user.role) ? next() : next(new ApiError(403, 'FORBIDDEN', 'You do not have permission'));
}
