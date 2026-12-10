import mongoose from 'mongoose';
import { getConfig } from './env.js';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(getConfig().MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
}
export async function disconnectDatabase(): Promise<void> { await mongoose.disconnect(); }
