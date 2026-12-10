import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getConfig } from '../config/env.js';
import { User } from '../modules/users/user.model.js';

let io: Server | undefined;
const attempts = new Map<string, { count: number; resetAt: number }>();
let cleanupTimer: ReturnType<typeof setInterval> | undefined;
export function setupSockets(server: HttpServer): void {
  const config = getConfig();
  cleanupTimer = setInterval(() => { const now = Date.now(); for (const [ip, record] of attempts) if (record.resetAt <= now) attempts.delete(ip); }, config.SOCKET_RATE_LIMIT_WINDOW_MS);
  cleanupTimer.unref();
  io = new Server(server, { cors: { origin: config.CLIENT_URL, credentials: true }, maxHttpBufferSize: 100000 });
  io.use(async (socket, next) => {
    try {
      const forwarded = socket.handshake.headers['x-forwarded-for'];
      const ip = config.TRUST_PROXY > 0 && typeof forwarded === 'string' ? forwarded.split(',').at(-1)?.trim() || socket.handshake.address : socket.handshake.address;
      const now = Date.now();
      const record = attempts.get(ip);
      const current = record && record.resetAt > now ? record : { count: 0, resetAt: now + config.SOCKET_RATE_LIMIT_WINDOW_MS };
      current.count += 1;
      attempts.set(ip, current);
      if (current.count > config.SOCKET_RATE_LIMIT_MAX) throw new Error('Too many connections');
      const origin = socket.handshake.headers.origin;
      if (origin && origin !== config.CLIENT_URL) throw new Error('Origin denied');
      const cookie = socket.handshake.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('hd_auth='))?.slice(8);
      if (!cookie) throw new Error('Missing session');
      const payload = jwt.verify(cookie, config.JWT_SECRET) as JwtPayload;
      if (typeof payload.sub !== 'string' || !mongoose.isValidObjectId(payload.sub)) throw new Error('Invalid session');
      const user = await User.findById(payload.sub).select('+authVersion');
      if (!user || user.authVersion !== payload.version) throw new Error('Invalid session');
      socket.data.userId = String(user._id);
      socket.data.role = user.role;
      socket.data.expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
      next();
    } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', socket => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    if (socket.data.role === 'agent' || socket.data.role === 'admin') socket.join('staff');
    const timeout = Math.max(0, (socket.data.expiresAt as number) - Date.now());
    const timer = setTimeout(() => socket.disconnect(true), timeout);
    socket.on('disconnect', () => clearTimeout(timer));
  });
}
export function emitTicket(event: string, ownerId: string, data: unknown): void { io?.to(`user:${ownerId}`).to('staff').emit(event, data); }
export function emitRoleChange(userId: string, role: string): void {
  io?.to(`user:${userId}`).emit('user:role_updated', { role });
  for (const socket of io?.sockets.sockets.values() ?? []) if (socket.data.userId === userId) {
    if (role === 'employee') socket.leave('staff'); else socket.join('staff');
    socket.data.role = role;
  }
}
export function disconnectUser(userId: string): void { for (const socket of io?.sockets.sockets.values() ?? []) if (socket.data.userId === userId) socket.disconnect(true); }
export async function closeSockets(): Promise<void> { if (cleanupTimer) clearInterval(cleanupTimer); cleanupTimer = undefined; attempts.clear(); if (io) await new Promise<void>(resolve => io?.close(() => resolve())); io = undefined; }
