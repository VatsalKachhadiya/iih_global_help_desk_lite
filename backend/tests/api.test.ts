import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { createServer } from 'node:http';
import { io as connectSocket } from 'socket.io-client';
import type { Express } from 'express';
import { resetConfigForTests } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { User } from '../src/modules/users/user.model.js';
import { Ticket } from '../src/modules/tickets/ticket.model.js';
import { closeSockets, setupSockets } from '../src/socket/index.js';

let mongo: MongoMemoryServer;
let app: Express;
let passwordHash: string;
type Client = { agent: ReturnType<typeof request.agent>; csrf: string; id: string; authCookie: string };

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('helpdesk_lite_test');
  process.env.JWT_SECRET = 'test-secret-value-that-is-at-least-thirty-two-characters';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.NODE_ENV = 'test';
  resetConfigForTests();
  await mongoose.connect(process.env.MONGODB_URI);
  passwordHash = await bcrypt.hash('password123', 10);
}, 120000);
afterAll(async () => { await mongoose.disconnect(); await mongo?.stop(); });
beforeEach(async () => { await Promise.all([User.deleteMany({}), Ticket.deleteMany({})]); app = createApp(); });

async function createUser(email: string, role: 'employee' | 'agent' | 'admin' = 'employee') {
  return User.create({ name: email.split('@')[0], email, role, password: passwordHash });
}
async function client(email: string, role: 'employee' | 'agent' | 'admin' = 'employee'): Promise<Client> {
  const user = await createUser(email, role);
  const agent = request.agent(app);
  const csrfResponse = await agent.get('/api/v1/auth/csrf');
  const csrf = csrfResponse.body.data.token as string;
  const login = await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email, password: 'password123' });
  expect(login.status).toBe(200);
  const authCookie = ((login.headers['set-cookie'] as unknown as string[]) ?? []).find(value => value.startsWith('hd_auth='))?.split(';')[0] ?? '';
  return { agent, csrf, id: String(user._id), authCookie };
}
function post(session: Client, path: string, body: object) { return session.agent.post(path).set('x-csrf-token', session.csrf).send(body); }
function patch(session: Client, path: string, body: object = {}) { return session.agent.patch(path).set('x-csrf-token', session.csrf).send(body); }
function del(session: Client, path: string) { return session.agent.delete(path).set('x-csrf-token', session.csrf); }
async function ticket(owner: Client, title = 'Cannot log in') { const response = await post(owner, '/api/v1/tickets', { title, description: 'Login shows an error', priority: 'high' }); expect(response.status).toBe(201); return response.body.data as { id: string }; }

describe('authentication and security', () => {
  it('signs up as employee, signs in, and never returns a password', async () => {
    const agent = request.agent(app);
    const csrf = (await agent.get('/api/v1/auth/csrf')).body.data.token as string;
    const signup = await agent.post('/api/v1/auth/signup').set('x-csrf-token', csrf).send({ name: 'Taylor', email: 'TAYLOR@example.com', password: 'password123', role: 'admin' });
    expect(signup.status).toBe(400);
    const created = await agent.post('/api/v1/auth/signup').set('x-csrf-token', csrf).send({ name: 'Taylor', email: 'TAYLOR@example.com', password: 'password123' });
    expect(created.status).toBe(201);
    expect(created.body.data.role).toBe('employee');
    expect(JSON.stringify(created.body)).not.toContain('password');
    expect((await agent.get('/api/v1/auth/me')).body.data.email).toBe('taylor@example.com');
    await agent.post('/api/v1/auth/logout').set('x-csrf-token', csrf);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });
  it('rejects invalid credentials, unauthenticated requests, and missing CSRF', async () => {
    await createUser('employee@example.com');
    const agent = request.agent(app);
    const csrf = (await agent.get('/api/v1/auth/csrf')).body.data.token as string;
    expect((await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email: 'employee@example.com', password: 'wrong' })).status).toBe(401);
    expect((await agent.get('/api/v1/tickets')).status).toBe(401);
    expect((await agent.post('/api/v1/auth/login').send({ email: 'employee@example.com', password: 'password123' })).status).toBe(403);
  });
  it('limits failed sign-in attempts', async () => {
    const agent = request.agent(app); const csrf = (await agent.get('/api/v1/auth/csrf')).body.data.token as string;
    for (let i = 0; i < 5; i++) await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email: 'none@example.com', password: 'wrong' });
    expect((await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email: 'none@example.com', password: 'wrong' })).status).toBe(429);
  });
});

