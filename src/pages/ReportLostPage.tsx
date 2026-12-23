import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  GitCompareArrows,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { db, generateNextCode } from '../lib/db';
import { analyzeImageApi, extractDescriptionApi } from '../lib/aiClient';
import { compressImageFile, formatBytes, type CompressedImageResult } from '../lib/imageUtils';
import { computeTopMatchesForItem } from '../lib/matchingEngine';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ITEM_COLORS,
  type CampusLocation,
  type ItemCategory,
} from '../lib/constants';
import { ItemMedia } from '../components/ItemMedia';
import { ClaimModal } from '../components/ClaimModal';
import type { AiCallMeta, ItemReport, MatchRecord } from '../lib/types';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ReportLostPage() {
  const { activeUser, items, recalculateAndRefresh, addNotification } = useApp();
  const { notify } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<CompressedImageResult | null>(null);
  const [photoName, setPhotoName] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMeta, setAiMeta] = useState<AiCallMeta | null>(null);

  // Step 2 editable fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [brand, setBrand] = useState('');
  const [primaryColor, setPrimaryColor] = useState('black');
  const [secondaryColor, setSecondaryColor] = useState('');
  const [material, setMaterial] = useState('');
  const [uniqueFeatures, setUniqueFeatures] = useState('');
  const [location, setLocation] = useState<CampusLocation>('Central Library');
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState(nowTime());
  const [keywords, setKeywords] = useState<string[]>([]);

  // Step 3 saved result & auto-matches
  const [saving, setSaving] = useState(false);
  const [savedItem, setSavedItem] = useState<ItemReport | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Array<{ match: MatchRecord; found: ItemReport }>>([]);
  const [claimTarget, setClaimTarget] = useState<ItemReport | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
      setPhotoName(file.name);
      notify(
        `Photo compressed (${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.compressedSize)})`,
        'info'
      );
    } catch {
      notify('Please upload a valid JPEG, PNG, or WebP photograph.', 'error');
    }
  };

  const handleAiAutofill = async () => {
    if (!description.trim() && !photo) {
      notify('Describe your lost item or upload a reference photo first.', 'info');
      return;
    }

    setAiBusy(true);
    try {
      let appliedMeta: AiCallMeta | null = null;

      if (description.trim()) {
        const textRes = await extractDescriptionApi(description.trim(), 'LOST');
        appliedMeta = textRes.meta;
        const d = textRes.data;
        if (d.item_name) setTitle(d.item_name);
        if (d.category && ITEM_CATEGORIES.includes(d.category as ItemCategory)) {
          setCategory(d.category as ItemCategory);
        }
        if (d.brand) setBrand(d.brand);
        if (d.primary_color) setPrimaryColor(d.primary_color.toLowerCase());
        if (d.secondary_color) setSecondaryColor(d.secondary_color.toLowerCase());
        if (d.material) setMaterial(d.material);
        if (d.unique_features) setUniqueFeatures(d.unique_features);
        if (d.location && CAMPUS_LOCATIONS.includes(d.location as CampusLocation)) {
          setLocation(d.location as CampusLocation);
        }
        if (d.date) setDate(d.date);
        if (d.time) setTime(d.time);
        if (d.keywords?.length) setKeywords(d.keywords);
      }

      if (photo) {
        const imgRes = await analyzeImageApi(photo.dataUrl, photo.mimeType, photoName);
        if (!appliedMeta || appliedMeta.source === 'offline-demo') appliedMeta = imgRes.meta;
        const d = imgRes.data;
        if (!description.trim() && d.item_name) setTitle(d.item_name);
        if (d.category && ITEM_CATEGORIES.includes(d.category as ItemCategory) && !description.trim()) {
          setCategory(d.category as ItemCategory);
        }
        if (d.brand && !brand) setBrand(d.brand);
        if (d.primary_color && !description.trim()) setPrimaryColor(d.primary_color.toLowerCase());
        if (d.unique_features && !uniqueFeatures) setUniqueFeatures(d.unique_features);
        if (d.keywords?.length) {
          setKeywords((prev) => Array.from(new Set([...prev, ...d.keywords])));
        }
      }

      setAiMeta(appliedMeta);
      notify(
        appliedMeta?.source === 'live'
          ? `Fields autofilled using live ${appliedMeta.provider === 'gemini' ? 'Gemini' : 'Groq'} AI.`
          : 'Fields autofilled using Offline Sample AI parser — review and edit before saving.',
        'success'
      );
      setStep(2);
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveAndMatch = async () => {
    if (!title.trim()) {
      notify('Please provide an item name before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const code = await generateNextCode('LOST');
      const now = new Date().toISOString();
      const newReport: ItemReport = {
        id: `item-l-${Date.now()}`,
        code,
        type: 'LOST',
        status: 'ACTIVE',
        title: title.trim(),
        description: description.trim() || title.trim(),
        category,
        brand: brand.trim(),
        primaryColor: primaryColor.trim() || 'black',
        secondaryColor: secondaryColor.trim(),
        material: material.trim(),
        visibleText: '',
        uniqueFeatures: uniqueFeatures.trim(),
        keywords: keywords.length > 0 ? keywords : title.toLowerCase().split(/\s+/).filter((w) => w.length >= 3),
        location,
        date,
        time,
        imageUrl: null,
        imageBlob: photo?.blob || null,
        imageMimeType: photo?.mimeType || null,
        reporterId: activeUser.id,
        aiMeta: aiMeta || { source: 'manual', provider: 'local' },
        createdAt: now,
        updatedAt: now,
      };

      await db.items.put(newReport);
      await recalculateAndRefresh();

      const allAfterSave = [...items, newReport];
      const top = computeTopMatchesForItem(newReport, allAfterSave, 5);
      const resolved = top
        .map((match) => ({
          match,
          found: allAfterSave.find((i) => i.id === match.foundItemId),
        }))
        .filter((e): e is { match: MatchRecord; found: ItemReport } => Boolean(e.found));

      if (resolved.length > 0) {
        await addNotification({
          userId: activeUser.id,
          title: `${resolved.length} potential match${resolved.length > 1 ? 'es' : ''} for ${newReport.title}`,
          message: `Top candidate scored ${resolved[0].match.similarityScore}/100 (${resolved[0].match.band}).`,
          link: `/matches?itemId=${encodeURIComponent(newReport.id)}`,
        });
      }

      setSavedItem(newReport);
      setMatchedPairs(resolved);
      setStep(3);
      notify('Lost item saved and campus found inventory scanned for matches!', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          Report a Lost Item
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Describe what you lost in English or Hinglish, refine the extracted details, and automatically scan found items for matches.
        </p>
      </div>

      {/* 3-Step Progress Indicator */}
      <ol className="mt-6 grid grid-cols-3 gap-3" aria-label="Report progress">
        {[
          { num: 1, label: 'Describe & Photo' },
          { num: 2, label: 'Verify Details' },
          { num: 3, label: 'Auto-Matches' },
        ].map(({ num, label }) => {
          const active = step === num;
          const done = step > num;
          return (
            <li
              key={num}
              className={`flex items-center gap-2.5 rounded-2xl border p-3.5 transition-colors ${
                active
                  ? 'border-[#4F46E5] bg-[#EDE9FE]/50 dark:bg-indigo-950/50'
                  : done
                    ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                  done
                    ? 'bg-[#10B981] text-white'
                    : active
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : num}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-white truncate">
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Step 1 */}
      {step === 1 && (
        <section className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <label
              htmlFor="lost-description"
              className="block text-sm font-semibold text-[#0F172A] dark:text-white"
            >
              Tell us what you lost (English or Hinglish)
            </label>
            <textarea
              id="lost-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Example: "Mera kala Sony WH-1000XM4 headphone Central Library mein kal shaam kho gaya, left earcup par chhota scratch hai."'
              className="mt-2 w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-4 py-3 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Optional Reference Image Upload */}
          <div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Reference Photograph <span className="font-normal text-slate-500">(optional)</span>
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />

            {photo ? (
              <div className="mt-2 flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                <img
                  src={photo.dataUrl}
                  alt="Uploaded lost item preview"
                  className="h-20 w-24 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-semibold text-[#0F172A] dark:text-white">
                    {photoName || 'Uploaded photo'}
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    Compressed to {formatBytes(photo.compressedSize)} ({photo.width}×{photo.height})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="rounded-xl p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  aria-label="Remove uploaded photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 px-6 py-8 text-center transition-colors hover:border-[#4F46E5] hover:bg-[#EDE9FE]/20"
              >
                <ImagePlus className="h-7 w-7 text-[#4F46E5] dark:text-indigo-400" />
                <span className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-white">
                  Upload a similar photo or previous picture
                </span>
                <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  JPEG, PNG, or WebP — automatically compressed before saving
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                if (!title && description.trim()) {
                  setTitle(description.trim().slice(0, 60));
                }
                setStep(2);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Fill Manually Instead
            </button>

            <button
              type="button"
              disabled={aiBusy}
              onClick={handleAiAutofill}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {aiBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {aiBusy ? 'Analyzing…' : 'AI Autofill & Continue'}
            </button>
          </div>
        </section>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <section className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
          {aiMeta && (
            <div
              className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
                aiMeta.source === 'live'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  : 'bg-[#EDE9FE] dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200'
              }`}
            >
              {aiMeta.source === 'live'
                ? `Autofilled via live ${aiMeta.provider === 'gemini' ? 'Gemini' : 'Groq'} (${aiMeta.model}). Review and edit anything below.`
                : `Offline Sample AI filled these fields (${aiMeta.notice || 'no live API key configured'}). Please verify before saving.`}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="lost-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Item Name *
              </label>
              <input
                id="lost-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sony WH-1000XM4 Black Headphones"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="lost-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                id="lost-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lost-brand" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Brand
              </label>
              <input
                id="lost-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Sony, Casio, Hydro Flask"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="lost-color" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Primary Color
              </label>
              <select
                id="lost-color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm capitalize text-[#0F172A] dark:text-white"
              >
                {ITEM_COLORS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lost-location" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Last Seen Location
              </label>
              <select
                id="lost-location"
                value={location}
                onChange={(e) => setLocation(e.target.value as CampusLocation)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              >
                {CAMPUS_LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lost-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Date Lost
              </label>
              <input
                id="lost-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="lost-time" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Approximate Time
              </label>
              <input
                id="lost-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lost-features" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Unique Physical Features
              </label>
              <input
                id="lost-features"
                type="text"
                value={uniqueFeatures}
                onChange={(e) => setUniqueFeatures(e.target.value)}
                placeholder="Scratches, stickers, lanyard color, case material, engraved initials…"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lost-desc-edit" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Full Description
              </label>
              <textarea
                id="lost-desc-edit"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAndMatch}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {saving ? 'Saving & Scanning…' : 'Save & Find Matches'}
            </button>
          </div>
        </section>
      )}

      {/* Step 3 */}
      {step === 3 && savedItem && (
        <section className="mt-6 space-y-6">
          <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#10B981]" />
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  Report Saved ({savedItem.code})
                </h2>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                  <strong>{savedItem.title}</strong> is now live and indexed in IndexedDB. We scanned all found items for potential matches.
                </p>
              </div>
            </div>
            <Link
              to={`/matches?itemId=${encodeURIComponent(savedItem.id)}`}
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <GitCompareArrows className="h-4 w-4" />
              Open Full Comparison
            </Link>
          </div>

          <div>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Automatic Matching Results ({matchedPairs.length})
            </h3>
            {matchedPairs.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No strong found-item matches right now. You will see updates in your notifications and AI Matches tab when new found items are posted.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {matchedPairs.map(({ match, found }) => (
                  <div
                    key={match.id}
                    className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
                  >
                    <div className="aspect-[4/3] w-full sm:w-44 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                      <ItemMedia
                        src={found.imageUrl}
                        blob={found.imageBlob}
                        alt={found.title}
                        category={found.category}
                      />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#10B981]">
                          Found at {found.location} · {found.date}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#4F46E5] dark:text-indigo-400">
                          Similarity Score: {match.similarityScore}/100 ({match.band})
                        </span>
                      </div>
                      <h4 className="mt-1 text-base font-bold text-[#0F172A] dark:text-white">
                        {found.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {match.explanation}
                      </p>
                      <div className="mt-auto pt-3 flex flex-wrap gap-2">
                        <Link
                          to={`/matches?matchId=${encodeURIComponent(match.id)}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#EDE9FE]/60 dark:bg-indigo-950/60 px-3.5 py-2 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300"
                        >
                          Compare Side-by-Side
                        </Link>
                        {found.reporterId !== activeUser.id && (
                          <button
                            type="button"
                            onClick={() => setClaimTarget(found)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            Claim This Item
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/activity"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              View My Activity
            </Link>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setSavedItem(null);
                setMatchedPairs([]);
                setDescription('');
                setTitle('');
                setBrand('');
                setUniqueFeatures('');
                setPhoto(null);
                setAiMeta(null);
              }}
              className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Report Another Lost Item
            </button>
          </div>
        </section>
      )}

      <ClaimModal
        foundItem={claimTarget}
        lostItemId={savedItem?.id || null}
        onClose={() => setClaimTarget(null)}
      />
    </div>
  );
}
