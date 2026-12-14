import { ArrowRight, CircleCheck, Info, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import type { Insight, InsightSeverity } from '../lib/insights';
import { Badge } from './ui/Feedback';
import { cn } from './ui/cn';

const SEVERITY: Record<InsightSeverity, { icon: LucideIcon; tone: 'negative' | 'warning' | 'info' | 'positive'; ring: string; iconBg: string }> = {
  critical: { icon: OctagonAlert, tone: 'negative', ring: 'border-l-negative', iconBg: 'bg-negative-soft text-negative' },
  warning: { icon: TriangleAlert, tone: 'warning', ring: 'border-l-[#e0a100]', iconBg: 'bg-warning-soft text-warning' },
  info: { icon: Info, tone: 'info', ring: 'border-l-info', iconBg: 'bg-info-soft text-info' },
  positive: { icon: CircleCheck, tone: 'positive', ring: 'border-l-positive', iconBg: 'bg-positive-soft text-positive' },
};

function pageKey(link?: string): string {
  if (!link) return 'overview';
  if (link.startsWith('/app/menu')) return 'menu';
  const seg = link.split('/')[2];
  return seg || 'overview';
}

export function InsightCard({ insight, compact = false }: { insight: Insight; compact?: boolean }) {
  const { t } = useI18n();
  const s = SEVERITY[insight.severity];
  const base = `insights.kinds.${insight.kind}`;
  const Icon = s.icon;
  return (
    <article className={cn('rounded-2xl border border-l-4 border-line bg-white p-4 shadow-card sm:p-5', s.ring)}>
      <div className="flex items-start gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', s.iconBg)} aria-hidden>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <Badge tone={s.tone}>{t(`severity.${insight.severity}`)}</Badge>
          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug">{t(`${base}.title`, insight.params)}</h3>
          {compact ? (
            <p className="mt-1 text-[13px] text-muted">{t(`${base}.what`, insight.params)}</p>
          ) : (
            <dl className="mt-3 grid gap-3 text-[13px] leading-relaxed md:grid-cols-3">
              <div>
                <dt className="font-semibold text-carbon">{t('insights.whatHappened')}</dt>
                <dd className="mt-0.5 text-muted">{t(`${base}.what`, insight.params)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-carbon">{t('insights.whyItMatters')}</dt>
                <dd className="mt-0.5 text-muted">{t(`${base}.why`, insight.params)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-carbon">{t('insights.whatToDo')}</dt>
                <dd className="mt-0.5 text-muted">{t(`${base}.action`, insight.params)}</dd>
              </div>
            </dl>
          )}
          {insight.link && (
            <Link
              to={insight.link}
              className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-carbon underline decoration-pink decoration-2 underline-offset-4 hover:decoration-carbon"
            >
              {t('insights.open', { page: t(`nav.${pageKey(insight.link)}`) })}
              <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