describe('ticket permissions and data', () => {
  it('scopes dashboard statistics to the employee and counts every ticket', async () => {
    const owner = await client('one@example.com'); const other = await client('two@example.com'); const agent = await client('agent@example.com', 'agent');
    const first = await ticket(owner, 'First issue');
    await ticket(owner, 'Second issue');
    await ticket(other, 'Private issue');
    await patch(agent, `/api/v1/tickets/${first.id}/status`, { status: 'resolved' });
    const mine = (await owner.agent.get('/api/v1/tickets/stats')).body.data;
    expect(mine.total).toBe(2);
    expect(mine.byStatus).toEqual({ open: 1, in_progress: 0, resolved: 1, closed: 0 });
    expect(mine.byPriority.high).toBe(2);
    expect(mine.recent.map((item: { title: string }) => item.title)).not.toContain('Private issue');
    expect((await agent.agent.get('/api/v1/tickets/stats')).body.data.total).toBe(3);
    expect((await request(app).get('/api/v1/tickets/stats')).status).toBe(401);
  });
  it('isolates employees and validates creation', async () => {
    const owner = await client('one@example.com'); const other = await client('two@example.com');
    expect((await post(owner, '/api/v1/tickets', { title: 'No', description: 'x' })).status).toBe(400);
    const created = await ticket(owner);
    expect((await other.agent.get('/api/v1/tickets')).body.data.total).toBe(0);
    expect((await other.agent.get(`/api/v1/tickets/${created.id}`)).status).toBe(404);
    expect((await post(other, `/api/v1/tickets/${created.id}/comments`, { text: 'Unauthorized' })).status).toBe(404);
    expect((await patch(owner, `/api/v1/tickets/${created.id}/status`, { status: 'closed' })).status).toBe(403);
  });
  it('filters, escapes title searches, sorts, and paginates', async () => {
    const owner = await client('one@example.com');
    await ticket(owner, 'Login [error]'); await ticket(owner, 'Cannot log in'); await ticket(owner, 'Profile issue');
    const filtered = await owner.agent.get('/api/v1/tickets?search=%5Berror%5D&priority=high&page=1&limit=10');
    expect(filtered.body.data.total).toBe(1);
    expect(filtered.body.data.items[0].title).toBe('Login [error]');
    const page = await owner.agent.get('/api/v1/tickets?page=2&limit=2');
    expect(page.body.data.total).toBe(3); expect(page.body.data.items).toHaveLength(1);
    expect((await owner.agent.get('/api/v1/tickets?limit=101')).status).toBe(400);
  });
  it('allows staff assignment and status changes, with authorized comments', async () => {
    const owner = await client('one@example.com'); const agent = await client('agent@example.com', 'agent'); const other = await client('two@example.com');
    const created = await ticket(owner);
    expect((await patch(agent, `/api/v1/tickets/${created.id}/assign`)).body.data.assignedTo._id).toBe(agent.id);
    expect((await patch(agent, `/api/v1/tickets/${created.id}/status`, { status: 'in_progress' })).body.data.status).toBe('in_progress');
    expect((await post(agent, `/api/v1/tickets/${created.id}/comments`, { text: 'Working on it' })).status).toBe(201);
    expect((await post(owner, `/api/v1/tickets/${created.id}/comments`, { text: 'Thanks' })).status).toBe(201);
    expect((await post(other, `/api/v1/tickets/${created.id}/comments`, { text: 'No access' })).status).toBe(404);
  });
  it('only deletes open tickets owned by the requester', async () => {
    const owner = await client('one@example.com'); const agent = await client('agent@example.com', 'agent');
    const created = await ticket(owner);
    expect((await del(agent, `/api/v1/tickets/${created.id}`)).status).toBe(403);
    await patch(agent, `/api/v1/tickets/${created.id}/status`, { status: 'resolved' });
    expect((await del(owner, `/api/v1/tickets/${created.id}`)).status).toBe(409);
    const open = await ticket(owner, 'Another issue');
    expect((await del(owner, `/api/v1/tickets/${open.id}`)).status).toBe(200);
  });
});

describe('admin roles', () => {
  it('exposes user counts only to admins', async () => {
    const admin = await client('admin@example.com', 'admin'); const employee = await client('one@example.com');
    await client('agent@example.com', 'agent');
    expect((await employee.agent.get('/api/v1/users/stats')).status).toBe(403);
    expect((await admin.agent.get('/api/v1/users/stats')).body.data).toEqual({ total: 3, byRole: { employee: 1, agent: 1, admin: 1 } });
  });
  it('restricts role management, self-demotion, and the last admin', async () => {
    const admin = await client('admin@example.com', 'admin'); const employee = await client('one@example.com');
    expect((await employee.agent.get('/api/v1/users')).status).toBe(403);
    expect((await admin.agent.get('/api/v1/users?search=one')).body.data.total).toBe(1);
    expect((await patch(admin, `/api/v1/users/${admin.id}/role`, { role: 'employee' })).status).toBe(403);
    expect((await patch(admin, `/api/v1/users/${employee.id}/role`, { role: 'agent' })).status).toBe(200);
    expect((await employee.agent.get('/api/v1/tickets')).status).toBe(200);
  });
});

describe('realtime authorization', () => {
  it('notifies the owner and staff, but not another employee', async () => {
    const owner = await client('owner@example.com');
    const other = await client('other@example.com');
    const agent = await client('agent@example.com', 'agent');
    const created = await ticket(owner);
    const server = createServer(app);
    setupSockets(server);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No server address');
    const url = `http://127.0.0.1:${address.port}`;
    const makeSocket = (session: Client) => connectSocket(url, { transports: ['websocket'], extraHeaders: { Cookie: session.authCookie, Origin: 'http://localhost:5173' } });
    const ownerSocket = makeSocket(owner); const otherSocket = makeSocket(other); const agentSocket = makeSocket(agent);
    try {
      await Promise.all([ownerSocket, otherSocket, agentSocket].map(socket => new Promise<void>((resolve, reject) => { socket.once('connect', resolve); socket.once('connect_error', reject); })));
      let leaked = false;
      otherSocket.on('ticket:updated', () => { leaked = true; });
      const ownerEvent = new Promise<{ id: string; status: string }>(resolve => ownerSocket.once('ticket:updated', resolve));
      const agentEvent = new Promise<{ id: string; status: string }>(resolve => agentSocket.once('ticket:updated', resolve));
      expect((await patch(agent, `/api/v1/tickets/${created.id}/status`, { status: 'resolved' })).status).toBe(200);
      const [ownerPayload, agentPayload] = await Promise.all([ownerEvent, agentEvent]);
      expect(ownerPayload.id).toBe(created.id);
      expect(agentPayload.status).toBe('resolved');
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(leaked).toBe(false);
    } finally {
      ownerSocket.disconnect(); otherSocket.disconnect(); agentSocket.disconnect();
      await closeSockets();
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  }, 15000);
});
