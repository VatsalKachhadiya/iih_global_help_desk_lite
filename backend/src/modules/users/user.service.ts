import type { z } from 'zod';
import { ApiError } from '../../utils/errors.js';
import { emitRoleChange } from '../../socket/index.js';
import { escapeSearch } from '../../utils/search.js';
import { User, publicUser, type Role, type UserDocument } from './user.model.js';
import type { userListSchema } from './user.schema.js';

export async function listUsers(input: z.infer<typeof userListSchema>) {
  const filter: { role?: Role; $or?: [{ name: { $regex: string; $options: string } }, { email: { $regex: string; $options: string } }] } = {};
  if (input.role) filter.role = input.role;
  if (input.search) {
    const escaped = escapeSearch(input.search);
    filter.$or = [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }];
  }
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((input.page - 1) * input.limit).limit(input.limit), User.countDocuments(filter)]);
  return { items: items.map(publicUser), total, page: input.page, limit: input.limit, totalPages: Math.ceil(total / input.limit) };
}
export async function getUserStats() {
  const roles = await User.aggregate<{ _id: Role; count: number }>([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  const byRole = { employee: 0, agent: 0, admin: 0 };
  for (const item of roles) byRole[item._id] = item.count;
  return { total: Object.values(byRole).reduce((sum, count) => sum + count, 0), byRole };
}

let roleQueue = Promise.resolve();
export async function changeRole(id: string, role: Role, actor: UserDocument) {
  const previous = roleQueue;
  let release: () => void = () => undefined;
  roleQueue = new Promise<void>(resolve => { release = resolve; });
  await previous;
  try {
    const target = await User.findById(id);
    if (!target) throw new ApiError(404, 'NOT_FOUND', 'User not found');
    if (String(target._id) === String(actor._id) && role !== 'admin') throw new ApiError(403, 'SELF_DEMOTION', 'You cannot remove your own admin role');
    if (target.role === 'admin' && role !== 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) throw new ApiError(409, 'LAST_ADMIN', 'The last admin cannot be demoted');
    if (target.role !== role) {
      target.role = role;
      await target.save();
      emitRoleChange(id, role);
    }
    return publicUser(target);
  } finally { release(); }
}
