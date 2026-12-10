import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Badge, Button, ErrorState, Loading, Panel } from '../components/common/Ui';
import { errorMessage, useAddCommentMutation, useAssignToMeMutation, useDeleteTicketMutation, useGetMeQuery, useGetTicketQuery, useUpdateStatusMutation } from '../services/api';
import type { Status } from '../types';
import { canDeleteTicket, canManageTicket } from '../utils/permissions';

const date = (value: string) => new Date(value).toLocaleString();
export function TicketDetails() {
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
  async function submitComment(event: React.FormEvent) { event.preventDefault(); if (!text.trim()) return; try { await addComment({ id, text: text.trim() }).unwrap(); setText(''); toast.success('Comment added'); } catch (error) { toast.error(errorMessage(error)); } }
  async function deleteNow() { try { await remove(id).unwrap(); toast.success('Ticket deleted'); navigate('/dashboard'); } catch (error) { toast.error(errorMessage(error)); setConfirmDelete(false); } }
  if (isLoading) return <Loading/>;
  if (error || !ticket) return <ErrorState onRetry={refetch}/>;
  return <div className="mx-auto max-w-4xl space-y-6"><Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-blue-700 hover:underline"><ArrowLeft size={18}/>Back to tickets</Link><Panel><div className="flex flex-wrap items-start justify-between gap-3"><h1 className="min-w-0 break-words text-2xl font-bold">{ticket.title}</h1><div className="flex gap-2"><Badge value={ticket.status}/><Badge value={ticket.priority}/></div></div><p className="mt-5 whitespace-pre-wrap break-words text-slate-700">{ticket.description}</p><dl className="mt-7 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Created by</dt><dd className="font-medium">{ticket.createdBy.name}</dd></div><div><dt className="text-slate-500">Assigned to</dt><dd className="font-medium">{ticket.assignedTo?.name ?? 'Unassigned'}</dd></div><div><dt className="text-slate-500">Created</dt><dd>{date(ticket.createdAt)}</dd></div><div><dt className="text-slate-500">Updated</dt><dd>{date(ticket.updatedAt)}</dd></div></dl></Panel>
    <Panel><h2 className="mb-4 text-lg font-semibold">Manage ticket</h2>{staff ? <div className="flex flex-wrap items-end gap-3"><div className="min-w-44 flex-1"><label htmlFor="status">Status</label><select id="status" value={ticket.status} onChange={event => void act(status({ id, status: event.target.value as Status }).unwrap(), 'Status updated')}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div><Button variant="secondary" disabled={assignState.isLoading || ticket.assignedTo?._id === user?.id} onClick={() => void act(assign(id).unwrap(), 'Assigned to you')}>Assign to me</Button></div> : <p className="text-sm text-slate-600">Only support agents can change the status of this ticket.</p>}{canDelete && <div className="mt-5 border-t border-slate-100 pt-5"><Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={17}/>Delete ticket</Button></div>}</Panel>
    <Panel><h2 className="mb-5 text-lg font-semibold">Comments ({ticket.comments.length})</h2><div className="space-y-4">{ticket.comments.length ? ticket.comments.map(comment => <div key={comment._id} className="rounded-lg bg-slate-50 p-4"><div className="mb-2 flex flex-wrap justify-between gap-2 text-sm"><strong>{comment.author.name}</strong><span className="text-slate-500">{date(comment.createdAt)}</span></div><p className="whitespace-pre-wrap break-words text-slate-700">{comment.text}</p></div>) : <p className="text-slate-500">No comments yet.</p>}</div><form onSubmit={submitComment} className="mt-6"><label htmlFor="comment">Add a comment</label><textarea id="comment" value={text} maxLength={5000} onChange={event => setText(event.target.value)} className="mt-1" placeholder="Write your update"/><Button type="submit" disabled={!text.trim() || commentState.isLoading} className="mt-3">{commentState.isLoading ? 'Posting…' : 'Post comment'}</Button></form></Panel>
    {confirmDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"><div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl"><h2 id="delete-title" className="text-xl font-bold">Delete ticket?</h2><p className="my-4 text-slate-600">This action cannot be undone.</p><div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button><Button variant="danger" disabled={removeState.isLoading} onClick={deleteNow}>Delete ticket</Button></div></div></div>}
  </div>;
}
