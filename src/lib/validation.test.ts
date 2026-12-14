import { describe, expect, it } from 'vitest';
import { parseNumber, validateNumber, validatePercent } from './validation';

describe('validation', () => {
  it('parses numbers leniently but safely', () => {
    expect(parseNumber('1,234.50')).toBe(1234.5);
    expect(parseNumber('.5')).toBe(0.5);
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1e5')).toBeNull();
  });
  it('validates ranges', () => {
    expect(validateNumber('', { required: true })).toBe('errors.required');
    expect(validateNumber('-1', { min: 'nonNegative' })).toBe('errors.nonNegative');
    expect(validateNumber('0', { min: 'positive' })).toBe('errors.positive');
    expect(validateNumber('2.5', { integer: true })).toBe('errors.integer');
    expect(validateNumber('99999999999')).toBe('errors.tooLarge');
    expect(validatePercent('0')).toBe('errors.percent');
    expect(validatePercent('30')).toBeNull();
  });
});
