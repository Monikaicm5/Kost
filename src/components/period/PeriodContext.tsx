import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { presetRange, today, type DateRange, type PeriodPreset } from '../../lib/dates';

interface PeriodState {
  preset: PeriodPreset;
  range: DateRange;
  setPreset: (p: Exclude<PeriodPreset, 'custom'>) => void;
  setCustom: (r: DateRange) => void;
}

const PeriodContext = createContext<PeriodState | null>(null);

/** Shared date range so the selection follows the user between pages. */
export function PeriodProvider({ children }: { children: ReactNode }) {
  const [preset, setPresetState] = useState<PeriodPreset>('last30');
  const [custom, setCustomState] = useState<DateRange>(() => presetRange('last30'));

  const value = useMemo<PeriodState>(() => {
    const range = preset === 'custom' ? custom : presetRange(preset, today());
    return {
      preset,
      range,
      setPreset: (p) => setPresetState(p),
      setCustom: (r) => {
        setCustomState(r);
        setPresetState('custom');
      },
    };
  }, [preset, custom]);

  return <PeriodContext.Provider value={value}>{children}</PeriodContext.Provider>;
}

export function usePeriod(): PeriodState {
  const ctx = useContext(PeriodContext);
  if (!ctx) throw new Error('usePeriod must be used inside PeriodProvider');
  return ctx;
}
