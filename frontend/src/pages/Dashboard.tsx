import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Plus, RotateCcw, Search, SlidersHorizontal, Ticket as TicketIcon } from 'lucide-react';
import supportTeam from '../assets/support-team.webp';
import emptyInbox from '../assets/empty-inbox.webp';
import { Badge, Button, ErrorState, Loading, Panel } from '../components/common/Ui';
import { useGetTicketsQuery } from '../services/api';
import type { Priority, Status, Ticket } from '../types';
const TicketAnalytics = lazy(() => import('../components/charts/TicketAnalytics').then(module => ({ default: module.TicketAnalytics })));

const date = (value: string) => new Date(value).toLocaleDateString();
function TicketCard({ ticket }: { ticket: Ticket }) {
  const reducedMotion = useReducedMotion();
  return <motion.div initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }}><Link to={`/tickets/${ticket.id}`} className="card-lift block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-100"><div className="mb-4 flex items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><TicketIcon size={18}/></span><h3 className="break-words pt-1.5 text-sm font-bold leading-5 text-[#172550]">{ticket.title}</h3></div><ArrowRight size={17} className="mt-2 shrink-0 text-slate-400"/></div><div className="mb-4 flex flex-wrap gap-2"><Badge value={ticket.status}/><Badge value={ticket.priority}/></div><div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-3 text-xs text-slate-500"><span className="truncate">By {ticket.createdBy.name}</span><span>{date(ticket.createdAt)}</span></div></Link></motion.div>;
}

export function Dashboard() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState<Status | ''>('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [page, setPage] = useState(1);
  useEffect(() => { const timer = setTimeout(() => setDebounced(search), 400); return () => clearTimeout(timer); }, [search]);
  useEffect(() => setPage(1), [debounced, status, priority]);
  const { data, isLoading, isFetching, error, refetch } = useGetTicketsQuery({ search: debounced, status, priority, page, limit: 10 });
  const result = data?.data;
  const filtered = Boolean(debounced || status || priority);
  function clearFilters() { setSearch(''); setStatus(''); setPriority(''); setPage(1); }

  return <div className="space-y-7">
    <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#162a66] via-[#2758c4] to-[#4d86e6] px-6 py-8 text-white shadow-xl shadow-blue-800/15 sm:px-9 sm:py-10 lg:min-h-[260px] lg:px-11">
      <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-white/10 blur-2xl"/>
      <div className="pointer-events-none absolute bottom-0 right-16 h-32 w-32 rounded-full bg-teal-300/20 blur-2xl"/>
      <div className="relative z-10 max-w-xl"><p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-blue-100">Your support workspace</p><h1 className="max-w-[19ch] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Every request, one clear place.</h1><p className="mt-3 max-w-md text-sm leading-6 text-blue-100/90 sm:text-base">Keep the conversation moving and see what needs attention next.</p><Link to="/tickets/new" className="hero-cta mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 shadow-lg shadow-blue-950/10 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-white/30"><Plus size={18}/>Create ticket</Link></div>
      <img src={supportTeam} alt="" className="float-soft pointer-events-none absolute -bottom-14 right-0 hidden h-[330px] w-[46%] object-contain drop-shadow-2xl md:block lg:right-3"/>
    </section>

    <Suspense fallback={<div className="shimmer h-32 rounded-2xl"/>}><TicketAnalytics/></Suspense>

    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Your queue</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#172550] sm:text-3xl">Tickets</h2><p className="mt-1 text-sm text-slate-500">Search, filter, and pick up where you left off.</p></div><span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 text-xs font-bold text-blue-700"><TicketIcon size={14}/>{result?.total ?? 0} in view</span></div>

    <Panel className="!p-4 sm:!p-5"><div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#172550]"><SlidersHorizontal size={18} className="text-blue-600"/>Find a ticket</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_175px_175px_auto]"><div className="relative"><Search className="pointer-events-none absolute left-4 top-3.5 text-slate-400" size={18}/><input aria-label="Search ticket titles" placeholder="Search by title" className="pl-11" value={search} onChange={event => setSearch(event.target.value)}/></div><select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value as Status | '')}><option value="">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><select aria-label="Filter by priority" value={priority} onChange={event => setPriority(event.target.value as Priority | '')}><option value="">All priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select><Button variant="secondary" onClick={clearFilters}><RotateCcw size={16}/>Clear filters</Button></div></Panel>

    {isLoading ? <Loading variant="dashboard"/> : error ? <ErrorState onRetry={refetch}/> : !result?.items.length ? <Panel className="!py-9 text-center"><img src={emptyInbox} alt="" decoding="async" className="mx-auto h-48 w-60 object-contain sm:h-56"/><h3 className="mt-2 text-xl font-extrabold text-[#172550]">{filtered ? 'No matching tickets' : 'A fresh start for your queue'}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{filtered ? 'Try another search or clear your filters to see more.' : 'When a request is created, you can follow every update here.'}</p>{filtered ? <Button variant="secondary" onClick={clearFilters} className="mt-5"><RotateCcw size={16}/>Clear filters</Button> : <Link to="/tickets/new" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700">Start your first ticket <ArrowRight size={16}/></Link>}</Panel> : <>
      <div className="space-y-3 md:hidden">{result.items.map(ticket => <TicketCard key={ticket.id} ticket={ticket}/>)}</div>
      <div className="soft-shadow hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white md:block"><table className="w-full table-fixed text-left"><thead className="bg-[#f9fbff] text-xs font-bold uppercase tracking-wide text-slate-500"><tr><th className="w-2/5 p-5">Ticket</th><th className="p-5">Status</th><th className="p-5">Priority</th><th className="p-5">Created by</th><th className="p-5">Created</th></tr></thead><tbody>{result.items.map(ticket => <tr key={ticket.id} className="border-t border-slate-100 transition-colors hover:bg-blue-50/40"><td className="break-words p-5"><Link to={`/tickets/${ticket.id}`} className="font-bold text-[#172550] underline-offset-4 transition hover:text-blue-700 hover:underline">{ticket.title}</Link></td><td className="p-5"><Badge value={ticket.status}/></td><td className="p-5"><Badge value={ticket.priority}/></td><td className="break-words p-5 text-sm text-slate-600">{ticket.createdBy.name}</td><td className="p-5 text-sm text-slate-500">{date(ticket.createdAt)}</td></tr>)}</tbody></table></div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><span>{result.total} matching ticket{result.total === 1 ? '' : 's'} · Page {result.page} of {Math.max(1, result.totalPages)} {isFetching && '· Updating…'}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= result.totalPages} onClick={() => setPage(page + 1)}>Next</Button></div></div>
    </>}
  </div>;
}
