export function getTenantRole(user) {
  if (user?.tenantRole) return user.tenantRole;
  if (user?.role === 'admin') return 'tenant_admin';
  return user?.role || null;
}

export function getRoleHomePath(user) {
  if (user?.isPlatformAdmin || user?.role === 'platform_admin') return '/platform-admin';

  const tenantRole = getTenantRole(user);
  if (tenantRole === 'tenant_admin') return '/admin';
  if (tenantRole === 'provider') return '/provider/dashboard';
  return '/';
}
