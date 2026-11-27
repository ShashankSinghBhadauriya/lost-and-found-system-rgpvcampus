import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { HERO_CAMPUS_IMAGE } from '../lib/constants';
import type { ItemRecord } from '../lib/types';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../context/AuthContext';

interface HomeStatsResponse {
  stats: {
    totalReports: number;
    itemsFound: number;
    itemsReturned: number;
    activeClaims: number;
  };
  recentItems: ItemRecord[];
}

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'found' | 'lost'>('found');
  const [data, setData] = useState<HomeStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<HomeStatsResponse>('/api/items/stats')
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setError('Could not load live campus statistics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(`/${searchScope}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  return (
    <main>
      {/* Hero Split Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-blue-800">
                University Property Recovery Portal
              </p>
              <h1
                className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Reuniting campus belongings with verified owners.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                Report misplaced electronics, ID cards, books, or keys across every university building. Log found items, submit verifiable ownership claims, and track returns directly through Student Affairs.
              </p>

              {/* Primary & Secondary Action Buttons */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/report/lost"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900 transition-colors whitespace-nowrap"
                >
                  <span>I Lost Something</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/report/found"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <span>I Found Something</span>
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="px-3 py-3 text-sm font-medium text-slate-700 hover:text-blue-800 transition-colors whitespace-nowrap"
                  >
                    Demo Accounts →
                  </Link>
                )}
              </div>

              {/* Direct Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-2"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSearchScope('found')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        searchScope === 'found'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Found Items
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchScope('lost')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        searchScope === 'lost'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Lost Reports
                    </button>
                  </div>

                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <label htmlFor="home-search-input" className="sr-only">
                      Search lost or found items
                    </label>
                    <input
                      id="home-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by item name, brand, or campus location..."
                      className="w-full rounded-lg border border-transparent bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full">
                <img
                  src={HERO_CAMPUS_IMAGE}
                  alt="Rajiv Gandhi Proudyogiki Vishwavidyalaya M.P. campus main building"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-5 pt-12 text-white">
                  <p className="text-xs font-medium text-slate-100">
                    Central Library · Computer Labs · Hostels · Auditorium · 11 Campus Zones
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Verified handover desk backed by Student Affairs &amp; Campus Security
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Live Statistics Strip */}
          <div className="mt-12 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              {
                label: 'Total Reports',
                value: data?.stats.totalReports,
                sub: 'Logged across campus',
              },
              {
                label: 'Items Found',
                value: data?.stats.itemsFound,
                sub: 'Turned in & cataloged',
              },
              {
                label: 'Items Returned',
                value: data?.stats.itemsReturned,
                sub: 'Verified handovers',
              },
              {
                label: 'Active Claims',
                value: data?.stats.activeClaims,
                sub: 'In review or approved',
              },
            ].map((stat) => (
              <div key={stat.label} className="p-5 sm:p-6">
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                  {loading ? '—' : (stat.value ?? 0)}
                </p>
                <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
              </div>
            ))}
          </div>
          {error && (
            <p className="mt-3 text-xs text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Recently Reported Items
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Latest lost and found listings submitted by students and campus staff.
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              to="/found"
              className="text-blue-800 hover:text-blue-900 transition-colors whitespace-nowrap"
            >
              Browse Found →
            </Link>
            <Link
              to="/lost"
              className="text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Browse Lost →
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : data && data.recentItems.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.recentItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">No campus items have been reported yet.</p>
          </div>
        )}
      </section>

      {/* How It Works — Editorial Numbering */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How Campus Recovery Works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              A transparent, auditable four-step workflow designed for university security offices and student convenience.
            </p>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01.',
                title: 'Log a Lost or Found Report',
                body: 'Submit item details, building location, date, and an optional photo. Every report receives a unique tracking ID.',
              },
              {
                num: '02.',
                title: 'Search & Filter Across Campus',
                body: 'Filter active listings by building, category, color, brand, and date directly from the campus database.',
              },
              {
                num: '03.',
                title: 'Submit Verifiable Claim',
                body: 'Owners submit private identifying details and proof on Found items without exposing personal contact info publicly.',
              },
              {
                num: '04.',
                title: 'Verify & Mark Returned',
                body: 'Finders or campus administrators approve valid claims, trigger instant notifications, and log completed returns.',
              },
            ].map((step) => (
              <div key={step.num} className="border-t border-slate-200 pt-5">
                <p className="font-mono text-sm font-semibold text-blue-800">{step.num}</p>
                <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Safety Tips + Evaluation Demo Guide Callout */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-2.5 text-slate-900">
              <ShieldCheck className="h-5 w-5 text-blue-800" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold tracking-tight">
                Campus Verification &amp; Safety Tips
              </h2>
            </div>
            <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-slate-600">
              <li className="border-b border-slate-100 pb-3">
                <strong className="font-semibold text-slate-900">Keep unique identifiers private:</strong>{' '}
                When reporting a Found item, omit serial numbers, PINs, or wallet contents so only the rightful owner can describe them in a claim.
              </li>
              <li className="border-b border-slate-100 pb-3">
                <strong className="font-semibold text-slate-900">Meet at official campus desks:</strong>{' '}
                Exchange recovered items during daytime hours at the Central Library desk, Department Office, or Main Security Gate.
              </li>
              <li className="border-b border-slate-100 pb-3">
                <strong className="font-semibold text-slate-900">Verify College ID cards:</strong>{' '}
                Confirm the claimant’s university enrollment ID before marking an item as returned.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Use platform messaging:</strong>{' '}
                Coordinate questions through the built-in contact form—your personal email and phone number are never shown publicly.
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-8 lg:col-span-5">
            <div>
              <p className="font-mono text-xs font-medium text-blue-300">
                Project Evaluation Walkthrough
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
                Interactive Demo Guide
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Testing the full student and administrator lifecycle? Follow our structured evaluation checklist with seeded Student, Staff, and Admin accounts.
              </p>
              <dl className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-300">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Student Demo</dt>
                  <dd className="font-mono text-white">student@campus.com</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Staff Demo</dt>
                  <dd className="font-mono text-white">staff@campus.com</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Admin Demo</dt>
                  <dd className="font-mono text-white">admin@campus.com</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/demo-guide"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span>Open Demo Guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
              >
                Sign In with Demo Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
