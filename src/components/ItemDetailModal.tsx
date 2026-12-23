import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  GitCompareArrows,
  MapPin,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ItemMedia } from './ItemMedia';
import type { ItemReport } from '../lib/types';

interface ItemDetailModalProps {
  item: ItemReport | null;
  onClose: () => void;
  onClaim?: (item: ItemReport) => void;
}

/**
 * Displays public report details.
 * Intentionally NEVER renders `item.privateVerification` so ownership checks stay safe.
 */
export function ItemDetailModal({ item, onClose, onClaim }: ItemDetailModalProps) {
  const { getUserById, activeUser } = useApp();

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const reporter = getUserById(item.reporterId);
  const isLost = item.type === 'LOST';
  const isRecovered = item.status === 'RECOVERED';
  const isOwner = item.reporterId === activeUser.id;
  const canClaim = !isLost && !isRecovered && !isOwner;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close item details"
          className="absolute right-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 shadow-sm hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Image Panel */}
        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-slate-100 dark:bg-slate-800">
          <ItemMedia
            src={item.imageUrl}
            blob={item.imageBlob}
            alt={item.title}
            category={item.category}
          />
          <span
            className={`absolute left-4 top-4 rounded-lg px-3 py-1 text-xs font-semibold text-white shadow-sm ${
              isRecovered ? 'bg-slate-800/90' : isLost ? 'bg-[#F97316]' : 'bg-[#10B981]'
            }`}
          >
            {isRecovered ? 'Recovered' : isLost ? 'Lost Item' : 'Found Item'}
          </span>
        </div>

        {/* Details Panel */}
        <div className="flex flex-col overflow-y-auto p-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[#4F46E5] dark:text-indigo-400">
              {item.category}
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums">{item.code}</span>
          </div>

          <h2
            id="item-detail-title"
            className="mt-2 text-xl font-bold leading-snug text-[#0F172A] dark:text-white pr-8"
          >
            {item.title}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {item.description}
          </p>

          {/* Key Metadata Grid */}
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 text-xs">
            <div>
              <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5" /> Location
              </dt>
              <dd className="mt-1 font-semibold text-[#0F172A] dark:text-white">
                {item.location}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5" /> Date
              </dt>
              <dd className="mt-1 font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {item.date}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" /> Time
              </dt>
              <dd className="mt-1 font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {item.time || 'Not listed'}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Tag className="h-3.5 w-3.5" /> Brand
              </dt>
              <dd className="mt-1 font-semibold text-[#0F172A] dark:text-white">
                {item.brand || 'Unbranded / Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Primary Color</dt>
              <dd className="mt-1 font-semibold capitalize text-[#0F172A] dark:text-white">
                {item.primaryColor || 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Material</dt>
              <dd className="mt-1 font-semibold capitalize text-[#0F172A] dark:text-white">
                {item.material || 'Not specified'}
              </dd>
            </div>
            {!isLost && item.custody && (
              <div className="col-span-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <dt className="text-slate-500 dark:text-slate-400">Current Custody</dt>
                <dd className="mt-1 font-semibold text-[#0F172A] dark:text-white">
                  {item.custody}
                </dd>
              </div>
            )}
          </dl>

          {item.uniqueFeatures && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Distinguishing Features
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.uniqueFeatures}
              </p>
            </div>
          )}

          {reporter && (
            <div className="mt-4 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold text-white"
                style={{ backgroundColor: reporter.avatarColor }}
              >
                {reporter.initials}
              </span>
              <span>
                Reported by <strong className="text-[#0F172A] dark:text-white">{reporter.name}</strong> ({reporter.branch})
              </span>
            </div>
          )}

          {!isLost && !isRecovered && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#EDE9FE]/70 dark:bg-indigo-950/50 p-3 text-xs text-indigo-900 dark:text-indigo-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
              <span>
                Private ownership verification clues are hidden publicly. You will answer a verification question before submitting a claim.
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            {!isRecovered && (
              <Link
                to={`/matches?itemId=${encodeURIComponent(item.id)}`}
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#EDE9FE]/60 dark:bg-indigo-950/50 px-4 py-2.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300 hover:bg-[#EDE9FE]"
              >
                <GitCompareArrows className="h-4 w-4" />
                View AI Matches
              </Link>
            )}
            {canClaim && onClaim && (
              <button
                type="button"
                onClick={() => onClaim(item)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                Claim This Item
              </button>
            )}
            {isOwner && (
              <Link
                to="/activity"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Manage in My Activity
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
