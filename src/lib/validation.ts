// Small, dependency-free form validation helpers. Each returns an i18n error
// key (or null when valid) so messages are translated consistently.

import { isValidISODate, today } from './dates';

export type ErrorKey = string | null;

/** Parse a user-entered number, accepting "1,234.50" and "12.5". */
export function parseNumber(raw: string): number | null {
  const s = raw.trim().replace(/,/g, '');
  if (s === '' || !/^-?\d*\.?\d+$|^-?\d+\.?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

interface NumberRules {
  required?: boolean;
  min?: 'positive' | 'nonNegative';
  integer?: boolean;
  max?: number;
}

export function validateNumber(raw: string, rules: NumberRules = {}): ErrorKey {
  if (raw.trim() === '') return rules.required ? 'errors.required' : null;
  const n = parseNumber(raw);
  if (n === null) return 'errors.number';
  if (rules.min === 'positive' && n <= 0) return 'errors.positive';
  if (rules.min === 'nonNegative' && n < 0) return 'errors.nonNegative';
  if (rules.integer && !Number.isInteger(n)) return 'errors.integer';
  if (n > (rules.max ?? 10_000_000)) return 'errors.tooLarge';
  return null;
}

export function validatePercent(raw: string): ErrorKey {
  const n = parseNumber(raw);
  if (raw.trim() === '') return 'errors.required';
  if (n === null || n < 1 || n > 100) return 'errors.percent';
  return null;
}

export function validateText(raw: string, { required = false, max = 120 } = {}): ErrorKey {
  if (required && raw.trim() === '') return 'errors.required';
  if (raw.length > max) return 'errors.tooLong';
  return null;
}

export function validateDate(raw: string, { allowFuture = false } = {}): ErrorKey {
  if (!raw) return 'errors.required';
  if (!isValidISODate(raw)) return 'errors.date';
  if (!allowFuture && raw > today()) return 'errors.futureDate';
  return null;
}

export function hasErrors(errors: Record<string, ErrorKey>): boolean {
  return Object.values(errors).some(Boolean);
}
