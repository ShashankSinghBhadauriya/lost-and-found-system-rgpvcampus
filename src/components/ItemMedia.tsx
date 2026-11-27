import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  FileText,
  KeyRound,
  Laptop,
  Package,
  PenTool,
  Shirt,
  Trophy,
  Watch,
} from 'lucide-react';
import type { ItemCategory } from '../lib/constants';

interface ItemMediaProps {
  imageUrl: string | null | undefined;
  title: string;
  category: ItemCategory | string;
  color?: string;
  className?: string;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Electronics':
      return Laptop;
    case 'Documents':
      return FileText;
    case 'Accessories':
      return Watch;
    case 'Clothing':
      return Shirt;
    case 'Books':
      return BookOpen;
    case 'Stationery':
      return PenTool;
    case 'Keys':
      return KeyRound;
    case 'Bags':
      return Backpack;
    case 'Sports':
      return Trophy;
    default:
      return Package;
  }
}

export function ItemMedia({
  imageUrl,
  title,
  category,
  color,
  className = 'aspect-[4/3]',
}: ItemMediaProps) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(category);

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-slate-100 px-6 text-center ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-3 text-xs font-medium text-slate-600">{category}</p>
      {color && <p className="mt-0.5 text-xs text-slate-400">{color}</p>}
    </div>
  );
}
