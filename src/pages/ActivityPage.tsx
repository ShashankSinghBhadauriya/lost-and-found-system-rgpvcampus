import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  GitCompareArrows,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { ItemMedia } from '../components/ItemMedia';
import { EditItemModal } from '../components/EditItemModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { ClaimRecord, ItemReport } from '../lib/types';

type ActivityTab =
  | 'my-lost'
  | 'my-found'
  | 'potential-matches'
  | 'sent-claims'
  | 'received-claims'
  | 'recovered';

const TAB_LIST: Array<{ id: ActivityTab; label: string }> = [
  { id: 'my-lost', label: 'My Lost Reports' },
  { id: 'my-found', label: 'My Found Reports' },
  { id: 'potential-matches', label: 'Potential Matches' },
  { id: 'sent-claims', label: 'Sent Claims' },
  { id: 'received-claims', label: 'Received Claims' },
  { id: 'recovered', label: 'Recovered Items' },
];

export function ActivityPage() {
  const {
    activeUser,
    items,
    matches,
    claims,
    getItemById,
    getUserById,
    recalculateAndRefresh,
    refreshData,
    addNotification,
  } = useApp();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as ActivityTab) || 'my-lost';
  const [activeTab, setActiveTab] = useState<ActivityTab>(
    TAB_LIST.some((t) => t.id === initialTab) ? initialTab : 'my-lost'
  );
  const [editingItem, setEditingItem] = useState<ItemReport | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemReport | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ClaimRecord | null>(null);

  const selectTab = (tab: ActivityTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const myLost = useMemo(
    () => items.filter((i) => i.reporterId === activeUser.id && i.type === 'LOST'),
    [items, activeUser.id]
  );

  const myFound = useMemo(
    () => items.filter((i) => i.reporterId === activeUser.id && i.type === 'FOUND'),
    [items, activeUser.id]
  );

  const myMatches = useMemo(() => {
    const myIds = new Set(items.filter((i) => i.reporterId === activeUser.id).map((i) => i.id));
    return matches
      .filter((m) => !m.dismissed && (myIds.has(m.lostItemId) || myIds.has(m.foundItemId)))
      .map((match) => ({
        match,
        lost: getItemById(match.lostItemId),
        found: getItemById(match.foundItemId),
      }))
      .filter((e): e is { match: typeof e.match; lost: ItemReport; found: ItemReport } =>
        Boolean(e.lost && e.found)
      );
  }, [items, matches, activeUser.id, getItemById]);

  const sentClaims = useMemo(
    () => claims.filter((c) => c.claimantId === activeUser.id),
    [claims, activeUser.id]
  );

  const receivedClaims = useMemo(
    () => claims.filter((c) => c.finderId === activeUser.id),
    [claims, activeUser.id]
  );

  const recoveredItems = useMemo(
    () => items.filter((i) => i.status === 'RECOVERED'),
    [items]
  );

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    await db.items.delete(deleteTarget.id);
    await db.claims.where('itemId').equals(deleteTarget.id).delete();
    await recalculateAndRefresh();
    notify(`Removed report ${deleteTarget.code}.`, 'info');
    setDeleteTarget(null);
  };

  const handleApproveClaim = async (claim: ClaimRecord) => {
    const now = new Date().toISOString();
    await db.claims.update(claim.id, { status: 'APPROVED', updatedAt: now });
    await db.items.update(claim.itemId, { status: 'CLAIMED', updatedAt: now });
    const item = getItemById(claim.itemId);
    await addNotification({
      userId: claim.claimantId,
      title: `Claim approved for ${item?.title || 'campus item'}`,
      message: `${activeUser.name} approved your ownership claim. Coordinate handoff at ${item?.custody || item?.location || 'campus'}.`,
      link: '/activity?tab=sent-claims',
    });
    await refreshData();
    notify('Claim approved! Coordinate handoff and mark as recovered once returned.', 'success');
  };

  const handleRejectClaim = async () => {
    if (!rejectTarget) return;
    await db.claims.update(rejectTarget.id, {
      status: 'REJECTED',
      updatedAt: new Date().toISOString(),
    });
    const item = getItemById(rejectTarget.itemId);
    await addNotification({
      userId: rejectTarget.claimantId,
      title: `Claim declined for ${item?.title || 'campus item'}`,
      message: `${activeUser.name} could not confirm ownership from the submitted clue.`,
      link: '/activity?tab=sent-claims',
    });
    await refreshData();
    notify('Claim rejected.', 'info');
    setRejectTarget(null);
  };

  const handleMarkRecovered = async (item: ItemReport, relatedClaim?: ClaimRecord) => {
    const now = new Date().toISOString();
    await db.items.update(item.id, { status: 'RECOVERED', updatedAt: now });
    if (relatedClaim) {
      await db.claims.update(relatedClaim.id, { status: 'RECOVERED', updatedAt: now });
      if (relatedClaim.lostItemId) {
        await db.items.update(relatedClaim.lostItemId, { status: 'RECOVERED', updatedAt: now });
      }
      await addNotification({
        userId: relatedClaim.claimantId,
        title: `Marked recovered: ${item.title}`,
        message: 'This campus case is now closed as recovered. Thank you for using CampusFind AI.',
        link: '/activity?tab=recovered',
      });
    }
    await recalculateAndRefresh();
    notify(`Marked ${item.code} as recovered!`, 'success');
  };

  const renderReportRow = (item: ItemReport) => (
    <div
      key={item.id}
      className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
    >
      <div className="aspect-[4/3] w-full sm:w-40 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
        <ItemMedia src={item.imageUrl} blob={item.imageBlob} alt={item.title} category={item.category} />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
            {item.code} · {item.location} · {item.date}
          </span>
          <span
            className={`font-semibold ${
              item.status === 'RECOVERED'
                ? 'text-[#10B981]'
                : item.status === 'CLAIMED'
                  ? 'text-[#4F46E5] dark:text-indigo-400'
                  : 'text-[#F97316]'
            }`}
          >
            {item.status}
          </span>
        </div>
        <h3 className="mt-1 text-base font-bold text-[#0F172A] dark:text-white">{item.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{item.description}</p>

        <div className="mt-auto pt-3 flex flex-wrap items-center gap-2">
          {item.status !== 'RECOVERED' && (
            <>
              <Link
                to={`/matches?itemId=${encodeURIComponent(item.id)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDE9FE]/70 dark:bg-indigo-950/60 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300"
              >
                <GitCompareArrows className="h-3.5 w-3.5" /> Matches
              </Link>
              <button
                type="button"
                onClick={() => handleMarkRecovered(item)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-[#10B981]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Recovered
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setEditingItem(item)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(item)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>
    </div>
  );

  const countForTab = (id: ActivityTab) => {
    switch (id) {
      case 'my-lost': return myLost.length;
      case 'my-found': return myFound.length;
      case 'potential-matches': return myMatches.length;
      case 'sent-claims': return sentClaims.length;
      case 'received-claims': return receivedClaims.length;
      case 'recovered': return recoveredItems.length;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          My Activity
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Viewing records for <strong className="text-[#0F172A] dark:text-white">{activeUser.name}</strong> ({activeUser.enrollmentNo}). Switch student profile in the navbar to review claims as the finder.
        </p>
      </div>

      {/* 6 Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        {TAB_LIST.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors border-b-2 ${
                active
                  ? 'border-[#4F46E5] text-[#4F46E5] dark:text-indigo-300 bg-[#EDE9FE]/30 dark:bg-indigo-950/30'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {tab.label}
              <span className="font-mono text-xs tabular-nums opacity-75">
                {countForTab(tab.id)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {activeTab === 'my-lost' && (
          myLost.length === 0 ? (
            <EmptyCard text="You have no lost reports under this student profile." actionTo="/report-lost" actionLabel="Report Lost Item" />
          ) : (
            myLost.map(renderReportRow)
          )
        )}

        {activeTab === 'my-found' && (
          myFound.length === 0 ? (
            <EmptyCard text="You have no found reports under this student profile." actionTo="/report-found" actionLabel="Report Found Item" />
          ) : (
            myFound.map(renderReportRow)
          )
        )}

        {activeTab === 'potential-matches' && (
          myMatches.length === 0 ? (
            <EmptyCard text="No active similarity matches linked to your reports yet." actionTo="/matches" actionLabel="Browse All Matches" />
          ) : (
            myMatches.map(({ match, lost, found }) => (
              <div
                key={match.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
              >
                <div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#4F46E5] dark:text-indigo-400">
                    Similarity Score: {match.similarityScore}/100 · {match.band}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-[#0F172A] dark:text-white">
                    {lost.title} ↔ {found.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{match.explanation}</p>
                </div>
                <Link
                  to={`/matches?matchId=${encodeURIComponent(match.id)}`}
                  className="shrink-0 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Compare
                </Link>
              </div>
            ))
          )
        )}

        {activeTab === 'sent-claims' && (
          sentClaims.length === 0 ? (
            <EmptyCard text="You have not submitted any ownership claims yet." actionTo="/explore" actionLabel="Explore Found Items" />
          ) : (
            sentClaims.map((claim) => {
              const item = getItemById(claim.itemId);
              const finder = getUserById(claim.finderId);
              return (
                <div
                  key={claim.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {item?.title || 'Found Item'} ({item?.code || '—'})
                    </h3>
                    <span
                      className={`text-xs font-bold ${
                        claim.status === 'APPROVED' || claim.status === 'RECOVERED'
                          ? 'text-[#10B981]'
                          : claim.status === 'REJECTED'
                            ? 'text-rose-500'
                            : 'text-[#F97316]'
                      }`}
                    >
                      {claim.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Your answer:</strong> {claim.claimantAnswer}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Finder: {finder?.name || 'Campus member'} · Custody: {item?.custody || item?.location || '—'}
                  </p>
                </div>
              );
            })
          )
        )}

        {activeTab === 'received-claims' && (
          receivedClaims.length === 0 ? (
            <EmptyCard text="No ownership claims received for your found items yet." actionTo="/report-found" actionLabel="Report Found Item" />
          ) : (
            receivedClaims.map((claim) => {
              const item = getItemById(claim.itemId);
              const claimant = getUserById(claim.claimantId);
              return (
                <div
                  key={claim.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {item?.title || 'Found Item'} ({item?.code || '—'})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Claimant: <strong className="text-[#0F172A] dark:text-white">{claimant?.name || 'Student'}</strong> · {claim.contactNote}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        claim.status === 'APPROVED' || claim.status === 'RECOVERED'
                          ? 'text-[#10B981]'
                          : claim.status === 'REJECTED'
                            ? 'text-rose-500'
                            : 'text-[#F97316]'
                      }`}
                    >
                      {claim.status}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1.5">
                    <p className="text-[#0F172A] dark:text-white">
                      <strong>Claimant&apos;s proof:</strong> {claim.claimantAnswer}
                    </p>
                    <p className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300">
                      {claim.verdict === 'consistent' ? (
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F97316]" />
                      )}
                      <span>
                        <strong>
                          {claim.verdictSource === 'live' ? 'AI Pre-Check' : 'Offline Demo Check'} ({claim.verdict.replace('_', ' ')}):
                        </strong>{' '}
                        {claim.verdictExplanation}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {claim.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApproveClaim(claim)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve Claim
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectTarget(claim)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {claim.status === 'APPROVED' && item && (
                      <button
                        type="button"
                        onClick={() => handleMarkRecovered(item, claim)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Item Recovered
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )
        )}

        {activeTab === 'recovered' && (
          recoveredItems.length === 0 ? (
            <EmptyCard text="No recovered items recorded yet." actionTo="/explore" actionLabel="Explore Items" />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recoveredItems.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-white dark:bg-slate-900 shadow-xs"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                    <ItemMedia src={item.imageUrl} blob={item.imageBlob} alt={item.title} category={item.category} />
                    <span className="absolute left-3 top-3 rounded-lg bg-[#10B981] px-2.5 py-1 text-[11px] font-semibold text-white">
                      Recovered
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.code} · {item.location}
                    </p>
                    <h3 className="mt-1 text-sm font-bold text-[#0F172A] dark:text-white">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      <EditItemModal item={editingItem} onClose={() => setEditingItem(null)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this report?"
        description={`This permanently removes "${deleteTarget?.title || ''}" and recalculates all campus matches.`}
        confirmLabel="Delete Report"
        destructive
        onConfirm={handleDeleteItem}
        onCancel={() => setDeleteTarget(null)}
      />
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject this claim?"
        description="The claimant will be notified that ownership could not be verified from their submitted answer."
        confirmLabel="Reject Claim"
        destructive
        onConfirm={handleRejectClaim}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  );
}

function EmptyCard({ text, actionTo, actionLabel }: { text: string; actionTo: string; actionLabel: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
      <p className="text-sm text-slate-600 dark:text-slate-400">{text}</p>
      <Link
        to={actionTo}
        className="mt-4 inline-flex items-center rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
