import { asyncHandler } from '../../utils/errors.js';
import { ok } from '../../utils/http.js';
import { idSchema } from '../tickets/ticket.schema.js';
import { roleSchema, userListSchema } from './user.schema.js';
import { changeRole, getUserStats, listUsers } from './user.service.js';

export const listUsersController = asyncHandler(async (req, res) => ok(res, await listUsers(userListSchema.parse(req.query))));
export const userStatsController = asyncHandler(async (_req, res) => ok(res, await getUserStats()));
export const changeRoleController = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params).id;
  const result = await changeRole(id, roleSchema.parse(req.body).role, req.user!);
  ok(res, result, 'Role updated');
});
