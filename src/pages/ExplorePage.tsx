import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { smartSearchApi } from '../lib/aiClient';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ITEM_COLORS,
} from '../lib/constants';
import { ItemCard } from '../components/ItemCard';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { ClaimModal } from '../components/ClaimModal';
import type { AiCallMeta, ItemReport } from '../lib/types';

export function ExplorePage() {
  const { items } = useApp();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [color, setColor] = useState(searchParams.get('color') || '');
  const [reportType, setReportType] = useState(searchParams.get('type') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [dateRange, setDateRange] = useState('ALL'); // ALL, 3D, 7D, 30D
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'TITLE'>('NEWEST');

  const [smartBusy, setSmartBusy] = useState(false);
  const [smartMeta, setSmartMeta] = useState<AiCallMeta | null>(null);
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);
  const [claimTarget, setClaimTarget] = useState<ItemReport | null>(null);

  const runSmartSearch = async (rawQuery: string) => {
    const cleaned = rawQuery.trim();
    if (!cleaned) {
      setKeywords([]);
      setSmartMeta(null);
      return;
    }
    setSmartBusy(true);
    try {
      const res = await smartSearchApi(cleaned);
      setSmartMeta(res.meta);
      const f = res.data;
      setKeywords(f.keywords || []);
      if (f.category && ITEM_CATEGORIES.includes(f.category as (typeof ITEM_CATEGORIES)[number])) {
        setCategory(f.category);
      }
      if (f.location && CAMPUS_LOCATIONS.includes(f.location as (typeof CAMPUS_LOCATIONS)[number])) {
        setLocation(f.location);
      }
      if (f.color) setColor(f.color.toLowerCase());
      if (f.type) setReportType(f.type);
      if (f.status) setStatus(f.status);

      notify(
        res.meta.source === 'live'
          ? 'Smart Search extracted filters via live Groq AI.'
          : 'Offline Demo Smart Search applied keyword & Hinglish filters.',
        'info'
      );
    } finally {
      setSmartBusy(false);
    }
  };

  useEffect(() => {
    const initialQ = searchParams.get('q');
    const shouldSmart = searchParams.get('smart') === '1';
    if (initialQ && shouldSmart) {
      setQueryInput(initialQ);
      void runSmartSearch(initialQ);
      const next = new URLSearchParams(searchParams);
      next.delete('smart');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSmartSearch(queryInput);
  };

  const clearFilters = () => {
    setQueryInput('');
    setKeywords([]);
    setCategory('');
    setLocation('');
    setColor('');
    setReportType('');
    setStatus('');
    setDateRange('ALL');
    setSmartMeta(null);
    setSearchParams({}, { replace: true });
  };

  const filteredItems = useMemo(() => {
    const qLower = queryInput.trim().toLowerCase();
    const nowMs = Date.now();

    return items
      .filter((item) => {
        if (category && item.category !== category) return false;
        if (location && item.location !== location) return false;
        if (color && item.primaryColor.toLowerCase() !== color.toLowerCase() && item.secondaryColor.toLowerCase() !== color.toLowerCase()) {
          return false;
        }
        if (reportType && item.type !== reportType) return false;
        if (status && item.status !== status) return false;

        if (dateRange !== 'ALL') {
          const days = dateRange === '3D' ? 3 : dateRange === '7D' ? 7 : 30;
          const itemMs = Date.parse(`${item.date}T12:00:00`);
          if (!Number.isNaN(itemMs) && nowMs - itemMs > days * 24 * 60 * 60 * 1000) {
            return false;
          }
        }

        if (keywords.length > 0) {
          const haystack = `${item.title} ${item.description} ${item.brand} ${item.primaryColor} ${item.location} ${item.category} ${item.uniqueFeatures} ${item.keywords.join(' ')}`.toLowerCase();
          const matchedAny = keywords.some((kw) => haystack.includes(kw.toLowerCase()));
          if (!matchedAny) return false;
        } else if (qLower) {
          const haystack = `${item.title} ${item.description} ${item.brand} ${item.primaryColor} ${item.location} ${item.category} ${item.code}`.toLowerCase();
          if (!haystack.includes(qLower)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
        if (sortBy === 'OLDEST') return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        return a.title.localeCompare(b.title);
      });
  }, [items, category, location, color, reportType, status, dateRange, keywords, queryInput, sortBy]);

  const hasActiveFilters = Boolean(
    queryInput || category || location || color || reportType || status || dateRange !== 'ALL'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            Explore Campus Items
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search in English or Hinglish, filter by building, color, date, or status, and inspect full details.
          </p>
        </div>
        <p className="text-sm font-semibold tabular-nums text-slate-600 dark:text-slate-300">
          {filteredItems.length} of {items.length} reports
        </p>
      </div>

      {/* Smart Search + Filter Panel */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (!e.target.value.trim()) setKeywords([]);
              }}
              placeholder='Search naturally — e.g. "black wallet canteen" or "blue water bottle"'
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={smartBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {smartBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            AI Smart Search
          </button>
        </form>

        {smartMeta && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EDE9FE]/60 dark:bg-indigo-950/50 px-3.5 py-2 text-xs text-indigo-900 dark:text-indigo-200">
            <span>
              {smartMeta.source === 'live'
                ? `Filters extracted via live Groq (${smartMeta.model}).`
                : 'Offline Demo Smart Search applied local Hinglish & synonym filters.'}
              {keywords.length > 0 && ` Keywords: ${keywords.join(', ')}.`}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-[#4F46E5] dark:text-indigo-300 hover:underline"
            >
              Reset
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <select
            aria-label="Filter by report type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="">All Types</option>
            <option value="LOST">Lost</option>
            <option value="FOUND">Found</option>
          </select>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="">All Locations</option>
            {CAMPUS_LOCATIONS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <select
            aria-label="Filter by color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium capitalize text-[#0F172A] dark:text-white"
          >
            <option value="">All Colors</option>
            {ITEM_COLORS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="RECOVERED">Recovered</option>
          </select>

          <select
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="ALL">Any Date</option>
            <option value="3D">Last 3 Days</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>

          <select
            aria-label="Sort results"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'NEWEST' | 'OLDEST' | 'TITLE')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white"
          >
            <option value="NEWEST">Newest First</option>
            <option value="OLDEST">Oldest First</option>
            <option value="TITLE">Title A–Z</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center gap-2 pt-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 dark:text-slate-400">Filters active</span>
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          </div>
        )}
      </section>

      {/* Results Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-base font-semibold text-[#0F172A] dark:text-white">
            No items match your current filters.
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing a filter or broadening your search query.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Show All Items
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
        </div>
      )}

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onClaim={(item) => {
          setSelectedItem(null);
          setClaimTarget(item);
        }}
      />
      <ClaimModal foundItem={claimTarget} onClose={() => setClaimTarget(null)} />
    </div>
  );
}
