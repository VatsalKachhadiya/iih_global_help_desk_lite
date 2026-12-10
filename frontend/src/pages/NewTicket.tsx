import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { Button, FieldError, Panel } from '../components/common/Ui';
import { errorMessage, useCreateTicketMutation } from '../services/api';

const schema = z.object({ title: z.string().trim().min(5, 'Use at least 5 characters').max(120), description: z.string().trim().min(1, 'Describe the issue').max(10000), priority: z.enum(['low', 'medium', 'high']) });
type Values = z.infer<typeof schema>;
export function NewTicket() {
  const navigate = useNavigate();
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { priority: 'medium' } });
  async function submit(values: Values) { try { const response = await createTicket(values).unwrap(); toast.success('Ticket created'); navigate(`/tickets/${response.data.id}`); } catch (error) { toast.error(errorMessage(error)); } }
  return <div className="mx-auto max-w-2xl"><h1 className="text-2xl font-bold">Create a ticket</h1><p className="mb-6 mt-1 text-slate-500">Tell the support team what you need help with.</p><Panel><form onSubmit={handleSubmit(submit)} className="space-y-5"><div><label htmlFor="title">Title</label><input id="title" maxLength={120} placeholder="Briefly describe the issue" {...register('title')}/><FieldError message={errors.title?.message}/></div><div><label htmlFor="description">Description</label><textarea id="description" rows={7} placeholder="Include details that will help us investigate" {...register('description')}/><FieldError message={errors.description?.message}/></div><div><label htmlFor="priority">Priority</label><select id="priority" {...register('priority')}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div><div className="flex flex-wrap gap-3"><Button type="submit" disabled={isLoading}>{isLoading ? 'Creating…' : 'Create ticket'}</Button><Link to="/dashboard" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700">Cancel</Link></div></form></Panel></div>;
}
