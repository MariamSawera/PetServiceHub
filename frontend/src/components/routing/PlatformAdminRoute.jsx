import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/Auth/context/useAuth';
import LoadingSkeleton from '../ui/LoadingSkeleton';

export default function PlatformAdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSkeleton className="w-40" label="Loading platform account" /></div>;
  }

  if (!user) return <Navigate to="/login" replace />;
  return user.isPlatformAdmin || user.role === 'platform_admin'
    ? <Outlet />
    : <Navigate to="/admin" replace />;
}
