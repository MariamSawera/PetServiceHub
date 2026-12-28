import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/Auth/context/useAuth';
import LoadingSkeleton from '../ui/LoadingSkeleton';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSkeleton className="w-40" label="Loading your account" /></div>;
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
