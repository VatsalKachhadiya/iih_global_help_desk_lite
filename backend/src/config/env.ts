import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).refine(
    value => /^mongodb(?:\+srv)?:\/\//.test(value) && !/USERNAME|PASSWORD|<|>/.test(value),
    'Replace the template with a MongoDB connection string containing real database-user credentials',
  ),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^\d+[smhd]$/).default('1h'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).default(12),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(200),
  SEED_PASSWORD: z.string().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  SOCKET_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  SOCKET_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
});

export type Config = z.infer<typeof schema>;
let cached: Config | undefined;
export function getConfig(): Config {
  if (!cached) {
    const result = schema.safeParse(process.env);
    if (!result.success) throw new Error(`Invalid environment: ${result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    cached = result.data;
  }
  return cached;
}
export function resetConfigForTests(): void { cached = undefined; }
