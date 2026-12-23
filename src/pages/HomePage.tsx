import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Backpack,
  BookOpen,
  Camera,
  CheckCircle2,
  Droplets,
  GitCompareArrows,
  KeyRound,
  Loader2,
  Package,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Wallet,
  Watch,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { analyzeImageApi } from '../lib/aiClient';
import { compressImageFile } from '../lib/imageUtils';
import {
  APP_TAGLINE,
  CAMPUS_NAME,
  HERO_ILLUSTRATION,
  ITEM_CATEGORIES,
} from '../lib/constants';
import { ItemCard } from '../components/ItemCard';
import { ItemMedia } from '../components/ItemMedia';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { ClaimModal } from '../components/ClaimModal';
import type { ItemReport } from '../lib/types';

const CATEGORY_SHORTCUTS = [
  { name: 'Electronics', icon: Smartphone },
  { name: 'Bags', icon: Backpack },
  { name: 'Wallets & IDs', icon: Wallet },
  { name: 'Keys', icon: KeyRound },
  { name: 'Bottles', icon: Droplets },
  { name: 'Books & Stationery', icon: BookOpen },
  { name: 'Clothing & Footwear', icon: Shirt },
  { name: 'Accessories', icon: Watch },
] as const;

export function HomePage() {
  const { items, matches, getItemById, aiStatus } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);
  const [claimTarget, setClaimTarget] = useState<ItemReport | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const activeLost = items.filter((i) => i.type === 'LOST' && i.status !== 'RECOVERED').length;
    const activeFound = items.filter((i) => i.type === 'FOUND' && i.status !== 'RECOVERED').length;
    const recovered = items.filter((i) => i.status === 'RECOVERED').length;
    const aiMatchesCount = matches.filter((m) => !m.dismissed && m.similarityScore >= 50).length;
    return { activeLost, activeFound, recovered, aiMatchesCount };
  }, [items, matches]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of ITEM_CATEGORIES) map[cat] = 0;
    for (const item of items) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [items]);

  const topMatches = useMemo(
    () =>
      matches
        .filter((m) => !m.dismissed && m.similarityScore >= 60)
        .slice(0, 3)
        .map((m) => ({
          match: m,
          lost: getItemById(m.lostItemId),
          found: getItemById(m.foundItemId),
        }))
        .filter((entry): entry is { match: typeof entry.match; lost: ItemReport; found: ItemReport } =>
          Boolean(entry.lost && entry.found)
        ),
    [matches, getItemById]
  );

  const recentItems = useMemo(() => items.slice(0, 8), [items]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      navigate('/explore');
      return;
    }
    navigate(`/explore?q=${encodeURIComponent(cleaned)}&smart=1`);
  };

  const handleQuickImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      const res = await analyzeImageApi(compressed.dataUrl, compressed.mimeType, file.name);
      const searchTerms = [res.data.primary_color, res.data.brand, res.data.item_name]
        .filter(Boolean)
        .join(' ');
      if (searchTerms) {
        notify(
          res.meta.source === 'live'
            ? `Photo analyzed via Gemini: searching for "${searchTerms}"`
            : `Offline Sample AI: searching for "${searchTerms}"`,
          'info'
        );
        navigate(`/explore?q=${encodeURIComponent(searchTerms)}&smart=1`);
      } else {
        navigate('/explore');
      }
    } catch {
      notify('Could not process that image. Please try another JPEG, PNG, or WebP.', 'error');
    } finally {
      setAnalyzingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const aiNotice =
    aiStatus.geminiConfigured && aiStatus.groqConfigured
      ? 'Live AI connected'
      : 'Offline Demo Mode active — local sample parsing enabled';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 dark:border-indigo-900/50 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EDE9FE]/80 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60 p-6 sm:p-10 lg:p-12 shadow-xs">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] dark:bg-indigo-950/90 px-3.5 py-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {CAMPUS_NAME} · {aiNotice}
            </div>

            <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-[1.08]">
              Lost something on campus?
            </h1>
            <p className="mt-3 max-w-xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {APP_TAGLINE} Describe it in plain English or Hinglish, upload a photograph, and let similarity matching highlight likely recoveries.
            </p>

            {/* Natural Language AI Search Bar with Image Upload */}
            <form onSubmit={handleSearchSubmit} className="mt-6">
              <div className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 shadow-sm focus-within:border-[#4F46E5] focus-within:ring-2 focus-within:ring-indigo-500/20">
                <div className="flex flex-1 items-center gap-2.5 px-2.5">
                  <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Natural language AI search"
                    placeholder='Try "kala Sony headphone library ke paas" or "blue bottle"'
                    className="w-full bg-transparent py-2 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleQuickImageUpload}
                    className="hidden"
                    aria-label="Upload photo to search"
                  />
                  <button
                    type="button"
                    disabled={analyzingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    title="Search using a photo"
                    aria-label="Search using a photo"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                  >
                    {analyzingPhoto ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                    ) : (
                      <Camera className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
                    )}
                    <span className="hidden sm:inline">Photo</span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] px-5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
                  >
                    Search
                  </button>
                </div>
              </div>
            </form>

            {/* Primary CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/report-lost"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-orange-600 transition-colors"
              >
                Report Lost Item
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/report-found"
                className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-600 transition-colors"
              >
                Report Found Item
              </Link>
              <Link
                to="/matches"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <GitCompareArrows className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
                View Matches
              </Link>
            </div>
          </motion.div>

          {/* Hero Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="overflow-hidden rounded-2xl border border-indigo-100/90 dark:border-indigo-900/60 bg-white dark:bg-slate-950 shadow-md aspect-[16/10] lg:aspect-[4/3]">
              <img
                src={HERO_ILLUSTRATION}
                alt="Floating campus belongings including headphones, backpack, wallet, keys, and bottle"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Dynamic Statistics Cards (Single 4-Column Row) */}
      <section aria-label="Campus recovery statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Lost Reports</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#F97316]">
            {stats.activeLost}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Open searches on campus</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Found Items</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#10B981]">
            {stats.activeFound}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ready for verification</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">AI Similarity Matches</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#4F46E5] dark:text-indigo-400">
            {stats.aiMatchesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Pairs scoring 50+ / 100</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Items Recovered</p>
          <div className="mt-2 flex items-center gap-2">
            <p className="font-mono text-3xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {stats.recovered}
            </p>
            <CheckCircle2 className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Returned to students</p>
        </div>
      </section>

      {/* AI Recommended Matches */}
      <section aria-label="AI recommended matches">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              AI Recommended Matches
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              High-similarity lost and found pairs weighted across type, color, brand, features, location, and date.
            </p>
          </div>
          <Link
            to="/matches"
            className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
          >
            Compare all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {topMatches.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              No active matches above 60 right now.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {topMatches.map(({ match, lost, found }) => (
              <Link
                key={match.id}
                to={`/matches?matchId=${encodeURIComponent(match.id)}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <span className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                    {match.band}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#10B981]">
                    Similarity {match.similarityScore}/100
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                    <ItemMedia
                      src={lost.imageUrl}
                      blob={lost.imageBlob}
                      alt={lost.title}
                      category={lost.category}
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-[#F97316] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Lost
                    </span>
                  </div>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                    <ItemMedia
                      src={found.imageUrl}
                      blob={found.imageBlob}
                      alt={found.title}
                      category={found.category}
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-[#10B981] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Found
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 line-clamp-1 text-sm font-semibold text-[#0F172A] dark:text-white group-hover:text-[#4F46E5] dark:group-hover:text-indigo-300">
                  {lost.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {match.explanation}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Category Shortcuts */}
      <section aria-label="Category shortcuts">
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          Browse by Category
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORY_SHORTCUTS.map(({ name, icon: Icon }) => (
            <Link
              key={name}
              to={`/explore?category=${encodeURIComponent(name)}`}
              className="group flex flex-col items-center rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center transition-all hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-[#EDE9FE]/30 dark:hover:bg-indigo-950/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE9FE]/80 dark:bg-indigo-950 text-[#4F46E5] dark:text-indigo-300 group-hover:bg-[#4F46E5] group-hover:text-white transition-colors">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="mt-2.5 line-clamp-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {name.split(' ')[0]}
              </span>
              <span className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {categoryCounts[name] || 0} items
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Reported Items */}
      <section aria-label="Recently reported items">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              Recently Reported Items
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Latest lost and found listings across {CAMPUS_NAME}.
            </p>
          </div>
          <Link
            to="/explore"
            className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
          >
            Explore all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {recentItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
        </div>
      </section>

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
