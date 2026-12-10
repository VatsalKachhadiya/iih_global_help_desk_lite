import assert from 'node:assert/strict';
import { createServer as createHttpServer } from 'node:http';
import { resolve } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { chromium, type Browser, type Page } from 'playwright-core';
import { createServer as createViteServer, type ViteDevServer } from 'vite';

let mongo: MongoMemoryServer | undefined;
let vite: ViteDevServer | undefined;
let browser: Browser | undefined;
let apiServer: ReturnType<typeof createHttpServer> | undefined;
const apiPort = 5099;
const webPort = 5183;
const origin = `http://localhost:${webPort}`;
async function noOverflow(page: Page, width: number, label: string) {
  await page.setViewportSize({ width, height: 850 });
  await page.waitForTimeout(400);
  const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  assert.ok(sizes.scroll <= sizes.inner, `${label} overflows at ${width}px: ${sizes.scroll} > ${sizes.inner}`);
  await page.screenshot({ path: `/tmp/helpdesk-${label}-${width}.png`, fullPage: true });
}
try {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('helpdesk_lite_browser_test');
  process.env.JWT_SECRET = 'browser-test-secret-that-is-more-than-thirty-two-characters';
  process.env.CLIENT_URL = origin;
  process.env.NODE_ENV = 'test';
  process.env.PORT = String(apiPort);
  const { resetConfigForTests } = await import('../backend/src/config/env.js');
  resetConfigForTests();
  const { createApp } = await import('../backend/src/app.js');
  const { setupSockets } = await import('../backend/src/socket/index.js');
  const { User } = await import('../backend/src/modules/users/user.model.js');
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await bcrypt.hash('password123', 10);
  await User.create([{ name: 'Demo Admin', email: 'admin@example.com', role: 'admin', password }, { name: 'Demo Agent', email: 'agent@example.com', role: 'agent', password }]);
  apiServer = createHttpServer(createApp());
  setupSockets(apiServer);
  await new Promise<void>(done => apiServer!.listen(apiPort, done));
  vite = await createViteServer({ configFile: resolve('frontend/vite.config.ts'), root: resolve('frontend'), server: { host: 'localhost', port: webPort, strictPort: true, proxy: { '/api': `http://localhost:${apiPort}`, '/socket.io': { target: `http://localhost:${apiPort}`, ws: true } } } });
  await vite.listen();
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const employeeContext = await browser.newContext({ viewport: { width: 375, height: 850 } });
  const employee = await employeeContext.newPage();
  await employee.goto(`${origin}/signup`);
  for (const width of [375, 1440]) await noOverflow(employee, width, 'auth');
  await employee.getByLabel('Full name').fill('Browser Employee');
  await employee.getByLabel('Email').fill('browser@example.com');
  await employee.getByLabel('Password', { exact: true }).fill('password123');
  await employee.getByRole('button', { name: 'Create account' }).click();
  await employee.waitForURL('**/dashboard');
  for (const width of [375, 768, 1440]) await noOverflow(employee, width, 'dashboard');
  await employee.getByRole('link', { name: 'Create ticket' }).click();
  for (const width of [375, 1440]) await noOverflow(employee, width, 'new-ticket');
  await employee.getByLabel('Title').fill('Browser support issue');
  assert.equal(await employee.getByLabel('Title').inputValue(), 'Browser support issue', 'Title did not fill');
  await employee.getByLabel('Description').fill('The page has an issue in my browser.');
  assert.equal(await employee.getByLabel('Title').inputValue(), 'Browser support issue', 'Title reset after description');
  await employee.getByLabel('Priority').selectOption('high');
  assert.equal(await employee.getByLabel('Title').inputValue(), 'Browser support issue', 'Title changed before submit');
  await employee.getByRole('button', { name: 'Create ticket' }).click();
  await employee.waitForURL(/\/tickets\/[a-f\d]{24}$/, { timeout: 10000 }).catch(async error => {
    await employee.screenshot({ path: '/tmp/helpdesk-create-failed.png', fullPage: true });
    console.error('Create page state:', (await employee.locator('body').innerText()).slice(0, 1000));
    throw error;
  });
  for (const width of [375, 768, 1440]) await noOverflow(employee, width, 'ticket');
  await employee.getByLabel('Add a comment').fill('Please investigate this issue.');
  await employee.getByRole('button', { name: 'Post comment' }).click();
  await employee.getByText('Please investigate this issue.').waitFor();
  assert.ok(await employee.getByText('Only support agents can change the status of this ticket.').isVisible());
  const ticketUrl = employee.url();

  const adminContext = await browser.newContext({ viewport: { width: 375, height: 850 } });
  const admin = await adminContext.newPage();
  await admin.goto(`${origin}/login`);
  await admin.getByLabel('Email').fill('admin@example.com');
  await admin.getByLabel('Password', { exact: true }).fill('password123');
  await admin.getByRole('button', { name: 'Sign in' }).click();
  await admin.waitForURL('**/dashboard');
  await admin.goto(`${origin}/admin/users`);
  await admin.getByRole('heading', { name: 'User management' }).waitFor();
  for (const width of [375, 768, 1440]) await noOverflow(admin, width, 'admin');
  await admin.getByRole('textbox', { name: 'Search users' }).fill('browser@example.com');
  await admin.getByRole('row', { name: /Browser Employee/ }).getByRole('combobox').selectOption('agent');
  await admin.getByRole('button', { name: 'Confirm change' }).click();
  await employee.getByLabel('Status').waitFor({ timeout: 10000 });

  const agentContext = await browser.newContext({ viewport: { width: 768, height: 850 } });
  const agent = await agentContext.newPage();
  await agent.goto(`${origin}/login`);
  await agent.getByLabel('Email').fill('agent@example.com');
  await agent.getByLabel('Password', { exact: true }).fill('password123');
  await agent.getByRole('button', { name: 'Sign in' }).click();
  await agent.waitForURL('**/dashboard');
  await agent.goto(ticketUrl);
  await agent.getByLabel('Status').selectOption('resolved');
  await employee.getByText('resolved', { exact: true }).first().waitFor({ timeout: 10000 }).catch(async error => {
    console.error('Agent page state:', (await agent.locator('body').innerText()).slice(0, 1000));
    console.error('Employee page state:', (await employee.locator('body').innerText()).slice(0, 1000));
    throw error;
  });
  console.log('Browser workflows and 375/768/1440px overflow checks passed');
  await employeeContext.close(); await adminContext.close(); await agentContext.close();
} finally {
  await browser?.close();
  await vite?.close();
  if (apiServer) {
    const { closeSockets } = await import('../backend/src/socket/index.js');
    await closeSockets();
    await new Promise<void>(done => apiServer!.close(() => done()));
  }
  await mongoose.disconnect();
  await mongo?.stop();
}
