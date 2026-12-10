import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Headphones, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Sparkles, Users, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLogoutMutation, errorMessage } from '../../services/api';
import { Realtime } from '../../services/realtime';
import type { User } from '../../types';
import { Button } from '../common/Ui';
import { ThemeToggle } from '../common/ThemeToggle';

export function Shell({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const section = location.pathname.includes('/admin/') ? 'User management' : location.pathname.includes('/tickets/new') ? 'Create ticket' : location.pathname.includes('/tickets/') ? 'Ticket details' : 'Dashboard';
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  useEffect(() => { const query = window.matchMedia('(min-width: 1024px)'); const update = () => setDesktop(query.matches); query.addEventListener('change', update); return () => query.removeEventListener('change', update); }, []);
  useEffect(() => {
    if (!open || desktop) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebarRef.current?.querySelector<HTMLButtonElement>('button[aria-label="Close menu"]')?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); return; }
      if (event.key !== 'Tab' || !sidebarRef.current) return;
      const items = [...sidebarRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKey); menuRef.current?.focus(); };
  }, [open, desktop]);
  async function signOut() {
    try { await logout().unwrap(); toast.success('Signed out'); navigate('/login', { replace: true }); }
    catch (error) { toast.error(errorMessage(error)); }
  }
  const linkClass = ({ isActive }: { isActive: boolean }) => `group flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${collapsed ? 'lg:justify-center lg:px-0' : ''} ${isActive ? 'bg-white/15 text-white shadow-lg shadow-black/10 ring-1 ring-white/10' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`;
  return <div className="app-canvas min-h-screen lg:flex">
    <Realtime user={user} onConnectionChange={setConnected}/>
    <AnimatePresence>{open && !desktop && <motion.button aria-label="Close navigation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : .2 }} className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)}/>}</AnimatePresence>
    <aside ref={sidebarRef} inert={!desktop && !open} className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col overflow-y-auto bg-[#101a38] px-5 py-6 text-white shadow-2xl transition-[transform,width] duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${collapsed ? 'lg:w-20' : 'lg:w-72'} ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-11 flex items-center justify-between px-1"><Link to="/dashboard" aria-label="HelpDesk Lite dashboard" className="flex items-center gap-3 text-lg font-extrabold tracking-tight"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 shadow-lg shadow-blue-500/20"><Headphones size={21}/></span><span className={collapsed ? 'lg:hidden' : ''}>HelpDesk <span className="font-medium text-blue-200">Lite</span></span></Link><button className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X/></button></div>
      <p className={`mb-3 px-4 text-[11px] font-bold uppercase tracking-[.22em] text-slate-400 ${collapsed ? 'lg:sr-only' : ''}`}>Workspace</p>
      <nav className="space-y-2" onClick={() => setOpen(false)}><NavLink to="/dashboard" aria-label="Dashboard" title={collapsed ? 'Dashboard' : undefined} className={linkClass}><LayoutDashboard size={18}/><span className={collapsed ? 'lg:hidden' : ''}>Dashboard</span></NavLink><NavLink to="/tickets/new" aria-label="New ticket" title={collapsed ? 'New ticket' : undefined} className={linkClass}><Plus size={18}/><span className={collapsed ? 'lg:hidden' : ''}>New ticket</span></NavLink>{user.role === 'admin' && <NavLink to="/admin/users" aria-label="User management" title={collapsed ? 'User management' : undefined} className={linkClass}><Users size={18}/><span className={collapsed ? 'lg:hidden' : ''}>User management</span></NavLink>}</nav>
      <div className="mt-auto pt-10"><div className={collapsed ? 'lg:hidden' : ''}><div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/10 p-5"><div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-400/15 blur-xl"/><Sparkles size={20} className="mb-4 text-teal-300"/><p className="relative text-sm font-bold">Need a hand?</p><p className="relative mt-1 text-xs leading-5 text-slate-300">Start a request and keep every update in one place.</p><Link to="/tickets/new" className="relative mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-white hover:underline">Start a request <ArrowUpRight size={15}/></Link></div><p className="mt-6 px-2 text-xs text-slate-500">Support made simple.</p></div><button type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => !value)} className="mt-5 hidden min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white lg:flex">{collapsed ? <PanelLeftOpen size={18}/> : <><PanelLeftClose size={18}/>Collapse</>}</button></div>
    </aside>
    <div className="min-w-0 flex-1"><header className="glass-header sticky top-0 z-20 flex min-h-[76px] items-center justify-between border-b border-white/70 px-4 shadow-sm shadow-slate-100/70 sm:px-8"><div className="flex min-w-0 items-center gap-3"><button ref={menuRef} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={22}/></button><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-600">HelpDesk workspace</p><p className="truncate text-sm font-semibold text-slate-700">{section}</p></div></div><div className="ml-3 flex items-center gap-2 sm:gap-3"><span role="status" aria-label={connected ? 'Live connection active' : 'Live connection reconnecting'} className="hidden items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 xl:inline-flex"><span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400'}`}/>{connected ? 'Live' : 'Reconnecting'}</span><div className="hidden text-right sm:block"><p className="max-w-40 truncate text-sm font-bold text-slate-800">{user.name}</p><p className="text-xs capitalize text-slate-500">{user.role}</p></div><span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-blue-500/20 sm:flex" aria-hidden>{user.name.slice(0, 1).toUpperCase()}</span><ThemeToggle/><Button variant="secondary" onClick={signOut} disabled={isLoading} aria-label="Log out" className="!px-3 sm:!px-4"><LogOut size={17}/><span className="hidden sm:inline">Log out</span></Button></div></header><main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-9"><AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -8 }} transition={{ duration: .22 }}><Outlet/></motion.div></AnimatePresence></main></div>
  </div>;
}
