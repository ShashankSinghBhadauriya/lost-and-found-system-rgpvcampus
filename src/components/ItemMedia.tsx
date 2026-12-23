import { useEffect, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Droplets,
  KeyRound,
  Package,
  Shirt,
  Smartphone,
  Wallet,
  Watch,
} from 'lucide-react';
import type { ItemCategory } from '../lib/constants';

interface ItemMediaProps {
  src?: string | null;
  blob?: Blob | null;
  alt: string;
  category: ItemCategory | string;
  className?: string;
}

const CATEGORY_ICON_MAP = {
  Electronics: Smartphone,
  Bags: Backpack,
  'Wallets & IDs': Wallet,
  Keys: KeyRound,
  Bottles: Droplets,
  'Books & Stationery': BookOpen,
  'Clothing & Footwear': Shirt,
  Accessories: Watch,
  Other: Package,
} as const;

export function ItemMedia({ src, blob, alt, category, className = '' }: ItemMediaProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!blob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    setFailed(false);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = blobUrl || src || null;

  if (resolvedSrc && !failed) {
    return (
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const Icon = CATEGORY_ICON_MAP[category as keyof typeof CATEGORY_ICON_MAP] || Package;
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EDE9FE] via-slate-50 to-indigo-50 dark:from-slate-800 dark:via-slate-900 dark:to-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 ${className}`}
    >
      <Icon className="h-9 w-9 opacity-80" aria-hidden="true" />
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{category}</span>
    </div>
  );
}
