import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Headphones, LayoutDashboard, LogOut, Menu, Plus, Sparkles, Users, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLogoutMutation, errorMessage } from '../../services/api';
import { Realtime } from '../../services/realtime';
import type { User } from '../../types';
import { Button } from '../common/Ui';

export function Shell({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const section = location.pathname.includes('/admin/') ? 'User management' : location.pathname.includes('/tickets/new') ? 'Create ticket' : location.pathname.includes('/tickets/') ? 'Ticket details' : 'Dashboard';
  async function signOut() {
    try { await logout().unwrap(); toast.success('Signed out'); navigate('/login', { replace: true }); }
    catch (error) { toast.error(errorMessage(error)); }
  }
  const linkClass = ({ isActive }: { isActive: boolean }) => `group flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${isActive ? 'bg-white/15 text-white shadow-lg shadow-black/10 ring-1 ring-white/10' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`;
  return <div className="app-canvas min-h-screen lg:flex">
    <Realtime user={user}/>
    {open && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)}/>}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto bg-[#101a38] px-5 py-6 text-white shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-11 flex items-center justify-between px-1"><Link to="/dashboard" className="flex items-center gap-3 text-lg font-extrabold tracking-tight"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 shadow-lg shadow-blue-500/20"><Headphones size={21}/></span><span>HelpDesk <span className="font-medium text-blue-200">Lite</span></span></Link><button className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X/></button></div>
      <p className="mb-3 px-4 text-[11px] font-bold uppercase tracking-[.22em] text-slate-400">Workspace</p>
      <nav className="space-y-2" onClick={() => setOpen(false)}><NavLink to="/dashboard" className={linkClass}><LayoutDashboard size={18}/>Dashboard</NavLink><NavLink to="/tickets/new" className={linkClass}><Plus size={18}/>New ticket</NavLink>{user.role === 'admin' && <NavLink to="/admin/users" className={linkClass}><Users size={18}/>User management</NavLink>}</nav>
      <div className="mt-auto pt-10"><div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/10 p-5"><div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-400/15 blur-xl"/><Sparkles size={20} className="mb-4 text-teal-300"/><p className="relative text-sm font-bold">Need a hand?</p><p className="relative mt-1 text-xs leading-5 text-slate-300">Start a request and keep every update in one place.</p><Link to="/tickets/new" className="relative mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-white hover:underline">Start a request <ArrowUpRight size={15}/></Link></div><p className="mt-6 px-2 text-xs text-slate-500">Support made simple.</p></div>
    </aside>
    <div className="min-w-0 flex-1"><header className="glass-header sticky top-0 z-20 flex min-h-[76px] items-center justify-between border-b border-white/70 px-4 shadow-sm shadow-slate-100/70 sm:px-8"><div className="flex min-w-0 items-center gap-3"><button className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22}/></button><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-600">HelpDesk workspace</p><p className="truncate text-sm font-semibold text-slate-700">{section}</p></div></div><div className="ml-3 flex items-center gap-3"><div className="hidden text-right sm:block"><p className="max-w-40 truncate text-sm font-bold text-slate-800">{user.name}</p><p className="text-xs capitalize text-slate-500">{user.role}</p></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-blue-500/20" aria-hidden>{user.name.slice(0, 1).toUpperCase()}</span><Button variant="secondary" onClick={signOut} disabled={isLoading} aria-label="Log out" className="!px-3 sm:!px-4"><LogOut size={17}/><span className="hidden sm:inline">Log out</span></Button></div></header><main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-9"><div key={location.pathname} className="page-enter"><Outlet/></div></main></div>
  </div>;
}
