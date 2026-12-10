import { useEffect, useState } from 'react';
import { ToastBar, Toaster, toast } from 'react-hot-toast';
import { X } from 'lucide-react';

export function AppToaster() {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  useEffect(() => { const query = window.matchMedia('(max-width: 639px)'); const update = () => setMobile(query.matches); query.addEventListener('change', update); return () => query.removeEventListener('change', update); }, []);
  return <Toaster position={mobile ? 'bottom-center' : 'top-right'} toastOptions={{ duration: 3500, style: { borderRadius: '14px', background: 'var(--toast-bg)', color: 'var(--toast-text)', padding: '10px 12px', boxShadow: '0 18px 45px -20px rgba(18,35,75,.55)' } }}>{item => <ToastBar toast={item}>{({ icon, message }) => <div className="flex items-center gap-2 text-sm">{icon}<span className="min-w-0 flex-1">{message}</span><button type="button" onClick={() => toast.dismiss(item.id)} aria-label="Dismiss notification" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-70 transition hover:bg-slate-500/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"><X size={14}/></button></div>}</ToastBar>}</Toaster>;
}
