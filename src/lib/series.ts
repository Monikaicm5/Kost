import { addMonths, bucketKey, bucketsInRange, endOfMonth, granularityFor, startOfMonth, type DateRange, type Granularity } from './dates';
import { inRange } from './finance';
import type { Expense, RevenueRecord } from './types';

export interface Bucket {
  key: string;
  revenue: number;
  expenses: number;
}

/** Revenue and expenses grouped by day, week or month across the range. */
export function revenueExpenseBuckets(
  revenue: RevenueRecord[],
  expenses: Expense[],
  range: DateRange,
): { granularity: Granularity; buckets: Bucket[] } {
  const g = granularityFor(range);
  const map = new Map<string, Bucket>(bucketsInRange(range, g).map((k) => [k, { key: k, revenue: 0, expenses: 0 }]));
  for (const r of revenue) {
    if (!inRange(r.date, range.start, range.end)) continue;
    const b = map.get(bucketKey(r.date, g));
    if (b) b.revenue += r.totalSales;
  }
  for (const e of expenses) {
    if (!inRange(e.date, range.start, range.end)) continue;
    const b = map.get(bucketKey(e.date, g));
    if (b) b.expenses += e.amount;
  }
  return { granularity: g, buckets: [...map.values()] };
}

/** Totals for the last `months` calendar months ending with the month of `ref`. */
export function monthlyTotals<T extends { date: string }>(
  rows: T[],
  value: (row: T) => number,
  ref: string,
  months = 6,
): { key: string; total: number; partial: boolean }[] {
  const out: { key: string; total: number; partial: boolean }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = addMonths(startOfMonth(ref), -i);
    const end = endOfMonth(start);
    const total = rows.filter((r) => r.date >= start && r.date <= end).reduce((s, r) => s + value(r), 0);
    out.push({ key: start, total, partial: i === 0 && ref < end });
  }
  return out;
}

/** Group, total and sort descending. */
export function totalsBy<T, K extends string>(rows: T[], key: (r: T) => K, value: (r: T) => number): { key: K; total: number }[] {
  const map = new Map<K, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + value(r));
  return [...map.entries()].map(([k, total]) => ({ key: k, total })).sort((a, b) => b.total - a.total);
}
