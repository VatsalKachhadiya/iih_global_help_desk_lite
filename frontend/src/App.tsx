import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useGetMeQuery } from './services/api';
import { Shell } from './components/layout/Shell';
import { Loading, ErrorState } from './components/common/Ui';
const AuthPage = lazy(() => import('./pages/AuthPage').then(module => ({ default: module.AuthPage })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(module => ({ default: module.Dashboard })));
const NewTicket = lazy(() => import('./pages/NewTicket').then(module => ({ default: module.NewTicket })));
const TicketDetails = lazy(() => import('./pages/TicketDetails').then(module => ({ default: module.TicketDetails })));
const AdminUsers = lazy(() => import('./pages/AdminUsers').then(module => ({ default: module.AdminUsers })));

function Protected() {
  const { data, isLoading, error, refetch } = useGetMeQuery();
  if (error && 'status' in error && error.status === 401) return <Navigate to="/login" replace/>;
  if (data) return <Shell user={data.data}/>;
  if (isLoading) return <div className="mx-auto max-w-xl p-8"><Loading/></div>;
  if (error) return <div className="mx-auto max-w-xl p-8"><ErrorState onRetry={refetch}/></div>;
  return <Navigate to="/login" replace/>;
}
function AdminOnly() {
  const { data } = useGetMeQuery();
  return data?.data.role === 'admin' ? <AdminUsers/> : <Navigate to="/dashboard" replace/>;
}
export default function App() { return <Suspense fallback={<div className="mx-auto max-w-xl p-8"><Loading/></div>}><Routes>
  <Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/>
  <Route element={<Protected/>}><Route path="/" element={<Navigate to="/dashboard" replace/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/tickets/new" element={<NewTicket/>}/><Route path="/tickets/:id" element={<TicketDetails/>}/><Route path="/admin/users" element={<AdminOnly/>}/></Route>
  <Route path="*" element={<div className="app-canvas flex min-h-screen items-center justify-center p-5"><div className="soft-shadow w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center"><span className="text-7xl font-black text-blue-500">404</span><h1 className="mt-3 text-2xl font-extrabold text-[#172550]">This page went missing</h1><p className="my-5 text-sm text-slate-500">The link may have changed. Your workspace is still here.</p><Link to="/dashboard" className="inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">Go to dashboard</Link></div></div>}/>
</Routes></Suspense>; }
