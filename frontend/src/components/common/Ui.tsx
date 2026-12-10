import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { Priority, Status } from '../../types';

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const colors = {
    primary: 'bg-blue-600 text-white shadow-blue-600/20 hover:bg-blue-700 hover:shadow-blue-600/30',
    secondary: 'border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50',
    danger: 'bg-red-600 text-white shadow-red-600/15 hover:bg-red-700',
  };
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${colors[variant]} ${className}`} />;
}
export function Badge({ value }: { value: Status | Priority }) {
  const reducedMotion = useReducedMotion();
  const colors: Record<Status | Priority, string> = {
    open: 'bg-blue-50 text-blue-700 ring-blue-100', in_progress: 'bg-amber-50 text-amber-700 ring-amber-100',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-100', closed: 'bg-slate-100 text-slate-600 ring-slate-200',
    low: 'bg-emerald-50 text-emerald-700 ring-emerald-100', medium: 'bg-amber-50 text-amber-700 ring-amber-100', high: 'bg-rose-50 text-rose-700 ring-rose-100',
  };
  return <motion.span key={value} initial={reducedMotion ? false : { opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .2 }} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${colors[value]}`}><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current"/>{value.replace('_', ' ')}</motion.span>;
}
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) { return <div className={`soft-shadow rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 ${className}`}>{children}</div>; }
export function Loading({ variant = 'list' }: { variant?: 'list' | 'dashboard' | 'detail' | 'users' }) {
  if (variant === 'detail') return <div role="status" aria-label="Loading ticket details" className="space-y-5"><div className="shimmer h-40 rounded-3xl"/><div className="grid gap-5 lg:grid-cols-[1fr_300px]"><div className="space-y-5"><div className="shimmer h-40 rounded-2xl"/><div className="shimmer h-72 rounded-2xl"/></div><div className="shimmer h-64 rounded-2xl"/></div></div>;
  return <div role="status" aria-label={`Loading ${variant === 'users' ? 'users' : variant === 'dashboard' ? 'tickets' : 'content'}`} className="space-y-4">{variant === 'dashboard' && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="shimmer h-28 rounded-2xl"/>)}</div>}<div className="shimmer h-20 rounded-2xl"/><div className="shimmer h-20 rounded-2xl"/><div className="shimmer h-20 rounded-2xl"/></div>;
}
export function ErrorState({ onRetry }: { onRetry: () => void }) { return <Panel className="py-10 text-center"><span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500"><AlertCircle/></span><h2 className="text-lg font-bold">We couldn't load this page</h2><p className="mx-auto mb-5 mt-2 max-w-sm text-sm text-slate-500">Check your connection and try again. Your data is safe.</p><Button onClick={onRetry}><RotateCw size={16}/>Retry</Button></Panel>; }
export function FieldError({ message }: { message?: string }) { return message ? <p role="alert" className="mt-1.5 text-sm font-medium text-red-600">{message}</p> : null; }
