import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { ItemRecord } from '../lib/types';
import { ITEM_STATUS_LABELS } from '../lib/constants';
import { formatShortDate } from '../lib/api';
import { ItemMedia } from './ItemMedia';

interface ItemCardProps {
  item: ItemRecord;
}

export function getStatusTextClass(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'text-blue-800';
    case 'CLAIMED':
      return 'text-amber-700';
    case 'RETURNED':
      return 'text-emerald-700';
    case 'REJECTED':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
}

export function ItemCard({ item }: ItemCardProps) {
  const isLost = item.type === 'LOST';

  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
    >
      <ItemMedia
        imageUrl={item.imageUrl}
        title={item.title}
        category={item.category}
        color={item.color}
      />

      <div className="flex flex-1 flex-col p-5">
        {/* Unboxed metadata row with typographic separators */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium">
            <span className={isLost ? 'text-red-700' : 'text-emerald-700'}>
              {isLost ? 'Lost' : 'Found'}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className={getStatusTextClass(item.status)}>
              {ITEM_STATUS_LABELS[item.status] ?? item.status}
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {item.itemCode}
          </span>
        </div>

        <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-800 transition-colors line-clamp-1">
          {item.title}
        </h3>

        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
          {item.description}
        </p>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="truncate">
            <span>{item.location}</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-300">
              ·
            </span>
            <span>{item.category}</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-300">
              ·
            </span>
            <span className="tabular-nums">{formatShortDate(item.date)}</span>
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-800"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
