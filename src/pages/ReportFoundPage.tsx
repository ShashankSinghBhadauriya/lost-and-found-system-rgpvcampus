import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { db, generateNextCode } from '../lib/db';
import { analyzeImageApi } from '../lib/aiClient';
import { compressImageFile, formatBytes, type CompressedImageResult } from '../lib/imageUtils';
import { computeTopMatchesForItem } from '../lib/matchingEngine';
import {
  CAMPUS_LOCATIONS,
  CUSTODY_OPTIONS,
  ITEM_CATEGORIES,
  ITEM_COLORS,
  type CampusLocation,
  type ItemCategory,
} from '../lib/constants';
import type { AiCallMeta, ItemReport } from '../lib/types';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ReportFoundPage() {
  const { activeUser, items, recalculateAndRefresh, addNotification } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [photo, setPhoto] = useState<CompressedImageResult | null>(null);
  const [photoName, setPhotoName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiMeta, setAiMeta] = useState<AiCallMeta | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [brand, setBrand] = useState('');
  const [primaryColor, setPrimaryColor] = useState('black');
  const [secondaryColor, setSecondaryColor] = useState('');
  const [material, setMaterial] = useState('');
  const [visibleText, setVisibleText] = useState('');
  const [uniqueFeatures, setUniqueFeatures] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);

  const [location, setLocation] = useState<CampusLocation>('Central Library');
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState(nowTime());
  const [custody, setCustody] = useState<string>(CUSTODY_OPTIONS[0]);
  const [verificationPrompt, setVerificationPrompt] = useState('');
  const [privateVerification, setPrivateVerification] = useState('');

  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = async (file: File) => {
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
      setPhotoName(file.name);
      setAnalyzing(true);
      const res = await analyzeImageApi(compressed.dataUrl, compressed.mimeType, file.name);
      setAiMeta(res.meta);
      const d = res.data;
      if (d.item_name) setTitle(d.item_name);
      if (d.category && ITEM_CATEGORIES.includes(d.category as ItemCategory)) {
        setCategory(d.category as ItemCategory);
      }
      if (d.brand) setBrand(d.brand);
      if (d.primary_color) setPrimaryColor(d.primary_color.toLowerCase());
      if (d.secondary_color) setSecondaryColor(d.secondary_color.toLowerCase());
      if (d.material) setMaterial(d.material);
      if (d.visible_text) setVisibleText(d.visible_text);
      if (d.unique_features) setUniqueFeatures(d.unique_features);
      if (d.keywords?.length) setKeywords(d.keywords);

      notify(
        res.meta.source === 'live'
          ? `Photograph analyzed by Gemini (${res.meta.model}). Review the fields below.`
          : `Offline Sample AI filled sample attributes (${formatBytes(compressed.compressedSize)} compressed). Please edit manually if needed.`,
        res.meta.source === 'live' ? 'success' : 'info'
      );
    } catch {
      notify('Could not read that image. You can still enter the found item manually.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Please enter the item name before submitting.', 'error');
      return;
    }

    setSaving(true);
    try {
      const code = await generateNextCode('FOUND');
      const now = new Date().toISOString();
      const newReport: ItemReport = {
        id: `item-f-${Date.now()}`,
        code,
        type: 'FOUND',
        status: 'ACTIVE',
        title: title.trim(),
        description:
          description.trim() ||
          `Found ${primaryColor} ${brand ? `${brand} ` : ''}${title.trim()} near ${location}.`,
        category,
        brand: brand.trim(),
        primaryColor: primaryColor.trim() || 'black',
        secondaryColor: secondaryColor.trim(),
        material: material.trim(),
        visibleText: visibleText.trim(),
        uniqueFeatures: uniqueFeatures.trim(),
        keywords:
          keywords.length > 0
            ? keywords
            : title.toLowerCase().split(/\s+/).filter((w) => w.length >= 3),
        location,
        date,
        time,
        custody,
        verificationPrompt:
          verificationPrompt.trim() ||
          'Describe a unique detail, sticker, engraving, or content inside that only the owner would know.',
        privateVerification: privateVerification.trim(),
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

      // Notify matching lost-item owners
      const topMatches = computeTopMatchesForItem(newReport, [...items, newReport], 3);
      for (const m of topMatches.filter((pair) => pair.similarityScore >= 65)) {
        const lostItem = items.find((i) => i.id === m.lostItemId);
        if (lostItem && lostItem.reporterId !== activeUser.id) {
          await addNotification({
            userId: lostItem.reporterId,
            title: `Possible match found for ${lostItem.title}`,
            message: `A newly logged found item at ${location} scored ${m.similarityScore}/100 (${m.band}).`,
            link: `/matches?matchId=${encodeURIComponent(m.id)}`,
          });
        }
      }

      notify(
        `Found item ${code} logged! ${topMatches.length > 0 ? `Detected ${topMatches.length} potential lost-item match(es).` : ''}`,
        'success'
      );
      navigate('/activity?tab=my-found');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          Report a Found Item
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Upload a clear photograph so AI can pre-fill details, set campus custody, and keep one private clue hidden for safe ownership checks.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Drag-and-Drop Image Upload Card */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
              1. Photograph &amp; AI Inspection
            </h2>
            {aiMeta && (
              <span
                className={`text-xs font-semibold ${
                  aiMeta.source === 'live'
                    ? 'text-[#10B981]'
                    : 'text-[#4F46E5] dark:text-indigo-400'
                }`}
              >
                {aiMeta.source === 'live' ? `Live Gemini (${aiMeta.model})` : 'Offline Sample AI'}
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleInputChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`mt-3 rounded-2xl border-2 border-dashed p-6 transition-colors ${
              dragging
                ? 'border-[#4F46E5] bg-[#EDE9FE]/40 dark:bg-indigo-950/50'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
            }`}
          >
            {photo ? (
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="relative aspect-[4/3] w-full sm:w-56 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
                  <img
                    src={photo.dataUrl}
                    alt="Found item preview"
                    className="h-full w-full object-cover"
                  />
                  {analyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/60 text-white backdrop-blur-xs">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="text-xs font-semibold">Analyzing image…</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {photoName || 'Uploaded photo'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Compressed {formatBytes(photo.originalSize)} → {formatBytes(photo.compressedSize)} ({photo.width}×{photo.height} px)
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Replace Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setAiMeta(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE9FE] dark:bg-indigo-950 text-[#4F46E5] dark:text-indigo-300">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-white">
                  Drag &amp; drop a found item photo here
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Or click to select JPEG, PNG, or WebP. Manual entry is always available below.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Choose Photo &amp; Analyze
                </button>
              </div>
            )}
          </div>

          {aiMeta?.source === 'offline-demo' && (
            <p className="mt-3 rounded-xl bg-[#EDE9FE]/70 dark:bg-indigo-950/60 px-3.5 py-2 text-xs text-indigo-900 dark:text-indigo-200">
              {aiMeta.notice || 'Gemini API key not configured — showing clearly labeled Offline Sample AI attributes. Please edit fields to match your actual item.'}
            </p>
          )}
        </section>

        {/* Item Attributes & Custody */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
            2. Item Details &amp; Campus Custody
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="found-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Item Name *
              </label>
              <input
                id="found-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Black Leather Wallet, Blue Water Bottle"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="found-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                id="found-category"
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
              <label htmlFor="found-brand" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Brand (leave blank if unknown)
              </label>
              <input
                id="found-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="found-color" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Primary Color
              </label>
              <select
                id="found-color"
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
              <label htmlFor="found-location" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Found Location
              </label>
              <select
                id="found-location"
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
              <label htmlFor="found-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Date Found
              </label>
              <input
                id="found-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="found-time" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Time Found
              </label>
              <input
                id="found-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="found-custody" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Current Custody
              </label>
              <select
                id="found-custody"
                value={custody}
                onChange={(e) => setCustody(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              >
                {CUSTODY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="found-features" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Public Distinguishing Features
              </label>
              <input
                id="found-features"
                type="text"
                value={uniqueFeatures}
                onChange={(e) => setUniqueFeatures(e.target.value)}
                placeholder="Visible surface traits only (do NOT put the secret verification answer here)"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="found-description" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                id="found-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Where exactly you spotted the item and its general condition."
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* Private Ownership Verification */}
        <section className="rounded-3xl border border-indigo-200/80 dark:border-indigo-900/60 bg-[#EDE9FE]/30 dark:bg-indigo-950/25 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                3. Private Ownership Verification (Hidden from Public)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Never displayed on cards, search results, or match comparisons. Used solely to check incoming claims.
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <label htmlFor="found-prompt" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Question Shown to Claimants
              </label>
              <input
                id="found-prompt"
                type="text"
                value={verificationPrompt}
                onChange={(e) => setVerificationPrompt(e.target.value)}
                placeholder="e.g., What card or sticker is tucked inside the front sleeve?"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="found-secret" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Private Verification Answer (kept secret)
              </label>
              <input
                id="found-secret"
                type="text"
                value={privateVerification}
                onChange={(e) => setPrivateVerification(e.target.value)}
                placeholder="e.g., Green metro pass and initials 'AK' inside zipper"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link
            to="/"
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {saving ? 'Logging Found Item…' : 'Publish Found Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
