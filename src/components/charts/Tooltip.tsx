import type { TooltipProps } from 'recharts';

interface Props extends TooltipProps<number, string> {
  formatValue: (n: number) => string;
  formatLabel?: (label: string) => string;
}

export function ChartTooltip({ active, payload, label, formatValue, formatLabel }: Props) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="min-w-[160px] rounded-xl border border-line bg-white px-3 py-2.5 text-[12px] shadow-pop">
      <p className="mb-1.5 font-semibold text-carbon">{formatLabel ? formatLabel(String(label)) : label}</p>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={String(p.dataKey)} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="h-2 w-2 rounded-[2px]" style={{ background: (p.payload?.fill as string) || p.color }} aria-hidden />
              {p.name}
            </span>
            <span className="tabular font-semibold text-carbon">{formatValue(Number(p.value))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
