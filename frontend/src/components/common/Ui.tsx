import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Priority, Status } from '../../types';

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const colors = { primary: 'bg-blue-600 text-white hover:bg-blue-700', secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50', danger: 'bg-red-600 text-white hover:bg-red-700' };
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-medium shadow-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${colors[variant]} ${className}`} />;
}
export function Badge({ value }: { value: Status | Priority }) {
  const colors: Record<Status | Priority, string> = { open: 'bg-blue-100 text-blue-800', in_progress: 'bg-amber-100 text-amber-800', resolved: 'bg-green-100 text-green-800', closed: 'bg-slate-200 text-slate-800', low: 'bg-green-100 text-green-800', medium: 'bg-amber-100 text-amber-800', high: 'bg-red-100 text-red-800' };
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${colors[value]}`}>{value.replace('_', ' ')}</span>;
}
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) { return <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>; }
export function Loading() { return <div className="space-y-3" aria-label="Loading"><div className="h-16 animate-pulse rounded-lg bg-slate-200"/><div className="h-16 animate-pulse rounded-lg bg-slate-200"/><div className="h-16 animate-pulse rounded-lg bg-slate-200"/></div>; }
export function ErrorState({ onRetry }: { onRetry: () => void }) { return <Panel><p className="mb-4 text-slate-700">Unable to load this page. Please try again.</p><Button onClick={onRetry}>Retry</Button></Panel>; }
export function FieldError({ message }: { message?: string }) { return message ? <p role="alert" className="mt-1 text-sm text-red-600">{message}</p> : null; }
