import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  SORT_OPTIONS,
  type ItemType,
} from '../lib/constants';
import type { ItemRecord, PaginationMeta } from '../lib/types';
import { ItemCard } from '../components/ItemCard';

interface ItemsBrowsePageProps {
  type: ItemType;
}

export function ItemsBrowsePage({ type }: ItemsBrowsePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isLost = type === 'LOST';

  const [queryInput, setQueryInput] = useState(searchParams.get('q') ?? '');
  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? 'ALL';
  const location = searchParams.get('location') ?? 'ALL';
  const status = searchParams.get('status') ?? 'ALL';
  const dateFrom = searchParams.get('dateFrom') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Number.parseInt(searchParams.get('page') ?? '1', 10) || 1;

  const [items, setItems] = useState<ItemRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('type', type);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');
    if (q) params.set('q', q);
    if (category !== 'ALL') params.set('category', category);
    if (location !== 'ALL') params.set('location', location);
    if (status !== 'ALL') params.set('status', status);
    if (dateFrom) params.set('dateFrom', dateFrom);

    apiFetch<{ items: ItemRecord[]; pagination: PaginationMeta }>(
      `/api/items?${params.toString()}`
    )
      .then((res) => {
        if (active) {
          setItems(res.items);
          setPagination(res.pagination);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load campus listings right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, q, category, location, status, dateFrom, sort, page]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('q', queryInput.trim());
  };

  const resetFilters = () => {
    setQueryInput('');
    setSearchParams({});
  };

  const hasFilters = Boolean(
    q || category !== 'ALL' || location !== 'ALL' || status !== 'ALL' || dateFrom || sort !== 'newest'
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className={`text-xs font-semibold ${isLost ? 'text-red-700' : 'text-emerald-700'}`}>
            {isLost ? 'Lost Property Board' : 'Found Property Board'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            {isLost ? 'Lost Items Across Campus' : 'Found Items Awaiting Owners'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isLost
              ? 'Search active lost reports from students and staff. Contact reporters securely if you recognize an item.'
              : 'Browse items turned in across university buildings and submit an ownership claim with identifying proof.'}
          </p>
        </div>

        <Link
          to={isLost ? '/report/lost' : '/report/found'}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isLost ? 'Report Lost Item' : 'Report Found Item'}</span>
        </Link>
      </div>

      {/* Search & Filter Toolbar */}
      <section
        aria-label="Search and filter items"
        className="mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="browse-search" className="sr-only">
              Search by item name, description, brand, location, or category
            </label>
            <input
              id="browse-search"
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search by item name, brand, description, color, location, or item ID..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Search Database
          </button>
        </form>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-location" className="block text-xs font-medium text-slate-600">
              Campus Location
            </label>
            <select
              id="filter-location"
              value={location}
              onChange={(e) => updateFilter('location', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
            >
              <option value="ALL">All Locations</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600">
              Status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
            >
              <option value="ALL">All Active &amp; Resolved</option>
              {ITEM_STATUSES.filter((s) => s !== 'REJECTED').map((s) => (
                <option key={s} value={s}>
                  {ITEM_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-medium text-slate-600">
              From Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-800 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-medium text-slate-600">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <p className="flex items-center gap-1.5 tabular-nums">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Showing <strong className="text-slate-900">{items.length}</strong> of{' '}
              <strong className="text-slate-900">{pagination.total}</strong>{' '}
              {isLost ? 'lost' : 'found'} items
            </span>
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-blue-800 hover:text-blue-900 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset all filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Results Grid */}
      {error ? (
        <div
          role="alert"
          className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800"
        >
          {error}
        </div>
      ) : loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No matching {isLost ? 'lost' : 'found'} items
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Try clearing a filter, broadening your search keyword, or submitting a new report.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <Link
              to={isLost ? '/report/lost' : '/report/found'}
              className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
            >
              {isLost ? 'Report Lost Item' : 'Report Found Item'}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5 text-sm">
              <p className="text-slate-600 tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(pagination.page - 1));
                    setSearchParams(next);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(pagination.page + 1));
                    setSearchParams(next);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
