import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/Auth/context/useAuth';
import { getTenantRole } from '../../features/Auth/utils/roleNavigation';
import LoadingSkeleton from '../ui/LoadingSkeleton';

export default function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSkeleton className="w-40" label="Loading admin account" /></div>;
  }

  if (!user) return <Navigate to="/login" replace />;
  return getTenantRole(user) === 'tenant_admin'
    ? <Outlet />
    : <Navigate to="/" replace />;
}
