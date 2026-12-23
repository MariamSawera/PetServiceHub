import api from '../../../lib/axios';

export const getCurrentUser = () => api.get('/api/auth/me');

export const login = (email, password) => api.post('/api/auth/login', { email, password });

export const signup = (payload) => api.post('/api/auth/signup', payload);

export const logout = () => api.post('/api/auth/logout');

export const switchTenant = (tenantId) => api.post('/api/auth/switch-tenant', { tenantId });

export const googleLoginUrl = () => {
  const tenantSlug = localStorage.getItem('pawcareTenant')
    || import.meta.env.VITE_TENANT_SLUG
    || 'default';
  return `${api.defaults.baseURL}/api/auth/google?tenant=${encodeURIComponent(tenantSlug)}`;
};
