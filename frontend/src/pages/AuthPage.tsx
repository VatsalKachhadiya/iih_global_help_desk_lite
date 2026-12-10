import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Headphones } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useGetMeQuery, useLoginMutation, useSignupMutation, errorMessage } from '../services/api';
import { Button, FieldError } from '../components/common/Ui';

const baseSchema = z.object({ name: z.string().optional(), email: z.string().email('Enter a valid email'), password: z.string().min(8, 'Use at least 8 characters') });
type Values = z.infer<typeof baseSchema>;
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { data } = useGetMeQuery();
  const [visible, setVisible] = useState(false);
  const [login, loginState] = useLoginMutation();
  const [signup, signupState] = useSignupMutation();
  const navigate = useNavigate();
  const schema = baseSchema.superRefine((values, context) => { if (mode === 'signup' && (!values.name || values.name.trim().length < 2)) context.addIssue({ code: 'custom', path: ['name'], message: 'Enter at least 2 characters' }); });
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
  return <main className="flex min-h-screen items-center justify-center px-4 py-10"><div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9"><div className="mb-8 text-center"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white"><Headphones/></div><h1 className="text-2xl font-bold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1><p className="mt-2 text-slate-500">{mode === 'login' ? 'Sign in to manage your support tickets.' : 'Get support and track every request.'}</p></div><form onSubmit={handleSubmit(submit)} className="space-y-5">{mode === 'signup' && <div><label htmlFor="name">Full name</label><input id="name" autoComplete="name" {...register('name')} /><FieldError message={errors.name?.message}/></div>}<div><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" {...register('email')} /><FieldError message={errors.email?.message}/></div><div><label htmlFor="password">Password</label><div className="relative"><input id="password" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="pr-12" {...register('password')}/><button type="button" className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center text-slate-500" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div><FieldError message={errors.password?.message}/></div><Button type="submit" className="w-full" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Button></form><p className="mt-6 text-center text-sm text-slate-600">{mode === 'login' ? 'New here?' : 'Already have an account?'} <Link className="font-semibold text-blue-700 hover:underline" to={mode === 'login' ? '/signup' : '/login'}>{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p></div></main>;
}
