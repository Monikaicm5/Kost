import { describe, expect, it } from 'vitest';
import en from './en';
import es from './es';
import { translate } from './index';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'string' ? [`${prefix}${k}`] : keys(v as object, `${prefix}${k}.`),
  );
}

describe('translations', () => {
  it('Spanish has exactly the same keys as English', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
  it('placeholders match between languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of keys(en)) {
      expect(ph(translate('es', k)), k).toBe(ph(translate('en', k)));
    }
  });
  it('interpolates parameters', () => {
    expect(translate('en', 'ingredients.updated', { name: 'Chicken' })).toBe('Chicken updated.');
    expect(translate('es', 'ingredients.updated', { name: 'Pollo' })).toBe('Pollo actualizado.');
  });
});
