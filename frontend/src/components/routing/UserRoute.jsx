import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/Auth/context/useAuth';
import { getRoleHomePath, getTenantRole } from '../../features/Auth/utils/roleNavigation';

export default function UserRoute() {
  const { user } = useAuth();

  const homePath = getRoleHomePath(user);
  if (homePath !== '/' && getTenantRole(user) !== 'user') return <Navigate to={homePath} replace />;
  return <Outlet />;
}