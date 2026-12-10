import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { getConfig } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { ticketRouter } from './modules/tickets/ticket.routes.js';
import { userRouter } from './modules/users/user.routes.js';
import { requireCsrf } from './middleware/csrf.js';
import { errorHandler, notFound } from './utils/errors.js';
import { ok } from './utils/http.js';

export function createApp() {
  const config = getConfig();
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: config.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', rateLimit({ windowMs: config.RATE_LIMIT_WINDOW_MS, limit: config.RATE_LIMIT_MAX, standardHeaders: 'draft-7', legacyHeaders: false, handler: (_req, res) => res.status(429).json({ success: false, message: 'Too many requests. Please try again later', code: 'RATE_LIMITED' }) }));
  app.get('/api/v1/health', (_req, res) => mongoose.connection.readyState === 1 ? ok(res, { status: 'healthy' }) : res.status(503).json({ success: false, message: 'Database unavailable', code: 'UNHEALTHY' }));
  const loginLimit = rateLimit({ windowMs: 900000, limit: 5, skipSuccessfulRequests: true, standardHeaders: 'draft-7', legacyHeaders: false, handler: (_req, res) => res.status(429).json({ success: false, message: 'Too many failed sign-in attempts', code: 'RATE_LIMITED' }) });
  const signupLimit = rateLimit({ windowMs: 3600000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, handler: (_req, res) => res.status(429).json({ success: false, message: 'Too many signup attempts', code: 'RATE_LIMITED' }) });
  app.use('/api/v1/auth/login', loginLimit);
  app.use('/api/v1/auth/signup', signupLimit);
  app.use('/api/v1', requireCsrf);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/tickets', ticketRouter);
  app.use('/api/v1/users', userRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
