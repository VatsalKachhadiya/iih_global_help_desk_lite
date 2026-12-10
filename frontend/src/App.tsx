import { Navigate, Route, Routes } from 'react-router-dom';
import { useGetMeQuery } from './services/api';
import { Shell } from './components/layout/Shell';
import { Loading, ErrorState } from './components/common/Ui';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { NewTicket } from './pages/NewTicket';
import { TicketDetails } from './pages/TicketDetails';
import { AdminUsers } from './pages/AdminUsers';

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
export default function App() { return <Routes>
  <Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/>
  <Route element={<Protected/>}><Route path="/" element={<Navigate to="/dashboard" replace/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/tickets/new" element={<NewTicket/>}/><Route path="/tickets/:id" element={<TicketDetails/>}/><Route path="/admin/users" element={<AdminOnly/>}/></Route>
  <Route path="*" element={<div className="mx-auto max-w-lg px-4 py-20 text-center"><h1 className="text-4xl font-bold">404</h1><p className="my-5">Page not found</p><a href="/dashboard" className="text-blue-700 underline">Go to dashboard</a></div>}/>
</Routes>; }
