import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from './cn';

interface StatTileProps {
  label: string;
  value: string;
  /** Percentage change vs. previous period. */
  delta?: number | null;
  deltaLabel?: string;
  /** When true, a decrease is good (e.g. expenses). */
  inverse?: boolean;
  hint?: ReactNode;
  badge?: ReactNode;
  tone?: 'default' | 'positive' | 'negative';
  emphasis?: boolean;
}

export function StatTile({ label, value, delta, deltaLabel, inverse, hint, badge, tone = 'default', emphasis }: StatTileProps) {
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta);
  const up = hasDelta && delta! > 0.05;
  const down = hasDelta && delta! < -0.05;
  const good = inverse ? down : up;
  const bad = inverse ? up : down;
  const DeltaIcon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5',
        emphasis ? 'on-dark border-carbon bg-carbon text-white' : 'border-line bg-white shadow-card',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-[13px] font-medium', emphasis ? 'text-white/70' : 'text-muted')}>{label}</p>
        {badge}
      </div>
      <p
        className={cn(
          'font-display tabular truncate text-2xl font-semibold tracking-tight sm:text-[28px]',
          tone === 'positive' && (emphasis ? 'text-positive-light' : 'text-positive'),
          tone === 'negative' && (emphasis ? 'text-[#ff8a8f]' : 'text-negative'),
        )}
      >
        {value}
      </p>
      <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
        {delta !== undefined && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-semibold',
              !hasDelta && (emphasis ? 'text-white/60' : 'text-muted'),
              hasDelta && good && (emphasis ? 'text-positive-light' : 'text-positive'),
              hasDelta && bad && (emphasis ? 'text-[#ff8a8f]' : 'text-negative'),
              hasDelta && !good && !bad && (emphasis ? 'text-white/70' : 'text-muted'),
            )}
          >
            {hasDelta && <DeltaIcon size={14} aria-hidden />}
            {hasDelta ? `${Math.abs(delta!).toFixed(1)}%` : deltaLabel}
          </span>
        )}
        {hint && <span className={emphasis ? 'text-white/60' : 'text-muted'}>{hint}</span>}
      </div>
    </div>
  );
}
