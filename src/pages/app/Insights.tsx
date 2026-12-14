import { Info, Lightbulb } from 'lucide-react';
import { InsightCard } from '../../components/InsightCard';
import { PeriodFilter } from '../../components/period/PeriodFilter';
import { usePeriod } from '../../components/period/PeriodContext';
import { Card } from '../../components/ui/Card';
import { EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { useInsights } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';

export default function Insights() {
  const { t } = useI18n();
  const { range } = usePeriod();
  const insights = useInsights(range);
  const count = (s: string) => insights.filter((i) => i.severity === s).length;

  return (
    <div className="space-y-6">
      <PageHeader title={t('insights.title')} description={t('insights.subtitle')} actions={<PeriodFilter />} />

      <p className="flex gap-2 rounded-xl border border-line bg-white px-4 py-3 text-[13px] text-muted">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        {t('insights.disclosure')}
      </p>

      {insights.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <p className="mr-2 text-sm font-semibold">{t('insights.count', { count: insights.length })}</p>
          {count('critical') > 0 && <StatusBadge status="negative" label={`${count('critical')} · ${t('severity.critical')}`} />}
          {count('warning') > 0 && <StatusBadge status="near" label={`${count('warning')} · ${t('severity.warning')}`} />}
          {count('positive') > 0 && <StatusBadge status="ok" label={`${count('positive')} · ${t('severity.positive')}`} />}
        </div>
      )}

      {insights.length === 0 ? (
        <Card>
          <EmptyState icon={Lightbulb} title={t('insights.none')} description={t('insights.noneHelp')} />
        </Card>
      ) : (
        <div className="space-y-3">
          {insights.map((i) => (
            <InsightCard key={i.id} insight={i} />
          ))}
        </div>
      )}
    </div>
  );
}
