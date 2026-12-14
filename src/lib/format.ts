import { parseISODate } from './dates';
import type { Language } from './types';

export function localeFor(lang: Language): string {
  return lang === 'es' ? 'es-US' : 'en-US';
}

export function makeFormatters(lang: Language, currency: string) {
  const locale = localeFor(lang);
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const moneyCompact = new Intl.NumberFormat(locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 });
  const moneyWhole = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const int = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' });
  const shortDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' });

  // Unit-precision money: cost per gram etc. needs more than 2 decimals.
  const moneyPrecise = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 4 });

  const fixNegZero = (n: number) => (Object.is(Math.round(n * 100) / 100, -0) ? 0 : n);

  return {
    money: (n: number) => money.format(fixNegZero(n)),
    moneyPrecise: (n: number) => moneyPrecise.format(fixNegZero(n)),
    moneyCompact: (n: number) => moneyCompact.format(n),
    moneyWhole: (n: number) => moneyWhole.format(n),
    number: (n: number) => num.format(n),
    int: (n: number) => int.format(n),
    /** n is already a percentage (e.g. 31.2 → "31.2%"). */
    pct: (n: number) => `${pct.format(fixNegZero(n))}%`,
    date: (iso: string) => dateFmt.format(parseISODate(iso)),
    shortDate: (iso: string) => shortDate.format(parseISODate(iso)),
    month: (iso: string) => monthFmt.format(parseISODate(iso)),
  };
}

export type Fmt = ReturnType<typeof makeFormatters>;
