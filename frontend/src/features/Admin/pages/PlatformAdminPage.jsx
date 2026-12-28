import { useEffect, useState } from 'react';
import { Building2, CalendarDays, ClipboardList, Globe2, Inbox, LogOut, MessageSquareText, PawPrint, Plus, ShieldCheck, Star, Stethoscope, Trash2, UsersRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../Auth/context/useAuth';
import LoadingSkeleton from '../../../components/ui/LoadingSkeleton';
import { useConfirmation } from '../../../app/providers/useConfirmation';
import {
  createPlatformTenant,
  deletePlatformClinic,
  deletePlatformPost,
  deletePlatformTenant,
  getPlatformAuditLogs,
  getPlatformClinics,
  getPlatformMemberships,
  getPlatformOverview,
  getPlatformPosts,
  getPlatformTenants,
  getPlatformUsers,
  updatePlatformTenant,
  updatePlatformUser,
  updatePlatformAccountStatus,
  updatePlatformMembershipStatus,
} from '../services/platformAdminApi';
import ContactInbox from '../components/ContactInbox';

const PLATFORM_TABS = [
  { id: 'tenants', label: 'Tenants', icon: Building2 },
  { id: 'users', label: 'Users', icon: UsersRound },
  { id: 'clinics', label: 'Clinics', icon: Stethoscope },
  { id: 'posts', label: 'Community', icon: MessageSquareText },
  { id: 'audit', label: 'Audit logs', icon: ClipboardList },
  { id: 'memberships', label: 'Memberships', icon: ShieldCheck },
  { id: 'messages', label: 'Contact Messages', icon: Inbox },
];

export default function PlatformAdminPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isInboxRoute = pathname.replace(/\/$/, '') === '/platform-admin/messages';
  const { logout } = useAuth();
  const confirm = useConfirmation();
  const [tab, setTab] = useState('tenants');
  const [overview, setOverview] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0d9488');
  const [secondaryColor, setSecondaryColor] = useState('#7c3aed');
  const [supportEmail, setSupportEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [clinics, setClinics] = useState([]);
  const [posts, setPosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTenantId, setAuditTenantId] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [appliedAuditFilters, setAppliedAuditFilters] = useState({ tenantId: '', action: '' });
  const [memberships, setMemberships] = useState([]);
  const [editingTenant, setEditingTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        setOverview((await getPlatformOverview()).data);
        setTenants((await getPlatformTenants()).data);
        setUsers((await getPlatformUsers()).data);
      } catch (loadError) {
        setError(loadError.response?.data?.message || 'Could not load platform admin data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (tab === 'clinics') getPlatformClinics().then(({ data }) => setClinics(data)).catch((e) => setError(e.response?.data?.message || 'Could not load clinics'));
    if (tab === 'posts') getPlatformPosts().then(({ data }) => setPosts(data)).catch((e) => setError(e.response?.data?.message || 'Could not load posts'));
    if (tab === 'memberships') getPlatformMemberships().then(({ data }) => setMemberships(data)).catch((e) => setError(e.response?.data?.message || 'Could not load memberships'));
  }, [tab]);

  useEffect(() => {
    if (tab !== 'audit') return undefined;
    let active = true;
    setError('');
    getPlatformAuditLogs(appliedAuditFilters)
      .then(({ data }) => {
        if (active) setAuditLogs(data);
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || 'Could not load audit logs');
      });

    return () => {
      active = false;
    };
  }, [tab, appliedAuditFilters]);

  const submitTenant = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const { data } = await createPlatformTenant({
        name,
        slug,
        subdomain,
        customDomain,
        branding: { logoUrl, primaryColor, secondaryColor, supportEmail },
      });
      setTenants((current) => [data, ...current]);
      setOverview((current) => current ? {
        ...current,
        stats: { ...current.stats, tenants: current.stats.tenants + 1, activeTenants: current.stats.activeTenants + 1 },
      } : current);
      setName('');
      setSlug('');
      setSubdomain('');
      setCustomDomain('');
      setLogoUrl('');
      setSupportEmail('');
    } catch (createError) {
      setError(createError.response?.data?.message || 'Could not create tenant');
    }
  };

  const saveTenantChanges = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const payload = {
        name: editingTenant.name,
        subdomain: editingTenant.subdomain || '',
        customDomain: editingTenant.customDomain || '',
        branding: editingTenant.branding || {},
      };
      const { data } = await updatePlatformTenant(editingTenant._id, payload);
      setTenants((current) => current.map((tenant) => tenant._id === data._id ? data : tenant));
      setEditingTenant(null);
    } catch (updateError) {
      setError(updateError.response?.data?.message || 'Could not update tenant');
    }
  };

  const runConfirmed = ({ title, description, variant = 'warning', confirmText = 'Confirm', action, errorMessage }) =>
    confirm({
      title,
      description,
      variant,
      confirmText,
      onConfirm: async () => {
        try {
          await action();
        } catch (actionError) {
          setError(actionError.response?.data?.message || errorMessage);
        }
      },
    });

  const handleDeleteTenant = (tenant) => runConfirmed({
    title: 'Permanently delete this tenant?',
    description: `Permanently delete ${tenant.name} and all tenant-owned data? This cannot be undone.`,
    variant: 'danger',
    confirmText: 'Delete tenant',
    errorMessage: 'Could not delete tenant',
    action: async () => {
      await deletePlatformTenant(tenant._id);
      setTenants((current) => current.filter((item) => item._id !== tenant._id));
    },
  });

  const handleDeleteClinic = (clinic) => runConfirmed({
    title: 'Delete this clinic?',
    description: `Delete ${clinic.name} and its appointments and reviews?`,
    variant: 'danger',
    confirmText: 'Delete clinic',
    errorMessage: 'Could not delete clinic',
    action: async () => {
      await deletePlatformClinic(clinic._id);
      setClinics((current) => current.filter((item) => item._id !== clinic._id));
    },
  });

  const handleDeletePost = (post) => runConfirmed({
    title: 'Delete this post?',
    description: `Delete "${post.title}" and its comments?`,
    variant: 'danger',
    confirmText: 'Delete post',
    errorMessage: 'Could not delete post',
    action: async () => {
      await deletePlatformPost(post._id);
      setPosts((current) => current.filter((item) => item._id !== post._id));
    },
  });

  const handleTenantActiveToggle = (tenant) => {
    const nextActive = !tenant.active;
    return runConfirmed({
      title: `${nextActive ? 'Activate' : 'Deactivate'} this tenant?`,
      description: `${nextActive ? 'Restore access for' : 'Temporarily prevent access for'} ${tenant.name}?`,
      variant: 'warning',
      confirmText: nextActive ? 'Activate tenant' : 'Deactivate tenant',
      errorMessage: 'Could not update tenant',
      action: async () => {
        const { data } = await updatePlatformTenant(tenant._id, { active: nextActive });
        setTenants((current) => current.map((item) => item._id === tenant._id ? data : item));
      },
    });
  };

  const handleUserTenantChange = (user, nextTenantId) => {
    if (nextTenantId === user.tenantId?._id) return;
    const nextTenant = tenants.find((tenant) => tenant._id === nextTenantId);
    return runConfirmed({
      title: 'Reassign this user?',
      description: `Move ${user.name} from ${user.tenantId?.name || 'their current tenant'} to ${nextTenant?.name || 'the selected tenant'}?`,
      variant: 'warning',
      confirmText: 'Reassign user',
      errorMessage: 'Could not reassign user',
      action: async () => {
        const { data } = await updatePlatformUser(user._id, { tenantId: nextTenantId });
        setUsers((current) => current.map((item) => item._id === user._id ? data : item));
      },
    });
  };

  const handleUserRoleChange = (user, nextRole) => {
    const currentRole = user.role === 'tenant_admin' ? 'admin' : user.role;
    if (nextRole === currentRole) return;
    return runConfirmed({
      title: "Change this user's role?",
      description: `Change ${user.name}'s role from ${currentRole} to ${nextRole}?`,
      variant: 'warning',
      confirmText: 'Update role',
      errorMessage: 'Could not update role',
      action: async () => {
        const { data } = await updatePlatformUser(user._id, { role: nextRole });
        setUsers((current) => current.map((item) => item._id === user._id ? data : item));
      },
    });
  };

  const handleUserVerificationToggle = (user) => {
    const nextVerified = !user.isVerified;
    return runConfirmed({
      title: `${nextVerified ? 'Verify' : 'Remove verification from'} this user?`,
      description: `${nextVerified ? 'Mark' : 'Unmark'} ${user.name} as verified?`,
      variant: 'warning',
      confirmText: nextVerified ? 'Verify user' : 'Remove verification',
      errorMessage: 'Could not update verification',
      action: async () => {
        const { data } = await updatePlatformUser(user._id, { isVerified: nextVerified });
        setUsers((current) => current.map((item) => item._id === user._id ? data : item));
      },
    });
  };

  const handleUserSuspensionToggle = (user) => {
    const nextSuspended = !user.suspended;
    return runConfirmed({
      title: `${nextSuspended ? 'Suspend' : 'Restore'} this account?`,
      description: `${nextSuspended ? 'Prevent' : 'Restore'} ${user.name}'s account access?`,
      variant: 'warning',
      confirmText: nextSuspended ? 'Suspend account' : 'Restore account',
      errorMessage: 'Could not update account',
      action: async () => {
        const { data } = await updatePlatformAccountStatus(user._id, nextSuspended);
        setUsers((current) => current.map((item) => item._id === user._id ? { ...item, suspended: data.suspended } : item));
      },
    });
  };

  const handleMembershipStatusChange = (membership, nextStatus) => {
    if (nextStatus === membership.status) return;
    const memberName = membership.userId?.name || 'This member';
    const tenantName = membership.tenantId?.name || 'this tenant';
    return runConfirmed({
      title: `Change ${memberName}'s membership status?`,
      description: `Change their membership in ${tenantName} from ${membership.status} to ${nextStatus}?`,
      variant: nextStatus === 'revoked' ? 'danger' : 'warning',
      confirmText: `Set ${nextStatus}`,
      errorMessage: 'Could not update membership',
      action: async () => {
        const { data } = await updatePlatformMembershipStatus(membership._id, nextStatus);
        setMemberships((current) => current.map((item) => item._id === membership._id ? data : item));
      },
    });
  };

  const handleMembershipUserSuspensionToggle = (membership) => {
    const user = membership.userId;
    if (!user?._id) return;
    const nextSuspended = !user.suspended;
    return runConfirmed({
      title: `${nextSuspended ? 'Suspend' : 'Restore'} this account?`,
      description: `${nextSuspended ? 'Prevent' : 'Restore'} ${user.name || 'this member'}'s account access?`,
      variant: 'warning',
      confirmText: nextSuspended ? 'Suspend account' : 'Restore account',
      errorMessage: 'Could not update account',
      action: async () => {
        await updatePlatformAccountStatus(user._id, nextSuspended);
        setMemberships((current) => current.map((item) => item.userId?._id === user._id
          ? { ...item, userId: { ...item.userId, suspended: nextSuspended } }
          : item));
      },
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (logoutError) {
      setError(logoutError.response?.data?.message || 'Could not log out');
    }
  };

  const openTab = (nextTab) => {
    if (isInboxRoute) navigate('/platform-admin', { replace: true });
    setTab(nextTab);
  };

  const stats = overview?.stats || {};
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-64 border-r border-slate-200 bg-white px-4 py-6 lg:flex lg:flex-col">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white"><Globe2 size={21} /></div>
          <div><p className="font-black text-slate-950">PetServiceHub</p><p className="text-xs font-semibold text-slate-400">Platform Admin</p></div>
        </div>
        <nav className="space-y-1">
          {PLATFORM_TABS.map((item) => (
            <button key={item.id} type="button" onClick={() => item.id === 'messages' ? navigate('/platform-admin/messages') : openTab(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition ${(isInboxRoute ? item.id === 'messages' : tab === item.id) ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <item.icon size={18} />{item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="lg:ml-64">
        <header className="border-b border-slate-200 bg-white px-5 py-4 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Platform control</p><h1 className="mt-1 text-2xl font-black text-slate-950">{PLATFORM_TABS.find((item) => item.id === (isInboxRoute ? 'messages' : tab))?.label || 'Platform Administration'}</h1></div>
            <div className="flex items-center gap-2">
              <a href="/admin" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:border-teal-200">Open tenant admin</a>
              <button type="button" onClick={handleLogout} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                <LogOut size={16} /> Log out
              </button>
            </div>
          </div>
          <nav className="mt-4 flex gap-2 overflow-x-auto lg:hidden">
            {PLATFORM_TABS.map((item) => (
              <button key={item.id} type="button" onClick={() => item.id === 'messages' ? navigate('/platform-admin/messages') : openTab(item.id)} className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${(isInboxRoute ? item.id === 'messages' : tab === item.id) ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                <item.icon size={14} />{item.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="mx-auto max-w-7xl p-5 lg:p-8">
        {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}
        {loading ? <div className="rounded-2xl bg-white p-10 text-center"><LoadingSkeleton className="mx-auto w-32" label="Loading platform dashboard" /></div> : isInboxRoute ? (
          <ContactInbox scope="platform" tenants={tenants} />
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Total tenants', value: stats.tenants, Icon: Building2 },
                { label: 'Active tenants', value: stats.activeTenants, Icon: Globe2 },
                { label: 'Total users', value: stats.users, Icon: UsersRound },
                { label: 'Total admins', value: stats.admins, Icon: ShieldCheck },
                { label: 'Total providers', value: stats.providers, Icon: Stethoscope },
                { label: 'Total clinics', value: stats.clinics, Icon: Building2 },
                { label: 'Total pets', value: stats.pets, Icon: PawPrint },
                { label: 'Total appointments', value: stats.appointments, Icon: CalendarDays },
                { label: 'Total reviews', value: stats.reviews, Icon: Star },
                { label: 'Total community posts', value: stats.posts, Icon: MessageSquareText },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">{card.label}</p><p className="mt-2 text-3xl font-black text-slate-950">{card.value || 0}</p></div><card.Icon className="text-violet-600" size={22} /></div></div>
              ))}
            </div>

            {tab === 'tenants' && (
              <div className="mt-4 grid gap-5 lg:grid-cols-[320px_1fr]">
                <form onSubmit={submitTenant} className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 font-black text-slate-950"><Plus size={18} />Create tenant</h2>
                  <label className="mt-5 block text-sm font-bold text-slate-700">Name<input value={name} onChange={(event) => setName(event.target.value)} required className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="PawCare East" /></label>
                  <label className="mt-4 block text-sm font-bold text-slate-700">Slug<input value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} required pattern="[a-z0-9-]+" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="pawcare-east" /></label>
                  <label className="mt-4 block text-sm font-bold text-slate-700">Subdomain<input value={subdomain} onChange={(event) => setSubdomain(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} pattern="[a-z0-9-]*" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="east" /></label>
                  <label className="mt-4 block text-sm font-bold text-slate-700">Custom domain<input value={customDomain} onChange={(event) => setCustomDomain(event.target.value.toLowerCase())} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="pawcare-east.com" /></label>
                  <label className="mt-4 block text-sm font-bold text-slate-700">Logo URL<input value={logoUrl} onChange={(event) => setLogoUrl(event.target.value)} type="url" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="https://..." /></label>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <label className="text-sm font-bold text-slate-700">Primary<input value={primaryColor} onChange={(event) => setPrimaryColor(event.target.value)} type="color" className="mt-2 h-11 w-full rounded-lg border border-slate-200 p-1" /></label>
                    <label className="text-sm font-bold text-slate-700">Secondary<input value={secondaryColor} onChange={(event) => setSecondaryColor(event.target.value)} type="color" className="mt-2 h-11 w-full rounded-lg border border-slate-200 p-1" /></label>
                  </div>
                  <label className="mt-4 block text-sm font-bold text-slate-700">Support email<input value={supportEmail} onChange={(event) => setSupportEmail(event.target.value)} type="email" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="support@example.com" /></label>
                  <button type="submit" className="mt-5 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white">Create tenant</button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Tenant</th><th className="px-5 py-3">Slug</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Created</th><th className="px-5 py-3">Actions</th></tr></thead>
                    <tbody>{tenants.map((tenant) => (
                      <tr key={tenant._id} className="border-t border-slate-100">
                        <td className="px-5 py-4 font-bold text-slate-900">{tenant.name}</td>
                        <td className="px-5 py-4 font-mono text-xs text-slate-500">{tenant.slug}</td>
                        <td className="px-5 py-4"><button type="button" onClick={() => handleTenantActiveToggle(tenant)} className={`rounded-full px-3 py-1 text-xs font-bold ${tenant.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{tenant.active ? 'Active' : 'Inactive'}</button></td>
                        <td className="px-5 py-4 text-slate-500">{tenant.createdAt ? new Date(tenant.createdAt).toLocaleDateString() : '-'}</td>
                        <td className="px-5 py-4"><div className="flex gap-2"><button type="button" onClick={() => setEditingTenant({ ...tenant, branding: tenant.branding || {} })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-700">Edit</button>{tenant.slug !== 'default' && <button type="button" aria-label={`Delete ${tenant.name}`} onClick={() => handleDeleteTenant(tenant)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 size={15} /></button>}</div></td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Tenant</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Verification / Account</th></tr></thead>
                  <tbody>{users.map((item) => (
                    <tr key={item._id} className="border-t border-slate-100">
                      <td className="px-5 py-4"><p className="font-bold text-slate-900">{item.name}</p><p className="text-xs text-slate-400">{item.email}</p></td>
                      <td className="px-5 py-4"><select value={item.tenantId?._id || ''} onChange={(event) => handleUserTenantChange(item, event.target.value)} className="max-w-48 rounded-lg border border-slate-200 px-2 py-2">{tenants.map((tenant) => <option key={tenant._id} value={tenant._id}>{tenant.name}</option>)}</select></td>
                      <td className="px-5 py-4"><select value={item.role === 'tenant_admin' ? 'admin' : item.role} onChange={(event) => handleUserRoleChange(item, event.target.value)} className="rounded-lg border border-slate-200 px-2 py-2"><option value="user">User</option><option value="provider">Provider</option><option value="admin">Tenant admin</option><option value="platform_admin">Platform admin</option></select></td>
                      <td className="px-5 py-4"><div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => handleUserVerificationToggle(item)} className={`rounded-full px-3 py-1 text-xs font-bold ${item.isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.isVerified ? 'Verified' : 'Not verified'}</button>
                        <button type="button" onClick={() => handleUserSuspensionToggle(item)} className={`rounded-full px-3 py-1 text-xs font-bold ${item.suspended ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{item.suspended ? 'Account suspended' : 'Suspend account'}</button>
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              </div>
            )}

            {tab === 'clinics' && (
              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {clinics.map((clinic) => (
                  <article key={clinic._id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div><div className="flex items-center gap-2"><Stethoscope size={17} className="text-violet-600" /><h2 className="font-black text-slate-950">{clinic.name}</h2></div><p className="mt-2 text-sm text-slate-500">{clinic.tenantId?.name || 'Unknown tenant'}</p><p className="mt-1 text-xs text-slate-400">{clinic.owner?.name} • {clinic.owner?.email}</p></div>
                      <button type="button" aria-label={`Delete ${clinic.name}`} onClick={() => handleDeleteClinic(clinic)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><Trash2 size={17} /></button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {tab === 'posts' && (
              <div className="mt-4 space-y-3">
                {posts.map((post) => (
                  <article key={post._id} className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                    <div><div className="flex items-center gap-2"><MessageSquareText size={17} className="text-violet-600" /><h2 className="font-black text-slate-950">{post.title}</h2></div><p className="mt-1 text-xs text-slate-400">{post.tenantId?.name} • {post.author?.name}</p><p className="mt-3 line-clamp-3 text-sm text-slate-700">{post.content}</p></div>
                    <button type="button" aria-label={`Delete ${post.title}`} onClick={() => handleDeletePost(post)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><Trash2 size={17} /></button>
                  </article>
                ))}
              </div>
            )}

            {tab === 'audit' && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <form onSubmit={(event) => { event.preventDefault(); setAppliedAuditFilters({ tenantId: auditTenantId, action: auditAction.trim() }); }} className="flex flex-wrap items-end gap-3 border-b border-slate-100 p-4">
                  <label className="min-w-52 text-xs font-bold text-slate-600">Tenant
                    <select value={auditTenantId} onChange={(event) => setAuditTenantId(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
                      <option value="">All tenants</option>
                      {tenants.map((tenant) => <option key={tenant._id} value={tenant._id}>{tenant.name}</option>)}
                    </select>
                  </label>
                  <label className="min-w-52 flex-1 text-xs font-bold text-slate-600">Action
                    <input value={auditAction} onChange={(event) => setAuditAction(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700" placeholder="Search by action, e.g. user.created" />
                  </label>
                  <button type="submit" className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-bold text-white">Filter</button>
                  <button type="button" onClick={() => { setAuditTenantId(''); setAuditAction(''); setAppliedAuditFilters({ tenantId: '', action: '' }); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Clear</button>
                </form>
                <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Time</th><th className="px-5 py-3">Actor</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Target</th><th className="px-5 py-3">Details</th></tr></thead>
                  <tbody>{auditLogs.map((log) => (
                    <tr key={log._id} className="border-t border-slate-100"><td className="whitespace-nowrap px-5 py-4 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td><td className="px-5 py-4"><p className="font-bold text-slate-900">{log.actorName}</p><p className="text-xs text-slate-400">{log.actorRole}</p></td><td className="px-5 py-4 font-mono text-xs text-violet-700">{log.action}</td><td className="px-5 py-4 text-slate-600">{log.targetType}</td><td className="max-w-xs truncate px-5 py-4 text-xs text-slate-500">{JSON.stringify(log.details || {})}</td></tr>
                  ))}</tbody>
                </table></div>
              </div>
            )}
            {tab === 'memberships' && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Tenant</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Membership</th><th className="px-5 py-3">Account</th></tr></thead>
                  <tbody>{memberships.map((membership) => (
                    <tr key={membership._id} className="border-t border-slate-100">
                      <td className="px-5 py-4"><p className="font-bold text-slate-900">{membership.userId?.name || 'Unnamed account'}</p><p className="text-xs text-slate-400">{membership.userId?.email || 'Email unavailable'}</p></td>
                      <td className="px-5 py-4 text-slate-700">{membership.tenantId?.name || 'Tenant unavailable'}</td>
                      <td className="px-5 py-4 text-slate-700">{membership.role}</td>
                      <td className="px-5 py-4"><select value={membership.status} onChange={(event) => handleMembershipStatusChange(membership, event.target.value)} className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-bold"><option value="active">Active</option><option value="suspended">Suspended</option><option value="revoked">Revoked</option></select></td>
                      <td className="px-5 py-4"><button type="button" disabled={!membership.userId?._id} onClick={() => handleMembershipUserSuspensionToggle(membership)} className={`rounded-full px-3 py-1 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 ${membership.userId?.suspended ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{membership.userId?.suspended ? 'Suspended' : 'Active'}</button></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              </div>
            )}
          </>
        )}
        {editingTenant && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-5" onMouseDown={(event) => event.target === event.currentTarget && setEditingTenant(null)}>
            <form onSubmit={saveTenantChanges} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
              <h2 className="text-xl font-black text-slate-950">Edit tenant</h2>
              <label className="mt-5 block text-sm font-bold text-slate-700">Name<input value={editingTenant.name} onChange={(event) => setEditingTenant((current) => ({ ...current, name: event.target.value }))} required className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" /></label>
              <label className="mt-4 block text-sm font-bold text-slate-700">Subdomain<input value={editingTenant.subdomain || ''} onChange={(event) => setEditingTenant((current) => ({ ...current, subdomain: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" /></label>
              <label className="mt-4 block text-sm font-bold text-slate-700">Custom domain<input value={editingTenant.customDomain || ''} onChange={(event) => setEditingTenant((current) => ({ ...current, customDomain: event.target.value.toLowerCase() }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" /></label>
              <label className="mt-4 block text-sm font-bold text-slate-700">Logo URL<input value={editingTenant.branding?.logoUrl || ''} onChange={(event) => setEditingTenant((current) => ({ ...current, branding: { ...current.branding, logoUrl: event.target.value } }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" /></label>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="text-sm font-bold text-slate-700">Primary<input value={editingTenant.branding?.primaryColor || '#0d9488'} onChange={(event) => setEditingTenant((current) => ({ ...current, branding: { ...current.branding, primaryColor: event.target.value } }))} type="color" className="mt-2 h-11 w-full rounded-lg border p-1" /></label>
                <label className="text-sm font-bold text-slate-700">Secondary<input value={editingTenant.branding?.secondaryColor || '#7c3aed'} onChange={(event) => setEditingTenant((current) => ({ ...current, branding: { ...current.branding, secondaryColor: event.target.value } }))} type="color" className="mt-2 h-11 w-full rounded-lg border p-1" /></label>
              </div>
              <label className="mt-4 block text-sm font-bold text-slate-700">Support email<input value={editingTenant.branding?.supportEmail || ''} onChange={(event) => setEditingTenant((current) => ({ ...current, branding: { ...current.branding, supportEmail: event.target.value } }))} type="email" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" /></label>
              <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setEditingTenant(null)} className="rounded-xl px-4 py-3 text-sm font-bold text-slate-600">Cancel</button><button type="submit" className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white">Save changes</button></div>
            </form>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
