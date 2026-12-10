import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getConfig } from '../../config/env.js';
import { ApiError } from '../../utils/errors.js';
import { User, publicUser, type UserDocument } from '../users/user.model.js';
import type { Response } from 'express';
import type { z } from 'zod';
import type { loginSchema, signupSchema } from './auth.schema.js';
import { disconnectUser } from '../../socket/index.js';

export async function signup(input: z.infer<typeof signupSchema>) {
  const email = input.email.toLowerCase();
  if (await User.exists({ email })) throw new ApiError(409, 'EMAIL_EXISTS', 'Email already registered');
  const password = await bcrypt.hash(input.password, getConfig().BCRYPT_SALT_ROUNDS);
  const user = await User.create({ name: input.name, email, password, role: 'employee' });
  return user;
}
export async function login(input: z.infer<typeof loginSchema>) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password +authVersion');
  if (!user || !(await bcrypt.compare(input.password, user.password))) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  return user;
}
export function setAuthCookie(res: Response, user: UserDocument): void {
  const config = getConfig();
  const token = jwt.sign({ sub: user.id, version: user.authVersion }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
  const duration = Number(config.JWT_EXPIRES_IN.slice(0, -1));
  const unit = config.JWT_EXPIRES_IN.slice(-1);
  const maxAge = duration * ({ s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit] ?? 3600000);
  res.cookie('hd_auth', token, { httpOnly: true, secure: config.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/', maxAge });
}
export async function logout(user: UserDocument, res: Response): Promise<void> {
  await User.updateOne({ _id: user._id }, { $inc: { authVersion: 1 } });
  disconnectUser(String(user._id));
  res.clearCookie('hd_auth', { path: '/', sameSite: 'lax', secure: getConfig().COOKIE_SECURE === 'true' });
}
export { publicUser };
