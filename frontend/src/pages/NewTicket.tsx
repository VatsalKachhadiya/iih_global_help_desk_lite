import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Lightbulb, Plus } from 'lucide-react';
import { toast } from 'react-hot-toast';
import emptyInbox from '../assets/empty-inbox.webp';
import { Button, FieldError, Panel } from '../components/common/Ui';
import { errorMessage, useCreateTicketMutation } from '../services/api';

const schema = z.object({ title: z.string().trim().min(5, 'Use at least 5 characters').max(120), description: z.string().trim().min(1, 'Describe the issue').max(10000), priority: z.enum(['low', 'medium', 'high']) });
type Values = z.infer<typeof schema>;

export function NewTicket() {
  const navigate = useNavigate();
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { priority: 'medium' } });
  async function submit(values: Values) {
    try { const response = await createTicket(values).unwrap(); toast.success('Ticket created'); navigate(`/tickets/${response.data.id}`); }
    catch (error) { toast.error(errorMessage(error)); }
  }

  return <div className="space-y-6"><Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"><ArrowLeft size={17}/>Back to tickets</Link>
    <div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">New request</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#172550]">Create a ticket</h1><p className="mt-2 text-sm leading-6 text-slate-500">Share the details, and we'll help you move forward.</p></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Panel className="!p-6 sm:!p-8"><div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><FileText size={20}/></span><div><h2 className="font-bold text-[#172550]">Request details</h2><p className="text-xs text-slate-500">Fields marked here help us understand your issue.</p></div></div><form onSubmit={handleSubmit(submit)} className="space-y-6"><div><label htmlFor="title">Title</label><input id="title" maxLength={120} placeholder="Briefly describe the issue" {...register('title')}/><p className="mt-1.5 text-xs text-slate-400">A short summary makes your ticket easy to find.</p><FieldError message={errors.title?.message}/></div><div><label htmlFor="description">Description</label><textarea id="description" rows={8} placeholder="What happened? What did you expect instead?" {...register('description')}/><FieldError message={errors.description?.message}/></div><div><label htmlFor="priority">Priority</label><select id="priority" {...register('priority')}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select><p className="mt-1.5 text-xs text-slate-400">Choose how urgent this request is for you.</p></div><div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6"><Button type="submit" disabled={isLoading}><Plus size={17}/>{isLoading ? 'Creating…' : 'Create ticket'}</Button><Link to="/dashboard" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</Link></div></form></Panel>
      <aside className="h-fit overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-b from-[#eaf2ff] to-white p-6 shadow-sm dark:border-slate-700 dark:from-[#213453] dark:to-[#17233e]"><div className="flex items-center gap-2 text-sm font-bold text-blue-800 dark:text-blue-200"><Lightbulb size={18}/>A better ticket, a faster answer</div><img src={emptyInbox} alt="" decoding="async" className="mx-auto my-2 h-44 w-full object-contain"/><ul className="space-y-3 text-sm leading-5 text-slate-600"><li className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-300"/>Describe what you were trying to do.</li><li className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-300"/>Include the message or behavior you saw.</li><li className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-300"/>Add any detail that could help us reproduce it.</li></ul><p className="mt-5 flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-200">We'll keep updates together here <ArrowRight size={14}/></p></aside>
    </div>
  </div>;
}
