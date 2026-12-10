import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate, authorize } from '../../middleware/auth.js';
import { assignController, commentController, createTicketController, deleteTicketController, getTicketController, listTicketsController, statusController, ticketStatsController } from './ticket.controller.js';

export const ticketRouter = Router();
ticketRouter.use(authenticate);
const userLimiter = (windowMs: number, limit: number) => rateLimit({ windowMs, limit, keyGenerator: req => String(req.user?._id), standardHeaders: 'draft-7', legacyHeaders: false, handler: (_req, res) => res.status(429).json({ success: false, message: 'Too many requests. Please try again later', code: 'RATE_LIMITED' }) });
ticketRouter.post('/', userLimiter(900000, 20), createTicketController);
ticketRouter.get('/', listTicketsController);
ticketRouter.get('/stats', ticketStatsController);
ticketRouter.get('/:id', getTicketController);
ticketRouter.patch('/:id/status', authorize('agent','admin'), statusController);
ticketRouter.patch('/:id/assign', authorize('agent','admin'), assignController);
ticketRouter.post('/:id/comments', userLimiter(300000, 30), commentController);
ticketRouter.delete('/:id', deleteTicketController);
