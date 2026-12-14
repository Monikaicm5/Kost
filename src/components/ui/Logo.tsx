import { cn } from './cn';

/** The "kosts." wordmark. The period is the brand's electric-lime accent. */
export function Logo({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <span
      className={cn(
        'font-display inline-flex items-baseline text-[22px] font-bold leading-none tracking-[-0.04em]',
        tone === 'light' ? 'text-white' : 'text-carbon',
        className,
      )}
      aria-label="KOSTS"
    >
      kosts
      <span
        aria-hidden
        className={cn(
          'ml-[0.06em] inline-block h-[0.26em] w-[0.26em] rounded-[2px] bg-lime',
          tone === 'dark' && 'ring-1 ring-carbon',
        )}
      />
    </span>
  );
}
