import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Headphones, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { toast } from 'react-hot-toast';
import supportTeam from '../assets/support-team.webp';
import { useGetMeQuery, useLoginMutation, useSignupMutation, errorMessage } from '../services/api';
import { Button, FieldError } from '../components/common/Ui';
import { ThemeToggle } from '../components/common/ThemeToggle';

const baseSchema = z.object({ name: z.string().optional(), email: z.string().email('Enter a valid email'), password: z.string().min(8, 'Use at least 8 characters') });
type Values = z.infer<typeof baseSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { data } = useGetMeQuery();
  const [visible, setVisible] = useState(false);
  const [login, loginState] = useLoginMutation();
  const [signup, signupState] = useSignupMutation();
  const navigate = useNavigate();
  const schema = baseSchema.superRefine((values, context) => {
    if (mode === 'signup' && (!values.name || values.name.trim().length < 2)) context.addIssue({ code: 'custom', path: ['name'], message: 'Enter at least 2 characters' });
  });
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  if (data) return <Navigate to="/dashboard" replace/>;

  async function submit(values: Values) {
    try {
      if (mode === 'signup') await signup({ name: values.name ?? '', email: values.email, password: values.password }).unwrap();
      else await login({ email: values.email, password: values.password }).unwrap();
      toast.success(mode === 'signup' ? 'Account created' : 'Welcome back');
      navigate('/dashboard', { replace: true });
    } catch (error) { toast.error(errorMessage(error)); }
  }
  const loading = loginState.isLoading || signupState.isLoading;

  return <main className="min-h-screen bg-[#f6f8fd] lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(480px,.95fr)]">
    <section className="relative hidden min-h-screen flex-col overflow-hidden bg-[#101b3e] px-10 pb-10 pt-9 text-white lg:flex xl:px-16" aria-label="About HelpDesk Lite">
      <div className="pointer-events-none absolute -left-28 top-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl"/>
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl"/>
      <div className="relative z-10 flex items-center gap-3 text-xl font-extrabold tracking-tight"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-600 shadow-xl shadow-blue-500/20"><Headphones size={23}/></span>HelpDesk <span className="-ml-2 font-medium text-blue-200">Lite</span></div>
      <div className="relative z-10 mt-12 max-w-xl xl:mt-16"><p className="mb-4 text-xs font-bold uppercase tracking-[.24em] text-teal-300">A clearer way to get support</p><h2 className="text-4xl font-extrabold leading-[1.12] tracking-tight xl:text-5xl">Good support starts with a great conversation.</h2><p className="mt-5 max-w-lg text-base leading-7 text-blue-100/80">Bring every request, update, and conversation together in one calm workspace.</p></div>
      <div className="relative z-10 flex flex-1 items-end justify-center"><img src={supportTeam} alt="" className="float-soft max-h-[480px] w-full max-w-[700px] object-contain drop-shadow-2xl"/></div>
      <div className="relative z-10 mt-3 flex items-center gap-2 text-xs font-medium text-blue-100/70"><CheckCircle2 size={16} className="text-teal-300"/>A simple space for your whole team</div>
    </section>

    <section className="relative flex min-h-screen items-center justify-center px-5 py-8 sm:px-10 lg:px-14"><ThemeToggle className="absolute right-5 top-5 sm:right-10 lg:right-14"/><div className="rise-in w-full max-w-md">
      <div className="mb-7 flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#172550] lg:hidden"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><Headphones size={19}/></span>HelpDesk <span className="-ml-1 font-medium text-blue-600">Lite</span></div>
      <div className="relative mb-8 h-36 overflow-hidden rounded-3xl bg-gradient-to-br from-[#172961] via-[#2854bd] to-[#4e86e1] px-6 py-5 text-white shadow-lg shadow-blue-900/10 lg:hidden"><p className="relative z-10 max-w-[50%] text-lg font-bold leading-6">Support that moves with you.</p><img src={supportTeam} alt="" className="absolute -bottom-5 -right-5 h-44 w-52 object-contain"/></div>
      <div className="mb-8"><p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-blue-600">{mode === 'login' ? 'Welcome to your workspace' : 'Join the conversation'}</p><h1 className="text-3xl font-extrabold tracking-tight text-[#172550] sm:text-4xl">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1><p className="mt-3 text-sm leading-6 text-slate-500">{mode === 'login' ? 'Sign in to stay close to every support update.' : 'Get started and keep your support requests organized.'}</p></div>
      <form onSubmit={handleSubmit(submit)} className="space-y-5">
        {mode === 'signup' && <div><label htmlFor="name">Full name</label><div className="relative"><UserRound size={18} className="pointer-events-none absolute left-4 top-3.5 text-slate-400"/><input id="name" autoComplete="name" className="pl-11" placeholder="Your name" {...register('name')}/></div><FieldError message={errors.name?.message}/></div>}
        <div><label htmlFor="email">Email</label><div className="relative"><Mail size={18} className="pointer-events-none absolute left-4 top-3.5 text-slate-400"/><input id="email" type="email" autoComplete="email" className="pl-11" placeholder="you@company.com" {...register('email')}/></div><FieldError message={errors.email?.message}/></div>
        <div><label htmlFor="password">Password</label><div className="relative"><LockKeyhole size={18} className="pointer-events-none absolute left-4 top-3.5 text-slate-400"/><input id="password" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="pl-11 pr-12" placeholder="Enter your password" {...register('password')}/><button type="button" className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div><FieldError message={errors.password?.message}/></div>
        <Button type="submit" className="w-full !py-3.5" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} {!loading && <ArrowRight size={18}/>}</Button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-600">{mode === 'login' ? 'New to HelpDesk Lite?' : 'Already have an account?'} <Link className="font-bold text-blue-700 underline-offset-4 transition hover:underline" to={mode === 'login' ? '/signup' : '/login'}>{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p>
      <p className="mt-12 text-center text-xs text-slate-400">A simpler day starts here.</p>
    </div></section>
  </main>;
}
