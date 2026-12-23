import { Calendar, MapPin } from 'lucide-react';
import { ItemMedia } from './ItemMedia';
import type { ItemReport } from '../lib/types';

interface ItemCardProps {
  item: ItemReport;
  similarityScore?: number;
  onSelect: (item: ItemReport) => void;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function ItemCard({ item, similarityScore, onSelect }: ItemCardProps) {
  const isLost = item.type === 'LOST';
  const isRecovered = item.status === 'RECOVERED';

  return (
    <article
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${item.title}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 dark:hover:border-indigo-800/80 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#4F46E5]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <ItemMedia
          src={item.imageUrl}
          blob={item.imageBlob}
          alt={item.title}
          category={item.category}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm ${
            isRecovered
              ? 'bg-slate-800/90'
              : isLost
                ? 'bg-[#F97316]'
                : 'bg-[#10B981]'
          }`}
        >
          {isRecovered ? 'Recovered' : isLost ? 'Lost' : 'Found'}
        </span>
        {typeof similarityScore === 'number' && (
          <span className="absolute right-3 top-3 rounded-lg bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-white backdrop-blur-xs">
            {similarityScore}% Match
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate font-medium text-[#4F46E5] dark:text-indigo-400">
            {item.category}
          </span>
          <span className="font-mono text-[11px] tabular-nums shrink-0">{item.code}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#0F172A] dark:text-white group-hover:text-[#4F46E5] dark:group-hover:text-indigo-300 transition-colors">
          {item.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {item.description}
        </p>

        <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{item.location}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {formatShortDate(item.date)}
          </span>
        </div>
      </div>
    </article>
  );
}
