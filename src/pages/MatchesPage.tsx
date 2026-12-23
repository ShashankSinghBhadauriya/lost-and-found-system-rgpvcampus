import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  GitCompareArrows,
  MinusCircle,
  ShieldCheck,
  ThumbsDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { ItemMedia } from '../components/ItemMedia';
import { ScoreRing } from '../components/ScoreRing';
import { ClaimModal } from '../components/ClaimModal';
import type { ItemReport, MatchRecord } from '../lib/types';

export function MatchesPage() {
  const { matches, getItemById, activeUser, dismissMatch } = useApp();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [claimTarget, setClaimTarget] = useState<{ found: ItemReport; lostId: string } | null>(null);

  const filterItemId = searchParams.get('itemId');
  const requestedMatchId = searchParams.get('matchId');

  const visibleMatches = useMemo(() => {
    const active = matches.filter((m) => !m.dismissed);
    const scoped = filterItemId
      ? active.filter((m) => m.lostItemId === filterItemId || m.foundItemId === filterItemId)
      : active;
    return scoped
      .map((match) => ({
        match,
        lost: getItemById(match.lostItemId),
        found: getItemById(match.foundItemId),
      }))
      .filter((entry): entry is { match: MatchRecord; lost: ItemReport; found: ItemReport } =>
        Boolean(entry.lost && entry.found)
      );
  }, [matches, filterItemId, getItemById]);

  useEffect(() => {
    if (requestedMatchId) {
      const idx = visibleMatches.findIndex((e) => e.match.id === requestedMatchId);
      if (idx >= 0) setSelectedIndex(idx);
      return;
    }
    if (selectedIndex >= visibleMatches.length) {
      setSelectedIndex(0);
    }
  }, [requestedMatchId, visibleMatches, selectedIndex]);

  const current = visibleMatches[selectedIndex] || null;

  const handleDismiss = async () => {
    if (!current) return;
    await dismissMatch(current.match.id);
    notify('Match dismissed — showing next candidate.', 'info');
    setSelectedIndex((prev) => (prev >= visibleMatches.length - 1 ? 0 : prev));
  };

  const handleNext = () => {
    if (visibleMatches.length <= 1) return;
    setSelectedIndex((prev) => (prev + 1) % visibleMatches.length);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            AI Similarity Matches
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Transparent side-by-side comparison weighted across 100 points. Always confirm ownership carefully before claiming.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {filterItemId && (
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              Show All Matches
            </button>
          )}
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            {visibleMatches.length} active pair{visibleMatches.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {!current ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <GitCompareArrows className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#0F172A] dark:text-white">
            No active similarity matches to review
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            New matches appear automatically whenever lost and found items share overlapping attributes.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/report-lost"
              className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white"
            >
              Report Lost
            </Link>
            <Link
              to="/explore"
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Explore Items
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Candidate Queue Sidebar */}
          <aside className="lg:col-span-4 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
            {visibleMatches.map(({ match, lost, found }, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    active
                      ? 'border-[#4F46E5] bg-[#EDE9FE]/50 dark:bg-indigo-950/60 shadow-xs'
                      : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-200 dark:hover:border-indigo-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                      {match.band}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#0F172A] dark:text-white">
                      {match.similarityScore}/100
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-[#0F172A] dark:text-white">
                    {lost.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                    vs {found.title}
                  </p>
                </button>
              );
            })}
          </aside>

          {/* Side-by-Side Comparison Workspace */}
          <section className="lg:col-span-8 space-y-5">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              {/* Top Comparison Header with ScoreRing */}
              <div className="grid items-center gap-6 md:grid-cols-12">
                {/* Lost Item */}
                <div className="md:col-span-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                    <ItemMedia
                      src={current.lost.imageUrl}
                      blob={current.lost.imageBlob}
                      alt={current.lost.title}
                      category={current.lost.category}
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-lg bg-[#F97316] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Lost · {current.lost.code}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-sm font-bold leading-snug text-[#0F172A] dark:text-white">
                    {current.lost.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {current.lost.location} · {current.lost.date}
                  </p>
                </div>

                {/* Animated Circular Similarity Score */}
                <div className="md:col-span-4 flex flex-col items-center justify-center py-2">
                  <ScoreRing
                    key={current.match.id}
                    score={current.match.similarityScore}
                    band={current.match.band}
                    size={132}
                  />
                </div>

                {/* Found Item */}
                <div className="md:col-span-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                    <ItemMedia
                      src={current.found.imageUrl}
                      blob={current.found.imageBlob}
                      alt={current.found.title}
                      category={current.found.category}
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-lg bg-[#10B981] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Found · {current.found.code}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-sm font-bold leading-snug text-[#0F172A] dark:text-white">
                    {current.found.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {current.found.location} · {current.found.date}
                  </p>
                </div>
              </div>

              {/* Factual Explanation */}
              <div className="mt-6 rounded-2xl bg-[#EDE9FE]/55 dark:bg-indigo-950/45 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-indigo-300">
                  Comparison Summary
                </p>
                <p className="mt-1 text-sm text-[#0F172A] dark:text-slate-100">
                  {current.match.explanation}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                  {current.match.matchingAttributes.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Matches: {current.match.matchingAttributes.join(', ')}
                    </span>
                  )}
                  {current.match.conflictingAttributes.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Conflicts: {current.match.conflictingAttributes.join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2.5">
                  {current.found.reporterId !== activeUser.id ? (
                    <button
                      type="button"
                      onClick={() =>
                        setClaimTarget({ found: current.found, lostId: current.lost.id })
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Claim Item
                    </button>
                  ) : (
                    <span className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-500">
                      You posted this found item
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                  >
                    <ThumbsDown className="h-4 w-4" />
                    Not My Item
                  </button>
                </div>

                {visibleMatches.length > 1 && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    Next Match
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Weighted Attribute Breakdown Table */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <div className="border-b border-slate-100 dark:border-slate-800 px-6 py-4">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Attribute Similarity Breakdown (100 Points Total)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Attribute</th>
                      <th className="px-4 py-3 font-semibold">Lost Report</th>
                      <th className="px-4 py-3 font-semibold">Found Report</th>
                      <th className="px-5 py-3 font-semibold text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {current.match.breakdown.map((row) => (
                      <tr key={row.key} className="align-top">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-white">
                            {row.status === 'match' && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                            )}
                            {row.status === 'conflict' && (
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                            )}
                            {(row.status === 'partial' || row.status === 'missing') && (
                              <MinusCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            )}
                            {row.label}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {row.note}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 capitalize">
                          {row.lostValue}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 capitalize">
                          {row.foundValue}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-[#0F172A] dark:text-white">
                          {row.earned} / {row.weight}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      <ClaimModal
        foundItem={claimTarget?.found || null}
        lostItemId={claimTarget?.lostId || null}
        onClose={() => setClaimTarget(null)}
      />
    </div>
  );
}
