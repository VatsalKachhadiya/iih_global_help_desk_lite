import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Menu, Plus, LogOut, Users, X, Headphones } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLogoutMutation, errorMessage } from '../../services/api';
import { Realtime } from '../../services/realtime';
import type { User } from '../../types';
import { Button } from '../common/Ui';

export function Shell({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();
  async function signOut() {
    try { await logout().unwrap(); toast.success('Signed out'); navigate('/login', { replace: true }); }
    catch (error) { toast.error(errorMessage(error)); }
  }
  const linkClass = ({ isActive }: { isActive: boolean }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 font-medium ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`;
  return <div className="min-h-screen lg:flex">
    <Realtime user={user}/>
    {open && <button aria-label="Close navigation" className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)}/>}
    <aside className={`fixed inset-y-0 left-0 z-30 w-64 border-r border-slate-200 bg-white p-5 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-10 flex items-center justify-between"><Link to="/dashboard" className="flex items-center gap-2 text-xl font-bold text-blue-700"><Headphones size={25}/>HelpDesk Lite</Link><button className="min-h-11 min-w-11 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X/></button></div>
      <nav className="space-y-2" onClick={() => setOpen(false)}><NavLink to="/dashboard" className={linkClass}><LayoutDashboard size={19}/>Dashboard</NavLink><NavLink to="/tickets/new" className={linkClass}><Plus size={19}/>New ticket</NavLink>{user.role === 'admin' && <NavLink to="/admin/users" className={linkClass}><Users size={19}/>User management</NavLink>}</nav>
    </aside>
    <div className="min-w-0 flex-1"><header className="flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8"><button className="flex min-h-11 min-w-11 items-center justify-center lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu/></button><div className="ml-auto flex items-center gap-3"><div className="max-w-40 truncate text-right sm:max-w-none"><p className="truncate font-semibold">{user.name}</p><p className="text-xs capitalize text-slate-500">{user.role}</p></div><Button variant="secondary" onClick={signOut} disabled={isLoading} aria-label="Log out"><LogOut size={17}/><span className="hidden sm:inline">Log out</span></Button></div></header><main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-8"><Outlet/></main></div>
  </div>;
}
