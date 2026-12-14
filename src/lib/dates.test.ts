import { describe, expect, it } from 'vitest';
import { bucketKey, bucketsInRange, daysBetween, isValidISODate, presetRange, previousRange } from './dates';

describe('date ranges', () => {
  const ref = '2026-03-15';
  it('builds presets', () => {
    expect(presetRange('today', ref)).toEqual({ start: ref, end: ref });
    expect(presetRange('last7', ref)).toEqual({ start: '2026-03-09', end: ref });
    expect(presetRange('last30', ref)).toEqual({ start: '2026-02-14', end: ref });
    expect(presetRange('thisMonth', ref)).toEqual({ start: '2026-03-01', end: ref });
    expect(presetRange('lastMonth', ref)).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(presetRange('lastMonth', '2026-01-10')).toEqual({ start: '2025-12-01', end: '2025-12-31' });
  });
  it('computes the comparison period', () => {
    expect(previousRange({ start: '2026-03-09', end: '2026-03-15' })).toEqual({ start: '2026-03-02', end: '2026-03-08' });
    expect(daysBetween('2026-03-01', '2026-03-31')).toBe(31);
  });
  it('buckets by week starting Monday', () => {
    expect(bucketKey('2026-03-15', 'week')).toBe('2026-03-09'); // Sunday → previous Monday
    expect(bucketsInRange({ start: '2026-01-15', end: '2026-03-02' }, 'month')).toEqual(['2026-01-01', '2026-02-01', '2026-03-01']);
  });
  it('validates dates', () => {
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2026-02-28')).toBe(true);
  });
});
