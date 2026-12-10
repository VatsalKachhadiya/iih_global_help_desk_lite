import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { changeRoleController, listUsersController } from './user.controller.js';

export const userRouter = Router();
userRouter.use(authenticate, authorize('admin'));
userRouter.get('/', listUsersController);
userRouter.patch('/:id/role', changeRoleController);
