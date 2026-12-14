// Dates are stored as local calendar dates in YYYY-MM-DD form. Comparing these
// strings lexicographically is the same as comparing the dates.

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISODate(s);
  return toISODate(d) === s;
}

export function addDays(s: string, days: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function today(): string {
  return toISODate(new Date());
}

/** Inclusive day count between two dates. */
export function daysBetween(start: string, end: string): number {
  const ms = parseISODate(end).getTime() - parseISODate(start).getTime();
  return Math.round(ms / 86_400_000) + 1;
}

export function startOfMonth(s: string): string {
  return s.slice(0, 8) + '01';
}

export function endOfMonth(s: string): string {
  const d = parseISODate(s);
  return toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function addMonths(s: string, months: number): string {
  const d = parseISODate(s);
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), lastDay));
  return toISODate(target);
}

export type PeriodPreset = 'today' | 'last7' | 'last30' | 'thisMonth' | 'lastMonth' | 'custom';

export interface DateRange {
  start: string;
  end: string;
}

export function presetRange(preset: Exclude<PeriodPreset, 'custom'>, ref: string = today()): DateRange {
  switch (preset) {
    case 'today':
      return { start: ref, end: ref };
    case 'last7':
      return { start: addDays(ref, -6), end: ref };
    case 'last30':
      return { start: addDays(ref, -29), end: ref };
    case 'thisMonth':
      return { start: startOfMonth(ref), end: ref };
    case 'lastMonth': {
      const prev = addMonths(startOfMonth(ref), -1);
      return { start: prev, end: endOfMonth(prev) };
    }
  }
}

/** The equally long period immediately before `range` — used for comparisons. */
export function previousRange(range: DateRange): DateRange {
  const len = daysBetween(range.start, range.end);
  const end = addDays(range.start, -1);
  return { start: addDays(end, -(len - 1)), end };
}

export type Granularity = 'day' | 'week' | 'month';

export function granularityFor(range: DateRange): Granularity {
  const days = daysBetween(range.start, range.end);
  if (days <= 14) return 'day';
  if (days <= 92) return 'week';
  return 'month';
}

/** Bucket key for a date: the day itself, the Monday of its week, or the first of its month. */
export function bucketKey(date: string, g: Granularity): string {
  if (g === 'day') return date;
  if (g === 'month') return startOfMonth(date);
  const d = parseISODate(date);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return toISODate(d);
}

/** All bucket keys covering the range, in order, so empty periods still show. */
export function bucketsInRange(range: DateRange, g: Granularity): string[] {
  const keys: string[] = [];
  let cursor = bucketKey(range.start, g);
  while (cursor <= range.end) {
    keys.push(cursor);
    cursor = g === 'day' ? addDays(cursor, 1) : g === 'week' ? addDays(cursor, 7) : addMonths(cursor, 1);
  }
  return keys;
}
