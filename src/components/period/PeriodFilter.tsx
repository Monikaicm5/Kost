import { CalendarDays } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { isValidISODate, type PeriodPreset } from '../../lib/dates';
import { cn } from '../ui/cn';
import { usePeriod } from './PeriodContext';

const PRESETS: PeriodPreset[] = ['today', 'last7', 'last30', 'thisMonth', 'lastMonth', 'custom'];

export function PeriodFilter() {
  const { t, fmt } = useI18n();
  const { preset, range, setPreset, setCustom } = usePeriod();
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const [showCustom, setShowCustom] = useState(preset === 'custom');

  useEffect(() => {
    setStart(range.start);
    setEnd(range.end);
  }, [range.start, range.end]);

  const invalid = isValidISODate(start) && isValidISODate(end) && start > end;

  const choose = (p: PeriodPreset) => {
    if (p === 'custom') {
      setShowCustom(true);
      setCustom({ start: range.start, end: range.end });
    } else {
      setShowCustom(false);
      setPreset(p);
    }
  };

  const applyCustom = (s: string, e: string) => {
    if (isValidISODate(s) && isValidISODate(e) && s <= e) setCustom({ start: s, end: e });
  };

  return (
    <div className="flex flex-col items-stretch gap-2 md:items-end">
      {/* Mobile: compact select */}
      <label className="relative md:hidden">
        <span className="sr-only">{t('period.label')}</span>
        <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <select
          value={preset}
          onChange={(e) => choose(e.target.value as PeriodPreset)}
          className="h-10 w-full appearance-none rounded-xl border border-line-strong bg-white pl-9 pr-3 text-sm font-medium"
        >
          {PRESETS.map((p) => (
            <option key={p} value={p}>
              {t(`period.${p}`)}
            </option>
          ))}
        </select>
      </label>
      {/* Desktop: segmented control */}
      <div role="group" aria-label={t('period.label')} className="hidden rounded-xl border border-line bg-white p-1 shadow-card md:inline-flex">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={preset === p}
            onClick={() => choose(p)}
            className={cn(
              'h-8 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
              preset === p ? 'bg-carbon text-white' : 'text-muted hover:bg-carbon/5 hover:text-carbon',
            )}
          >
            {t(`period.${p}`)}
          </button>
        ))}
      </div>
      {(showCustom || preset === 'custom') && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-[12px] font-medium text-muted">
            {t('period.from')}
            <input
              type="date"
              value={start}
              max={end}
              onChange={(e) => {
                setStart(e.target.value);
                applyCustom(e.target.value, end);
              }}
              className="mt-1 h-9 rounded-lg border border-line-strong bg-white px-2 text-sm text-carbon"
            />
          </label>
          <label className="flex flex-col text-[12px] font-medium text-muted">
            {t('period.to')}
            <input
              type="date"
              value={end}
              min={start}
              onChange={(e) => {
                setEnd(e.target.value);
                applyCustom(start, e.target.value);
              }}
              className="mt-1 h-9 rounded-lg border border-line-strong bg-white px-2 text-sm text-carbon"
            />
          </label>
          {invalid && (
            <p role="alert" className="w-full text-[12px] font-medium text-negative">
              {t('period.invalidRange')}
            </p>
          )}
        </div>
      )}
      <p className="text-[12px] text-muted tabular">
        {range.start === range.end ? fmt.date(range.start) : `${fmt.date(range.start)} – ${fmt.date(range.end)}`}
      </p>
    </div>
  );
}
