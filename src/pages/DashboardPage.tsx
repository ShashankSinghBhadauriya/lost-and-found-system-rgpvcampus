import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Edit3, Plus, Trash2, XCircle } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime, formatShortDate } from '../lib/api';
import { CLAIM_STATUS_LABELS, ITEM_STATUS_LABELS } from '../lib/constants';
import type {
  ClaimRecord,
  ItemRecord,
  MessageRecord,
  NotificationRecord,
} from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getStatusTextClass } from '../components/ItemCard';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface DashboardData {
  stats: {
    totalReports: number;
    activeReports: number;
    claimsCount: number;
    pendingClaimsCount: number;
    returnedCount: number;
  };
  lostReports: ItemRecord[];
  foundReports: ItemRecord[];
  returnedItems: ItemRecord[];
  myClaims: ClaimRecord[];
  incomingClaims: ClaimRecord[];
  notifications: NotificationRecord[];
  messages: MessageRecord[];
}

type TabKey =
  | 'lost'
  | 'found'
  | 'claims'
  | 'incoming'
  | 'returned'
  | 'messages'
  | 'notifications';

export function DashboardPage() {
  const { user, refreshSession, setUnreadNotifications } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'lost';

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardData>('/api/items/my-dashboard');
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load your dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const selectTab = (next: TabKey) => {
    setTab(next);
    setSearchParams(next === 'lost' ? {} : { tab: next });
  };

  const handleCloseItem = async (item: ItemRecord) => {
    setBusyId(item.id);
    try {
      await apiFetch(`/api/items/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CLOSED' }),
      });
      notify(`Marked "${item.title}" as Closed.`, 'info');
      await loadDashboard();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to close report.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await apiFetch(`/api/items/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Deleted report "${deleteTarget.title}".`, 'info');
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to delete report.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewClaim = async (
    claimId: string,
    action: 'APPROVE' | 'REJECT' | 'MARK_RETURNED'
  ) => {
    setBusyId(claimId);
    try {
      await apiFetch(`/api/claims/${claimId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      notify(
        action === 'APPROVE'
          ? 'Claim approved and claimant notified.'
          : action === 'REJECT'
            ? 'Claim rejected.'
            : 'Item marked as returned.',
        'success'
      );
      await Promise.all([loadDashboard(), refreshSession()]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Unable to review claim.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkNotifRead = async (notifId: string) => {
    try {
      const res = await apiFetch<{ unreadCount: number }>(
        `/api/notifications/${notifId}/read`,
        { method: 'PATCH' }
      );
      setUnreadNotifications(res.unreadCount);
      await loadDashboard();
    } catch {
      // ignore
    }
  };

  const renderItemTable = (list: ItemRecord[], emptyText: string) => {
    if (list.length === 0) {
      return (
        <div className="p-10 text-center">
          <p className="text-sm text-slate-600">{emptyText}</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {list.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5">
                  <Link
                    to={`/items/${item.id}`}
                    className="font-semibold text-slate-900 hover:text-blue-800"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {item.itemCode} · {item.category}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-slate-700">{item.location}</td>
                <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                  {formatShortDate(item.date)}
                </td>
                <td className={`px-4 py-3.5 font-medium ${getStatusTextClass(item.status)}`}>
                  {ITEM_STATUS_LABELS[item.status] ?? item.status}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <Link
                      to={`/items/${item.id}/edit`}
                      aria-label={`Edit ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                    {item.status === 'ACTIVE' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCloseItem(item)}
                        aria-label={`Close ${item.title}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Close</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-blue-800">
            {user?.role} · {user?.collegeId}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            {user?.name}’s Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your lost and found reports, track claims, review incoming verification requests, and view notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/report/lost"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Report Lost</span>
          </Link>
          <Link
            to="/report/found"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Report Found</span>
          </Link>
        </div>
      </div>

      {/* 4-Metric Dashboard Stats */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total Reports', value: data?.stats.totalReports },
          { label: 'Active Reports', value: data?.stats.activeReports },
          {
            label: 'My Claims',
            value: data?.stats.claimsCount,
            sub: `${data?.stats.pendingClaimsCount ?? 0} pending`,
          },
          { label: 'Returned Items', value: data?.stats.returnedCount },
        ].map((stat) => (
          <div key={stat.label} className="p-5">
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {loading ? '—' : (stat.value ?? 0)}
            </p>
            {stat.sub && <p className="mt-0.5 text-xs text-slate-500">{stat.sub}</p>}
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="mt-8 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
      >
        {(
          [
            { key: 'lost', label: `My Lost (${data?.lostReports.length ?? 0})` },
            { key: 'found', label: `My Found (${data?.foundReports.length ?? 0})` },
            { key: 'claims', label: `My Claims (${data?.myClaims.length ?? 0})` },
            {
              key: 'incoming',
              label: `Incoming Claims (${data?.incomingClaims.length ?? 0})`,
            },
            {
              key: 'returned',
              label: `Returned (${data?.returnedItems.length ?? 0})`,
            },
            {
              key: 'messages',
              label: `Messages (${data?.messages.length ?? 0})`,
            },
            {
              key: 'notifications',
              label: `Notifications (${data?.notifications.filter((n) => !n.read).length ?? 0})`,
            },
          ] as { key: TabKey; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => selectTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content Panel */}
      <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {error ? (
          <div role="alert" className="p-8 text-center text-sm text-red-700">
            {error}
          </div>
        ) : loading || !data ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading your campus records…
          </div>
        ) : tab === 'lost' ? (
          renderItemTable(
            data.lostReports,
            'You have not reported any lost items yet.'
          )
        ) : tab === 'found' ? (
          renderItemTable(
            data.foundReports,
            'You have not reported any found items yet.'
          )
        ) : tab === 'returned' ? (
          renderItemTable(
            data.returnedItems,
            'None of your reported items have been marked as returned yet.'
          )
        ) : tab === 'claims' ? (
          data.myClaims.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-600">
                You have not submitted any ownership claims yet.
              </p>
              <Link
                to="/found"
                className="mt-3 inline-block text-sm font-semibold text-blue-800 hover:underline"
              >
                Browse Found Items →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {data.myClaims.map((claim) => (
                <div key={claim.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/items/${claim.itemId}`}
                      className="font-display text-base font-semibold text-slate-900 hover:text-blue-800"
                    >
                      {claim.item?.title ?? 'Found Item'}
                    </Link>
                    <span
                      className={`text-xs font-semibold ${
                        claim.status === 'APPROVED' || claim.status === 'COMPLETED'
                          ? 'text-emerald-700'
                          : claim.status === 'REJECTED'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {claim.item?.itemCode} · {claim.item?.location} · Submitted{' '}
                    {formatDateTime(claim.createdAt)}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">{claim.reason}</p>
                  {claim.reviewNote && (
                    <p className="mt-2 text-xs text-slate-600">
                      <strong className="text-slate-900">Reviewer note:</strong>{' '}
                      {claim.reviewNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )
        ) : tab === 'incoming' ? (
          data.incomingClaims.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-600">
              No incoming claims on your found item reports yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {data.incomingClaims.map((claim) => (
                <div key={claim.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/items/${claim.itemId}`}
                        className="font-display text-base font-semibold text-slate-900 hover:text-blue-800"
                      >
                        {claim.item?.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        Claimant: <strong className="text-slate-800">{claim.claimant?.name}</strong> (
                        {claim.claimant?.collegeId} · {claim.claimant?.department})
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-blue-800">
                      {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    <strong>Reason:</strong> {claim.reason}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    <strong>Identifying details:</strong> {claim.identifyingInfo}
                  </p>
                  {(claim.status === 'PENDING' || claim.status === 'APPROVED') && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {claim.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={busyId === claim.id}
                          onClick={() => handleReviewClaim(claim.id, 'APPROVE')}
                          className="rounded-lg bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === claim.id}
                        onClick={() => handleReviewClaim(claim.id, 'MARK_RETURNED')}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        Mark as Returned
                      </button>
                      <button
                        type="button"
                        disabled={busyId === claim.id}
                        onClick={() => handleReviewClaim(claim.id, 'REJECT')}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : tab === 'messages' ? (
          data.messages.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-600">
              No campus messages yet. Messages sent through item listings appear here.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {data.messages.map((msg) => (
                <div key={msg.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <p>
                      <strong className="text-slate-900">{msg.sender.name}</strong> →{' '}
                      <strong className="text-slate-900">{msg.recipient.name}</strong> ·{' '}
                      <Link
                        to={`/items/${msg.item.id}`}
                        className="font-medium text-blue-800 hover:underline"
                      >
                        {msg.item.title} ({msg.item.itemCode})
                      </Link>
                    </p>
                    <span className="tabular-nums">{formatDateTime(msg.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{msg.body}</p>
                </div>
              ))}
            </div>
          )
        ) : data.notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No notifications yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {data.notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                  n.read ? 'bg-white' : 'bg-blue-50/40'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    {formatDateTime(n.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {n.link && (
                    <Link
                      to={n.link}
                      className="text-xs font-semibold text-blue-800 hover:underline"
                    >
                      Open
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkNotifRead(n.id)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete item report?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" (${deleteTarget.itemCode})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Report"
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
