import { Languages } from 'lucide-react';
import { LANGUAGES, useI18n } from '../../i18n';
import { cn } from '../ui/cn';

export function LanguageToggle({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('app.language')}
      className={cn(
        'inline-flex items-center gap-1 rounded-xl p-1',
        tone === 'dark' ? 'bg-white/[0.06] ring-1 ring-white/10' : 'bg-white ring-1 ring-line',
      )}
    >
      <Languages size={15} aria-hidden className={cn('mx-1', tone === 'dark' ? 'text-white/50' : 'text-muted')} />
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          aria-label={l.label}
          onClick={() => setLang(l.code)}
          className={cn(
            'h-7 rounded-lg px-2.5 text-[12px] font-semibold transition-colors',
            lang === l.code
              ? tone === 'dark'
                ? 'bg-brand text-white'
                : 'bg-carbon text-white'
              : tone === 'dark'
                ? 'text-white/70 hover:text-white'
                : 'text-muted hover:text-carbon',
          )}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
