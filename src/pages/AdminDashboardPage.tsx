import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck } from 'lucide-react';
import { apiFetch, ApiError, formatDateTime, formatShortDate } from '../lib/api';
import {
  CLAIM_STATUSES,
  CLAIM_STATUS_LABELS,
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
} from '../lib/constants';
import type {
  ActivityLogRecord,
  ClaimRecord,
  ItemRecord,
  PaginationMeta,
  UserProfile,
} from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getStatusTextClass } from '../components/ItemCard';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface OverviewResponse {
  stats: {
    totalUsers: number;
    totalLost: number;
    totalFound: number;
    pendingClaims: number;
    returnedItems: number;
    suspendedUsers: number;
  };
  recentActivity: ActivityLogRecord[];
}

type AdminSection = 'claims' | 'reports' | 'users' | 'activity';

export function AdminDashboardPage() {
  const { user: currentAdmin, refreshSession } = useAuth();
  const { notify } = useToast();

  const [section, setSection] = useState<AdminSection>('claims');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Claims state
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [claimsPage, setClaimsPage] = useState(1);
  const [claimsMeta, setClaimsMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [claimSearch, setClaimSearch] = useState('');
  const [claimStatus, setClaimStatus] = useState('ALL');

  // Reports state
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsMeta, setItemsMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [itemSearch, setItemSearch] = useState('');
  const [itemTypeFilter, setItemTypeFilter] = useState('ALL');
  const [itemStatusFilter, setItemStatusFilter] = useState('ALL');
  const [itemSort, setItemSort] = useState('newest');

  // Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersMeta, setUsersMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSort, setUserSort] = useState('newest');

  // Activity state
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsMeta, setLogsMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  // Confirmation dialog state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    action: () => Promise<void>;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await apiFetch<OverviewResponse>('/api/admin/overview');
    setOverview(res);
  }, []);

  const loadClaims = useCallback(async () => {
    const p = new URLSearchParams({
      page: String(claimsPage),
      limit: '10',
      status: claimStatus,
    });
    if (claimSearch.trim()) p.set('q', claimSearch.trim());
    const res = await apiFetch<{ claims: ClaimRecord[]; pagination: PaginationMeta }>(
      `/api/admin/claims?${p.toString()}`
    );
    setClaims(res.claims);
    setClaimsMeta(res.pagination);
  }, [claimsPage, claimStatus, claimSearch]);

  const loadItems = useCallback(async () => {
    const p = new URLSearchParams({
      page: String(itemsPage),
      limit: '10',
      type: itemTypeFilter,
      status: itemStatusFilter,
      sort: itemSort,
    });
    if (itemSearch.trim()) p.set('q', itemSearch.trim());
    const res = await apiFetch<{ items: ItemRecord[]; pagination: PaginationMeta }>(
      `/api/admin/items?${p.toString()}`
    );
    setItems(res.items);
    setItemsMeta(res.pagination);
  }, [itemsPage, itemTypeFilter, itemStatusFilter, itemSort, itemSearch]);

  const loadUsers = useCallback(async () => {
    const p = new URLSearchParams({
      page: String(usersPage),
      limit: '10',
      role: userRoleFilter,
      sort: userSort,
    });
    if (userSearch.trim()) p.set('q', userSearch.trim());
    const res = await apiFetch<{ users: UserProfile[]; pagination: PaginationMeta }>(
      `/api/admin/users?${p.toString()}`
    );
    setUsers(res.users);
    setUsersMeta(res.pagination);
  }, [usersPage, userRoleFilter, userSort, userSearch]);

  const loadActivity = useCallback(async () => {
    const res = await apiFetch<{
      logs: ActivityLogRecord[];
      pagination: PaginationMeta;
    }>(`/api/admin/activity?page=${logsPage}&limit=20`);
    setLogs(res.logs);
    setLogsMeta(res.pagination);
  }, [logsPage]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (section === 'claims') void loadClaims();
    if (section === 'reports') void loadItems();
    if (section === 'users') void loadUsers();
    if (section === 'activity') void loadActivity();
  }, [section, loadClaims, loadItems, loadUsers, loadActivity]);

  const handleClaimAction = async (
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
          ? 'Claim approved and notification sent to claimant.'
          : action === 'REJECT'
            ? 'Claim rejected and claimant notified.'
            : 'Item marked as returned and claim completed.',
        'success'
      );
      await Promise.all([loadClaims(), loadOverview(), refreshSession()]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Claim update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleItemStatus = async (itemId: string, status: string) => {
    setBusyId(itemId);
    try {
      await apiFetch(`/api/admin/items/${itemId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Report status updated to ${status}.`, 'success');
      await Promise.all([loadItems(), loadOverview()]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Status update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSuspend = async (u: UserProfile) => {
    setBusyId(u.id);
    try {
      await apiFetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isSuspended: !u.isSuspended }),
      });
      notify(
        u.isSuspended ? `Reinstated ${u.name}.` : `Suspended ${u.name}.`,
        'info'
      );
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to update user.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Administrator Operations Console</span>
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            Campus Lost &amp; Found Administration
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review ownership claims, moderate lost and found listings, manage campus users, and inspect system activity.
          </p>
        </div>
      </div>

      {/* 5 Overview Metric Cards */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total Users', value: overview?.stats.totalUsers },
          { label: 'Lost Reports', value: overview?.stats.totalLost },
          { label: 'Found Reports', value: overview?.stats.totalFound },
          { label: 'Pending Claims', value: overview?.stats.pendingClaims },
          { label: 'Returned Items', value: overview?.stats.returnedItems },
        ].map((card) => (
          <div key={card.label} className="p-5">
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {overview ? card.value : '—'}
            </p>
          </div>
        ))}
      </div>

      {/* Admin Section Switcher */}
      <div
        role="tablist"
        aria-label="Administration views"
        className="mt-8 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
      >
        {(
          [
            { key: 'claims', label: `Claims Review (${overview?.stats.pendingClaims ?? 0} Pending)` },
            { key: 'reports', label: 'All Reports' },
            { key: 'users', label: 'Campus Users' },
            { key: 'activity', label: 'System Activity' },
          ] as { key: AdminSection; label: string }[]
        ).map((tabItem) => (
          <button
            key={tabItem.key}
            role="tab"
            type="button"
            aria-selected={section === tabItem.key}
            onClick={() => setSection(tabItem.key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              section === tabItem.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {/* CLAIMS REVIEW TABLE */}
      {section === 'claims' && (
        <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="admin-claim-search" className="sr-only">
                Search claims
              </label>
              <input
                id="admin-claim-search"
                type="search"
                value={claimSearch}
                onChange={(e) => {
                  setClaimSearch(e.target.value);
                  setClaimsPage(1);
                }}
                placeholder="Search item, item ID, claimant name, or college ID..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="admin-claim-status" className="text-xs font-medium text-slate-600">
                Status
              </label>
              <select
                id="admin-claim-status"
                value={claimStatus}
                onChange={(e) => {
                  setClaimStatus(e.target.value);
                  setClaimsPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">All Statuses</option>
                {CLAIM_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {CLAIM_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Item &amp; Claimant</th>
                  <th className="px-4 py-3">Ownership Verification Details</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                      No claims match your filter.
                    </td>
                  </tr>
                ) : (
                  claims.map((c) => (
                    <tr key={c.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/items/${c.itemId}`}
                          className="font-semibold text-slate-900 hover:text-blue-800"
                        >
                          {c.item?.title}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {c.item?.itemCode} · {c.item?.location}
                        </p>
                        <p className="mt-1 text-xs text-slate-700">
                          Claimant: <strong>{c.claimant?.name}</strong> ({c.claimant?.collegeId})
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-md">
                        <p className="text-xs text-slate-700 line-clamp-2">
                          <strong className="text-slate-900">Reason:</strong> {c.reason}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                          <strong className="text-slate-900">Identifiers:</strong>{' '}
                          {c.identifyingInfo}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                          {formatDateTime(c.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            c.status === 'APPROVED' || c.status === 'COMPLETED'
                              ? 'text-emerald-700'
                              : c.status === 'REJECTED'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {CLAIM_STATUS_LABELS[c.status] ?? c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {c.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleClaimAction(c.id, 'APPROVE')}
                              className="rounded-md bg-blue-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {(c.status === 'PENDING' || c.status === 'APPROVED') && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => handleClaimAction(c.id, 'MARK_RETURNED')}
                                className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                Mark Returned
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => handleClaimAction(c.id, 'REJECT')}
                                className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar meta={claimsMeta} onPage={setClaimsPage} />
        </section>
      )}

      {/* ALL REPORTS TABLE */}
      {section === 'reports' && (
        <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="admin-item-search" className="sr-only">
                Search reports
              </label>
              <input
                id="admin-item-search"
                type="search"
                value={itemSearch}
                onChange={(e) => {
                  setItemSearch(e.target.value);
                  setItemsPage(1);
                }}
                placeholder="Search title, ID, location, brand..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              aria-label="Filter report type"
              value={itemTypeFilter}
              onChange={(e) => {
                setItemTypeFilter(e.target.value);
                setItemsPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All Types</option>
              <option value="LOST">Lost Only</option>
              <option value="FOUND">Found Only</option>
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter report status"
                value={itemStatusFilter}
                onChange={(e) => {
                  setItemStatusFilter(e.target.value);
                  setItemsPage(1);
                }}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="ALL">All Statuses</option>
                {ITEM_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {ITEM_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sort reports"
                value={itemSort}
                onChange={(e) => setItemSort(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="updated">Updated</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Report</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/items/${it.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-800"
                      >
                        {it.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className={it.type === 'LOST' ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
                          {it.type}
                        </span>{' '}
                        · <span className="font-mono">{it.itemCode}</span> · {it.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">{it.reportedBy?.name}</p>
                      <p className="font-mono text-slate-500">{it.reportedBy?.collegeId}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatShortDate(it.date)}
                    </td>
                    <td className={`px-4 py-3.5 text-xs font-semibold ${getStatusTextClass(it.status)}`}>
                      {ITEM_STATUS_LABELS[it.status] ?? it.status}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {it.status !== 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={busyId === it.id}
                            onClick={() => handleItemStatus(it.id, 'ACTIVE')}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {it.status !== 'RETURNED' && (
                          <button
                            type="button"
                            disabled={busyId === it.id}
                            onClick={() => handleItemStatus(it.id, 'RETURNED')}
                            className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            Returned
                          </button>
                        )}
                        {it.status !== 'REJECTED' && (
                          <button
                            type="button"
                            disabled={busyId === it.id}
                            onClick={() => handleItemStatus(it.id, 'REJECTED')}
                            className="rounded-md border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === it.id}
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete report permanently?',
                              description: `Remove "${it.title}" (${it.itemCode}) from the database?`,
                              confirmLabel: 'Delete Report',
                              action: async () => {
                                await apiFetch(`/api/admin/items/${it.id}`, {
                                  method: 'DELETE',
                                });
                                notify(`Deleted report ${it.itemCode}.`, 'info');
                                await Promise.all([loadItems(), loadOverview()]);
                              },
                            })
                          }
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationBar meta={itemsMeta} onPage={setItemsPage} />
        </section>
      )}

      {/* CAMPUS USERS TABLE */}
      {section === 'users' && (
        <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="admin-user-search" className="sr-only">
                Search users
              </label>
              <input
                id="admin-user-search"
                type="search"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUsersPage(1);
                }}
                placeholder="Search name, email, college ID, department..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter user role"
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUsersPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">All Roles</option>
                <option value="STUDENT">Student</option>
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admin</option>
              </select>
              <select
                aria-label="Sort users"
                value={userSort}
                onChange={(e) => setUserSort(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">College ID &amp; Role</th>
                  <th className="px-4 py-3">Activity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => {
                  const isSelf = u.id === currentAdmin?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">
                          {u.email} · {u.department}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-mono text-slate-900">{u.collegeId}</p>
                        <p className="text-slate-500">{u.role}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                        {u._count?.items ?? 0} reports · {u._count?.claims ?? 0} claims
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold">
                        <span className={u.isSuspended ? 'text-red-700' : 'text-emerald-700'}>
                          {u.isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {!isSelf && u.role !== 'ADMIN' ? (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleToggleSuspend(u)}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              {u.isSuspended ? 'Reinstate' : 'Suspend'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                setConfirmState({
                                  title: `Delete ${u.name}?`,
                                  description: `Deleting ${u.name} (${u.collegeId}) will also remove their reports and claims.`,
                                  confirmLabel: 'Delete User',
                                  action: async () => {
                                    await apiFetch(`/api/admin/users/${u.id}`, {
                                      method: 'DELETE',
                                    });
                                    notify(`Deleted user ${u.name}.`, 'info');
                                    await Promise.all([loadUsers(), loadOverview()]);
                                  },
                                })
                              }
                              className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar meta={usersMeta} onPage={setUsersPage} />
        </section>
      )}

      {/* SYSTEM ACTIVITY LOG */}
      {section === 'activity' && (
        <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="divide-y divide-slate-200">
            {logs.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No recorded activity yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm text-slate-900">{log.details}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {log.action} · {log.actor ? `${log.actor.name} (${log.actor.role})` : 'System'}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
          <PaginationBar meta={logsMeta} onPage={setLogsPage} />
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        onConfirm={async () => {
          if (!confirmState) return;
          try {
            await confirmState.action();
          } catch (err) {
            notify(
              err instanceof ApiError ? err.message : 'Action failed.',
              'error'
            );
          } finally {
            setConfirmState(null);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </main>
  );
}

function PaginationBar({
  meta,
  onPage,
}: {
  meta: PaginationMeta;
  onPage: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
      <p className="tabular-nums">
        Page {meta.page} of {meta.totalPages} · {meta.total} total records
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
