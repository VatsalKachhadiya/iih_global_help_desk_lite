import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, CalendarDays, Clock3, MessageCircle, Send, ShieldCheck, Ticket as TicketIcon, Trash2, UserRound, UserRoundCheck } from 'lucide-react';
import { Badge, Button, ErrorState, Loading, Panel } from '../components/common/Ui';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { errorMessage, useAddCommentMutation, useAssignToMeMutation, useDeleteTicketMutation, useGetMeQuery, useGetTicketQuery, useUpdateStatusMutation } from '../services/api';
import type { Status } from '../types';
import { canDeleteTicket, canManageTicket } from '../utils/permissions';

const date = (value: string) => new Date(value).toLocaleString();
export function TicketDetails() {
  const reducedMotion = useReducedMotion();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: me } = useGetMeQuery();
  const { data, isLoading, error, refetch } = useGetTicketQuery(id);
  const [status] = useUpdateStatusMutation();
  const [assign, assignState] = useAssignToMeMutation();
  const [addComment, commentState] = useAddCommentMutation();
  const [remove, removeState] = useDeleteTicketMutation();
  const [text, setText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ticket = data?.data;
  const user = me?.data;
  const staff = user ? canManageTicket(user) : false;
  const canDelete = user && ticket ? canDeleteTicket(user, ticket) : false;
  async function act(action: Promise<unknown>, success: string) { try { await action; toast.success(success); } catch (error) { toast.error(errorMessage(error)); } }
  async function submitComment(event: FormEvent) { event.preventDefault(); if (!text.trim()) return; try { await addComment({ id, text: text.trim() }).unwrap(); setText(''); toast.success('Comment added'); } catch (error) { toast.error(errorMessage(error)); } }
  async function deleteNow() { try { await remove(id).unwrap(); toast.success('Ticket deleted'); navigate('/dashboard'); } catch (error) { toast.error(errorMessage(error)); setConfirmDelete(false); } }
  if (isLoading) return <Loading variant="detail"/>;
  if (error || !ticket) return <ErrorState onRetry={refetch}/>;

  return <div className="mx-auto max-w-5xl space-y-6"><Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"><ArrowLeft size={17}/>Back to tickets</Link>
    <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#172a65] via-[#2855ba] to-[#467fe0] px-6 py-8 text-white shadow-xl shadow-blue-900/15 sm:px-9"><div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10 blur-xl"/><div className="relative"><p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-blue-100"><TicketIcon size={15}/>Ticket details</p><h1 className="max-w-3xl break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{ticket.title}</h1><div className="mt-5 flex flex-wrap gap-2"><Badge value={ticket.status}/><Badge value={ticket.priority}/></div></div></section>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"><div className="space-y-6"><Panel><h2 className="mb-4 text-lg font-extrabold text-[#172550]">About this request</h2><p className="min-h-16 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{ticket.description}</p></Panel>
      <Panel><div className="mb-5 flex items-center gap-2"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><MessageCircle size={19}/></span><div><h2 className="font-extrabold text-[#172550]">Comments</h2><p className="text-xs text-slate-500">{ticket.comments.length} update{ticket.comments.length === 1 ? '' : 's'} on this ticket</p></div></div><div className="space-y-3">{ticket.comments.length ? ticket.comments.map(comment => <motion.div key={comment._id} initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }} className="rounded-2xl border border-slate-100 bg-[#f8faff] p-4"><div className="mb-3 flex flex-wrap items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xs font-extrabold text-blue-700">{comment.author.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><strong className="block truncate text-sm text-[#172550]">{comment.author.name}</strong><span className="text-xs text-slate-500">{date(comment.createdAt)}</span></div></div><p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{comment.text}</p></motion.div>) : <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">No comments yet. Start the conversation below.</div>}</div><form onSubmit={submitComment} className="mt-6 border-t border-slate-100 pt-5"><label htmlFor="comment">Add a comment</label><textarea id="comment" value={text} maxLength={5000} onChange={event => setText(event.target.value)} placeholder="Write an update or ask a question"/><Button type="submit" disabled={!text.trim() || commentState.isLoading} className="mt-3"><Send size={16}/>{commentState.isLoading ? 'Posting…' : 'Post comment'}</Button></form></Panel></div>
      <aside className="space-y-6"><Panel><h2 className="mb-5 text-sm font-extrabold uppercase tracking-wide text-[#172550]">At a glance</h2><dl className="space-y-5 text-sm"><div className="flex gap-3"><UserRound size={18} className="mt-0.5 shrink-0 text-blue-600"/><div className="min-w-0"><dt className="text-xs text-slate-500">Created by</dt><dd className="break-words font-semibold text-slate-700">{ticket.createdBy.name}</dd></div></div><div className="flex gap-3"><UserRoundCheck size={18} className="mt-0.5 shrink-0 text-blue-600"/><div className="min-w-0"><dt className="text-xs text-slate-500">Assigned to</dt><dd className="break-words font-semibold text-slate-700">{ticket.assignedTo?.name ?? 'Unassigned'}</dd></div></div><div className="flex gap-3"><CalendarDays size={18} className="mt-0.5 shrink-0 text-blue-600"/><div><dt className="text-xs text-slate-500">Created</dt><dd className="font-semibold text-slate-700">{date(ticket.createdAt)}</dd></div></div><div className="flex gap-3"><Clock3 size={18} className="mt-0.5 shrink-0 text-blue-600"/><div><dt className="text-xs text-slate-500">Last updated</dt><dd className="font-semibold text-slate-700">{date(ticket.updatedAt)}</dd></div></div></dl></Panel>
        <Panel><div className="mb-5 flex items-center gap-2"><ShieldCheck size={19} className="text-blue-600"/><h2 className="font-extrabold text-[#172550]">Manage ticket</h2></div>{staff ? <div className="space-y-4"><div><label htmlFor="status">Status</label><select id="status" value={ticket.status} onChange={event => void act(status({ id, status: event.target.value as Status }).unwrap(), 'Status updated')}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div><Button variant="secondary" className="w-full" disabled={assignState.isLoading || ticket.assignedTo?._id === user?.id} onClick={() => void act(assign(id).unwrap(), 'Assigned to you')}>Assign to me</Button></div> : <p className="text-sm leading-6 text-slate-500">Only support agents can change the status of this ticket.</p>}{canDelete && <div className="mt-5 border-t border-slate-100 pt-5"><Button variant="danger" className="w-full" onClick={() => setConfirmDelete(true)}><Trash2 size={17}/>Delete ticket</Button></div>}</Panel></aside>
    </div>
    <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} titleId="delete-title">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600"><Trash2 size={21}/></span><h2 id="delete-title" className="text-xl font-extrabold text-[#172550]">Delete ticket?</h2><p className="my-4 text-sm leading-6 text-slate-600">This action cannot be undone.</p><div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button><Button variant="danger" disabled={removeState.isLoading} onClick={deleteNow}>Delete ticket</Button></div>
    </ConfirmDialog>
  </div>;
}
