import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { csrfToken } from '../../middleware/csrf.js';
import { loginController, logoutController, meController, signupController } from './auth.controller.js';

export const authRouter = Router();
authRouter.get('/csrf', csrfToken);
authRouter.post('/signup', signupController);
authRouter.post('/login', loginController);
authRouter.post('/logout', authenticate, logoutController);
authRouter.get('/me', authenticate, meController);
