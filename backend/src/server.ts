import http from 'node:http';
import pino from 'pino';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { getConfig } from './config/env.js';
import { closeSockets, setupSockets } from './socket/index.js';

const logger = pino({ redact: ['req.headers.cookie', 'req.body.password', 'token', 'password'] });
const config = getConfig();
const server = http.createServer(createApp());
setupSockets(server);
let closing = false;
async function shutdown(): Promise<void> {
  if (closing) return;
  closing = true;
  await closeSockets();
  await new Promise<void>(resolve => server.close(() => resolve()));
  await disconnectDatabase();
  logger.info('Shutdown complete');
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
try {
  await connectDatabase();
  server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'HelpDesk Lite API ready'));
} catch (error) { logger.error({ error }, 'Startup failed'); process.exitCode = 1; await shutdown(); }
