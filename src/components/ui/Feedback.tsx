import { CircleCheck, CircleMinus, CircleX, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MarginStatus } from '../../lib/finance';
import { cn } from './cn';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand ring-1 ring-brand/30">
        <Icon size={22} aria-hidden />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

type Tone = 'neutral' | 'positive' | 'negative' | 'warning' | 'info' | 'brand' | 'dark';
const TONES: Record<Tone, string> = {
  neutral: 'bg-carbon/[0.05] text-muted',
  positive: 'bg-positive-soft text-positive',
  negative: 'bg-negative-soft text-negative',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  brand: 'bg-brand text-white',
  dark: 'bg-carbon text-white',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS: Record<MarginStatus, { tone: Tone; icon: LucideIcon }> = {
  ok: { tone: 'positive', icon: CircleCheck },
  near: { tone: 'warning', icon: TriangleAlert },
  over: { tone: 'negative', icon: OctagonAlert },
  negative: { tone: 'negative', icon: CircleX },
  noPrice: { tone: 'neutral', icon: CircleMinus },
};

/** Margin status always pairs an icon with a text label — never color alone. */
export function StatusBadge({ status, label }: { status: MarginStatus; label: string }) {
  const { tone, icon: Icon } = STATUS[status];
  return (
    <Badge tone={tone}>
      <Icon size={12} aria-hidden />
      {label}
    </Badge>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-carbon/[0.06]', className)} />;
}

export function PageLoader({ label }: { label: string }) {
  return (
    <div className="space-y-6 p-1" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-8 w-56" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
