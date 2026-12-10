import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getConfig } from '../config/env.js';
import { User, type Role } from '../modules/users/user.model.js';

const users: { name: string; email: string; role: Role }[] = [
  { name: 'Demo Admin', email: 'admin@example.com', role: 'admin' },
  { name: 'Demo Agent', email: 'agent@example.com', role: 'agent' },
  { name: 'Demo Employee One', email: 'employee1@example.com', role: 'employee' },
  { name: 'Demo Employee Two', email: 'employee2@example.com', role: 'employee' },
];
const config = getConfig();
if (!config.SEED_PASSWORD || config.SEED_PASSWORD.length < 8) throw new Error('SEED_PASSWORD must be at least 8 characters');
try {
  await connectDatabase();
  const password = await bcrypt.hash(config.SEED_PASSWORD, config.BCRYPT_SALT_ROUNDS);
  for (const user of users) {
    const result = await User.updateOne({ email: user.email }, { $setOnInsert: { ...user, password } }, { upsert: true });
    console.log(`${user.email}: ${result.upsertedCount ? 'created' : 'already exists'}`);
  }
} finally { await disconnectDatabase(); }
