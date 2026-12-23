import { motion } from 'motion/react';
import type { MatchBand } from '../lib/types';

interface ScoreRingProps {
  score: number;
  band: MatchBand;
  size?: number;
}

export function ScoreRing({ score, band, size = 128 }: ScoreRingProps) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const targetOffset = circumference * (1 - clamped / 100);

  const strokeColor =
    clamped >= 85
      ? '#10B981'
      : clamped >= 70
        ? '#4F46E5'
        : clamped >= 50
          ? '#F97316'
          : '#64748B';

  const bandColor =
    clamped >= 85
      ? 'text-[#10B981]'
      : clamped >= 70
        ? 'text-[#4F46E5] dark:text-indigo-400'
        : clamped >= 50
          ? 'text-[#F97316]'
          : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Similarity Score ${clamped} out of 100, ${band}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-white leading-none">
            {clamped}
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            / 100
          </span>
        </div>
      </div>
      <span className="mt-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Similarity Score
      </span>
      <span className={`mt-0.5 text-sm font-semibold ${bandColor}`}>{band}</span>
    </div>
  );
}
