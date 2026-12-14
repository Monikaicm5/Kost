import { useMemo } from 'react';
import { makeFormatters } from '../lib/format';
import type { Language } from '../lib/types';
import { updateSettings } from '../store/actions';
import { useAppState } from '../store/store';
import en, { type Dictionary } from './en';
import es from './es';

// To add a language: create a dictionary typed as `Dictionary`, register it
// here, and extend the `Language` type. TypeScript flags any missing keys.
export const DICTIONARIES: Record<Language, Dictionary> = { en, es };
export const LANGUAGES: { code: Language; label: string; short: string }[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export type Params = Record<string, string | number>;

function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

export function translate(lang: Language, key: string, params?: Params): string {
  const template = lookup(DICTIONARIES[lang], key) ?? lookup(en, key);
  if (template === undefined) {
    if (import.meta.env?.DEV) console.warn(`[i18n] Missing key: ${key}`);
    return key;
  }
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

export function useI18n() {
  const { settings } = useAppState();
  const lang = settings.language;
  return useMemo(() => {
    const fmt = makeFormatters(lang, settings.currency);
    return {
      lang,
      fmt,
      t: (key: string, params?: Params) => translate(lang, key, params),
      setLang: (l: Language) => {
        updateSettings({ language: l });
        document.documentElement.lang = l;
      },
    };
  }, [lang, settings.currency]);
}

export type T = ReturnType<typeof useI18n>['t'];
