import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LoaderCircle,
  Mail,
  RotateCcw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteContactMessage,
  getContactMessage,
  getContactMessages,
  replyToContactMessage,
  updateContactMessageStatus,
} from '../services/contactMessageApi';
import Badge from '../../../components/ui/Badge';
import { useConfirmation } from '../../../app/providers/useConfirmation';

const CATEGORIES = [
  ['general', 'General'],
  ['technical_support', 'Technical support'],
  ['account', 'Account'],
  ['partnership', 'Partnership'],
  ['complaint', 'Complaint'],
  ['other', 'Other'],
];

const STATUSES = [
  ['new', 'New'],
  ['read', 'Read'],
  ['replied', 'Replied'],
  ['closed', 'Closed'],
];

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '-';

const categoryLabel = (category) => CATEGORIES.find(([value]) => value === category)?.[1] || category;

const statusClass = {
  new: 'sky',
  read: 'slate',
  replied: 'emerald',
  closed: 'rose',
};

const emptyStats = { total: 0, new: 0, replied: 0, closed: 0 };

export default function ContactInbox({ scope, tenants = [] }) {
  const confirm = useConfirmation();
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState(emptyStats);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getContactMessages(scope, {
        page,
        limit: 15,
        ...appliedFilters,
      });
      const pageCount = Math.max(data.pages || 1, 1);
      setPages(pageCount);
      setTotal(data.total || 0);
      setStats(data.stats || emptyStats);
      if (page > pageCount) {
        setPage(pageCount);
        return;
      }
      setMessages(data.messages || []);
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Could not load messages');
    } finally {
      setLoading(false);
    }
  }, [scope, page, appliedFilters]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const submitFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(category ? { category } : {}),
      ...(status ? { status } : {}),
      ...(scope === 'platform' && tenantId ? { tenantId } : {}),
    });
  };

  const openMessage = async (messageId) => {
    setDetailLoading(true);
    setError('');
    setNotice('');
    try {
      const { data } = await getContactMessage(scope, messageId);
      setSelectedMessage(data);
      setReplyText('');
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Could not open message');
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (nextStatus) => {
    if (!selectedMessage) return;
    setActionLoading(true);
    setError('');
    setNotice('');
    try {
      const { data } = await updateContactMessageStatus(scope, selectedMessage._id, nextStatus);
      setSelectedMessage(data);
      setNotice(nextStatus === 'read' ? 'Message marked as read.' : nextStatus === 'closed' ? 'Message closed.' : 'Message reopened.');
      await loadMessages();
    } catch (actionError) {
      setError(actionError.response?.data?.message || 'Could not update message');
    } finally {
      setActionLoading(false);
    }
  };

  const submitReply = async (event) => {
    event.preventDefault();
    if (!selectedMessage || !replyText.trim()) return;
    setActionLoading(true);
    setError('');
    setNotice('');
    try {
      const { data } = await replyToContactMessage(scope, selectedMessage._id, replyText.trim());
      setSelectedMessage(data.contactMessage);
      setReplyText('');
      setNotice(data.emailSent
        ? 'Reply saved and emailed to the sender.'
        : data.warning || 'Reply saved, but email delivery failed.');
      await loadMessages();
    } catch (actionError) {
      setError(actionError.response?.data?.message || 'Could not send reply');
    } finally {
      setActionLoading(false);
    }
  };

  const removeMessage = async () => {
    if (!selectedMessage) return;
    await confirm({
      title: 'Delete this contact message?',
      description: 'Delete this message and its reply history? This cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete message',
      onConfirm: async () => {
        setActionLoading(true);
        setError('');
        try {
          await deleteContactMessage(scope, selectedMessage._id);
          setSelectedMessage(null);
          setNotice('Message deleted.');
          await loadMessages();
        } catch (actionError) {
          setError(actionError.response?.data?.message || 'Could not delete message');
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const tenantLabel = (message) => message.tenantId?.name || 'Platform';

  return (
    <section className="space-y-5">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{notice}</div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total messages', value: stats.total, icon: Inbox },
          { label: 'New messages', value: stats.new, icon: Mail },
          { label: 'Replied', value: stats.replied, icon: Send },
          { label: 'Closed', value: stats.closed, icon: Archive },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-slate-500">{item.label}</p><p className="mt-2 text-3xl font-black text-slate-950">{item.value}</p></div>
              <item.icon className="text-teal-600" size={22} />
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={submitFilters} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_160px_220px_auto]">
        <label className="relative block">
          <span className="sr-only">Search sender name or email</span>
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or email" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-500" />
        </label>
        <label className="sr-only" htmlFor="contact-category">Category</label>
        <select id="contact-category" value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
          <option value="">All categories</option>
          {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label className="sr-only" htmlFor="contact-status">Status</label>
        <select id="contact-status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
          <option value="">All statuses</option>
          {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {scope === 'platform' ? (
          <>
            <label className="sr-only" htmlFor="contact-tenant">Tenant</label>
            <select id="contact-tenant" value={tenantId} onChange={(event) => setTenantId(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
              <option value="">All tenants and platform</option>
              <option value="platform">Platform only</option>
              {tenants.map((tenant) => <option key={tenant._id} value={tenant._id}>{tenant.name}</option>)}
            </select>
          </>
        ) : <span aria-hidden="true" />}
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"><Search size={16} />Apply</button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div><h2 className="font-black text-slate-950">Contact messages</h2><p className="mt-1 text-xs text-slate-500">{total} message{total === 1 ? '' : 's'}</p></div>
          <button type="button" onClick={loadMessages} disabled={loading} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Refresh</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Sender</th>
                {scope === 'platform' && <th className="px-5 py-3">Tenant</th>}
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Submitted</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={scope === 'platform' ? 6 : 5} className="px-5 py-12 text-center text-slate-500"><LoaderCircle className="mx-auto animate-spin" size={20} /></td></tr>
              ) : messages.length ? messages.map((message) => (
                <tr key={message._id} className="border-t border-slate-100 hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <button type="button" onClick={() => openMessage(message._id)} className="text-left">
                      <span className="block font-bold text-slate-900 hover:text-teal-700">{message.name}</span>
                      <span className="mt-1 block text-xs text-slate-500">{message.email}</span>
                    </button>
                  </td>
                  {scope === 'platform' && <td className="px-5 py-4 text-slate-600">{tenantLabel(message)}</td>}
                  <td className="px-5 py-4">
                    <button type="button" onClick={() => openMessage(message._id)} className="max-w-64 text-left">
                      <span className="block truncate font-semibold text-slate-800">{message.subject}</span>
                      <span className="mt-1 block truncate text-xs text-slate-500">{message.message}</span>
                    </button>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{categoryLabel(message.category)}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(message.createdAt)}</td>
                  <td className="px-5 py-4"><Badge variant={statusClass[message.status] || 'slate'} className="capitalize">{message.status}</Badge></td>
                </tr>
              )) : (
                <tr><td colSpan={scope === 'platform' ? 6 : 5} className="px-5 py-14 text-center">
                  <Inbox size={28} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-bold text-slate-700">No messages found</p>
                  <p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-500">Page {page} of {pages}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} aria-label="Previous page" className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={17} /></button>
            <button type="button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages || loading} aria-label="Next page" className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={17} /></button>
          </div>
        </div>
      </div>

      {detailLoading && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/30"><LoaderCircle className="animate-spin text-white" size={32} /></div>}
      {selectedMessage && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-5" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="contact-message-title" className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusClass[selectedMessage.status] || 'slate'} className="capitalize">{selectedMessage.status}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{categoryLabel(selectedMessage.category)}</span>
                  {scope === 'platform' && <span className="text-xs font-semibold text-slate-500">· {tenantLabel(selectedMessage)}</span>}
                </div>
                <h2 id="contact-message-title" className="mt-2 truncate text-xl font-black text-slate-950">{selectedMessage.subject}</h2>
              </div>
              <button type="button" onClick={() => setSelectedMessage(null)} aria-label="Close message" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </header>
            <div className="overflow-y-auto px-5 py-5 sm:px-7">
              {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}
              {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{notice}</div>}
              <div className="flex flex-wrap justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div><p className="font-bold text-slate-900">{selectedMessage.name}</p><a className="mt-1 block text-sm text-teal-700 hover:underline" href={`mailto:${selectedMessage.email}`}>{selectedMessage.email}</a>{selectedMessage.phone && <p className="mt-1 text-xs text-slate-500">{selectedMessage.phone}</p>}</div>
                <p className="text-xs text-slate-500">{formatDate(selectedMessage.createdAt)}</p>
              </div>
              <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{selectedMessage.message}</p>

              {selectedMessage.replies?.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="font-black text-slate-900">Reply history</h3>
                  <div className="mt-3 space-y-3">
                    {selectedMessage.replies.map((reply) => (
                      <article key={reply._id} className="rounded-xl border border-teal-100 bg-teal-50/50 p-4">
                        <div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-bold text-slate-800">{reply.senderName}</p><time className="text-xs text-slate-500">{formatDate(reply.sentAt)}</time></div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{reply.message}</p>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={submitReply} className="mt-6 border-t border-slate-100 pt-5">
                <label htmlFor="contact-reply" className="block text-sm font-bold text-slate-800">Reply to sender</label>
                <textarea id="contact-reply" value={replyText} onChange={(event) => setReplyText(event.target.value)} rows={4} maxLength={5000} className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" placeholder="Write a helpful response..." />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {selectedMessage.status === 'new' && <button type="button" disabled={actionLoading} onClick={() => changeStatus('read')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><Check size={15} />Mark as read</button>}
                    {selectedMessage.status === 'closed' ? (
                      <button type="button" disabled={actionLoading} onClick={() => changeStatus('read')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><RotateCcw size={15} />Reopen</button>
                    ) : (
                      <button type="button" disabled={actionLoading} onClick={() => changeStatus('closed')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><Archive size={15} />Close</button>
                    )}
                    {scope !== 'provider' && <button type="button" disabled={actionLoading} onClick={removeMessage} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50"><Trash2 size={15} />Delete</button>}
                  </div>
                  <button type="submit" disabled={actionLoading || !replyText.trim()} className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50">
                    {actionLoading ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}Send reply
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
