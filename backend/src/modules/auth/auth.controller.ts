import { asyncHandler } from '../../utils/errors.js';
import { ok } from '../../utils/http.js';
import { loginSchema, signupSchema } from './auth.schema.js';
import { login, logout, publicUser, setAuthCookie, signup } from './auth.service.js';

export const signupController = asyncHandler(async (req, res) => {
  const user = await signup(signupSchema.parse(req.body));
  setAuthCookie(res, user);
  ok(res, publicUser(user), 'Account created', 201);
});
export const loginController = asyncHandler(async (req, res) => {
  const user = await login(loginSchema.parse(req.body));
  setAuthCookie(res, user);
  ok(res, publicUser(user), 'Signed in');
});
export const logoutController = asyncHandler(async (req, res) => {
  await logout(req.user!, res);
  ok(res, null, 'Signed out');
});
export const meController = asyncHandler(async (req, res) => ok(res, publicUser(req.user!)));
