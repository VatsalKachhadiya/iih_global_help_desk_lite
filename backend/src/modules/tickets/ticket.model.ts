import mongoose, { Schema, type Types } from 'mongoose';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';
export interface Comment { text: string; author: Types.ObjectId; createdAt: Date; }
export interface ITicket { title: string; description: string; priority: TicketPriority; status: TicketStatus; createdBy: Types.ObjectId; assignedTo: Types.ObjectId | null; comments: Comment[]; createdAt: Date; updatedAt: Date; }
const commentSchema = new Schema<Comment>({ text: { type: String, required: true }, author: { type: Schema.Types.ObjectId, ref: 'User', required: true }, createdAt: { type: Date, default: Date.now } }, { _id: true });
const schema = new Schema<ITicket>({
  title: { type: String, required: true, minlength: 5, maxlength: 120, trim: true },
  description: { type: String, required: true },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  comments: { type: [commentSchema], default: [] },
}, { timestamps: true, toJSON: { virtuals: true } });
schema.index({ createdBy: 1, createdAt: -1 });
schema.index({ assignedTo: 1 });
schema.index({ status: 1, createdAt: -1 });
schema.index({ priority: 1 });
schema.index({ createdAt: -1 });
export const Ticket = mongoose.model<ITicket>('Ticket', schema);
