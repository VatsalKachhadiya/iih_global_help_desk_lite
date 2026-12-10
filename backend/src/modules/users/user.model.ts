import mongoose, { Schema, type HydratedDocument } from 'mongoose';

export type Role = 'employee' | 'agent' | 'admin';
export interface IUser { name: string; email: string; password: string; role: Role; authVersion: number; createdAt: Date; updatedAt: Date; }
export type UserDocument = HydratedDocument<IUser>;
const schema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['employee', 'agent', 'admin'], default: 'employee' },
  authVersion: { type: Number, default: 0, select: false },
}, { timestamps: true });
export const User = mongoose.model<IUser>('User', schema);
export function publicUser(user: UserDocument): { id: string; name: string; email: string; role: Role; createdAt: Date } {
  return { id: user.id as string, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}
