import http from 'node:http';
import pino from 'pino';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { getConfig } from './config/env.js';
import { closeSockets, setupSockets } from './socket/index.js';

const logger = pino({ redact: ['req.headers.cookie', 'req.body.password', 'token', 'password'] });
let server: ReturnType<typeof http.createServer> | undefined;
let closing = false;
async function shutdown(): Promise<void> {
  if (closing) return;
  closing = true;
  await closeSockets();
  if (server?.listening) await new Promise<void>(resolve => server?.close(() => resolve()));
  await disconnectDatabase();
  logger.info('Shutdown complete');
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
try {
  const config = getConfig();
  server = http.createServer(createApp());
  setupSockets(server);
  await connectDatabase();
  server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'HelpDesk Lite API ready'));
} catch (error) {
  const code = typeof error === 'object' && error !== null && 'code' in error && error.code === 8000
    ? 'DB_AUTH_FAILED'
    : error instanceof Error && error.message.startsWith('Invalid environment:') ? error.message : 'DATABASE_CONNECTION_FAILED';
  logger.error({ code }, 'Startup failed');
  process.exitCode = 1;
  await shutdown();
}
