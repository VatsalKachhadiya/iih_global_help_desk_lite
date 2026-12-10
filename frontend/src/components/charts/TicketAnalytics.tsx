import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Activity, CheckCircle2, Clock3, Layers3, Ticket as TicketIcon } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Panel } from '../common/Ui';
import { useGetTicketStatsQuery } from '../../services/api';

const statusColors = ['#4f78f5', '#56b6d7', '#3ccba5', '#a4b0c9'];
const statusLabels = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' };
const priorityColors = ['#3ccba5', '#f6b94d', '#f27585'];

export function TicketAnalytics() {
  const { data, isLoading, error, refetch } = useGetTicketStatsQuery();
  const reducedMotion = useReducedMotion();
  const stats = data?.data;
  if (isLoading) return <div aria-label="Loading ticket statistics" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="shimmer h-28 rounded-2xl"/>)}</div>;
  if (error || !stats) return <Panel className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-600">Ticket insights could not be loaded.</p><Button variant="secondary" onClick={refetch}>Retry insights</Button></Panel>;

  const statusData = (Object.keys(statusLabels) as (keyof typeof statusLabels)[]).map((status, index) => ({ name: statusLabels[status], value: stats.byStatus[status], color: statusColors[index] }));
  const priorityData = (['low', 'medium', 'high'] as const).map((priority, index) => ({ name: priority[0].toUpperCase() + priority.slice(1), count: stats.byPriority[priority], color: priorityColors[index] }));
  const cards = [
    { label: 'Total requests', value: stats.total, icon: TicketIcon, color: 'text-blue-600', background: 'bg-blue-50' },
    { label: 'Open', value: stats.byStatus.open, icon: Clock3, color: 'text-indigo-600', background: 'bg-indigo-50' },
    { label: 'In progress', value: stats.byStatus.in_progress, icon: Activity, color: 'text-cyan-600', background: 'bg-cyan-50' },
    { label: 'Resolved', value: stats.byStatus.resolved, icon: CheckCircle2, color: 'text-emerald-600', background: 'bg-emerald-50' },
  ];
  return <section aria-labelledby="insights-title" className="space-y-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">At a glance</p><h2 id="insights-title" className="mt-1 text-2xl font-extrabold text-[#172550]">Workspace insights</h2></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{cards.map((card, index) => <motion.div key={card.label} initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25, delay: reducedMotion ? 0 : index * .055 }}><Panel className="card-lift h-full"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${card.background} ${card.color}`}><card.icon size={19}/></div><p className="text-xs font-semibold text-slate-500">{card.label}</p><motion.p key={card.value} initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }} className="mt-1 text-3xl font-extrabold text-[#172550]" aria-label={`${card.value} ${card.label.toLowerCase()}`}>{card.value.toLocaleString()}</motion.p></Panel></motion.div>)}</div>
    {stats.total > 0 && <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[1fr_1fr_1.1fr]"><Panel><h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#172550]"><Layers3 size={17} className="text-blue-600"/>Ticket status</h3>{stats.total ? <><div role="img" aria-label={`Ticket status: ${statusData.map(item => `${item.name} ${item.value}`).join(', ')}`} className="h-48"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={80} stroke="none" isAnimationActive={!reducedMotion && statusData.filter(item => item.value > 0).length > 1} animationDuration={320}>{statusData.map(item => <Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><div className="flex flex-wrap gap-x-4 gap-y-2">{statusData.map(item => <span key={item.name} className="flex items-center gap-1.5 text-xs text-slate-600"><i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }}/>{item.name} {item.value}</span>)}</div></> : <p className="flex h-48 items-center justify-center text-sm text-slate-500">Your first ticket will appear here.</p>}</Panel>
      <Panel><h3 className="mb-3 text-sm font-extrabold text-[#172550]">Priority breakdown</h3>{stats.total ? <div role="img" aria-label={`Ticket priorities: ${priorityData.map(item => `${item.name} ${item.count}`).join(', ')}`} className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={priorityData} margin={{ top: 8, right: 8, left: -28, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--chart-grid)"/><XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "var(--chart-tick)" }}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "var(--chart-tick)" }}/><Tooltip/><Bar dataKey="count" radius={[7, 7, 0, 0]} isAnimationActive={!reducedMotion} animationDuration={320}>{priorityData.map(item => <Cell key={item.name} fill={item.color}/>)}</Bar></BarChart></ResponsiveContainer></div> : <p className="flex h-56 items-center justify-center text-sm text-slate-500">No priority data yet.</p>}</Panel>
      <Panel><h3 className="mb-4 text-sm font-extrabold text-[#172550]">Recent activity</h3>{stats.recent.length ? <ul className="space-y-3">{stats.recent.map(ticket => <li key={ticket.id} className="flex min-w-0 items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"><div className="min-w-0"><Link to={`/tickets/${ticket.id}`} className="block truncate text-sm font-semibold text-[#172550] hover:text-blue-600">{ticket.title}</Link><span className="text-xs text-slate-500">{new Date(ticket.createdAt).toLocaleDateString()}</span></div><Badge value={ticket.status}/></li>)}</ul> : <p className="flex h-48 items-center justify-center text-sm text-slate-500">No recent requests.</p>}</Panel></div>}
  </section>;
}
