import { ArrowRight, Info } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarList, ColumnChart } from '../../components/charts/Charts';
import { ChartCard, Legend } from '../../components/charts/ChartCard';
import { bucketLabel } from '../../components/charts/labels';
import { VIZ } from '../../components/charts/theme';
import { InsightCard } from '../../components/InsightCard';
import { PeriodFilter } from '../../components/period/PeriodFilter';
import { usePeriod } from '../../components/period/PeriodContext';
import { ButtonLink } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge, StatusBadge } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatTile } from '../../components/ui/StatTile';
import { useInsights, useMenuCosts } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';
import { previousRange } from '../../lib/dates';
import { averageFoodCostPct, pctChange, summarize } from '../../lib/finance';
import { revenueExpenseBuckets, totalsBy } from '../../lib/series';
import { useAppState } from '../../store/store';

export default function Overview() {
  const { t, fmt } = useI18n();
  const state = useAppState();
  const { range } = usePeriod();
  const costed = useMenuCosts();
  const insights = useInsights(range);

  const current = useMemo(() => summarize(state.revenue, state.expenses, range.start, range.end), [state, range]);
  const previous = useMemo(() => {
    const p = previousRange(range);
    return summarize(state.revenue, state.expenses, p.start, p.end);
  }, [state, range]);
  const hasPrev = previous.revenueRecords + previous.expenseRecords > 0;
  const delta = (a: number, b: number) => (hasPrev ? pctChange(a, b) : null);

  const { granularity, buckets } = useMemo(() => revenueExpenseBuckets(state.revenue, state.expenses, range), [state, range]);
  const chartData = buckets.map((b) => ({ label: bucketLabel(b.key, granularity, fmt), key: b.key, revenue: b.revenue, expenses: b.expenses }));

  const expenseByCat = useMemo(() => {
    const rows = totalsBy(
      state.expenses.filter((e) => e.date >= range.start && e.date <= range.end),
      (e) => e.category,
      (e) => e.amount,
    );
    // Show the six largest named categories; fold the rest (and "other") into one row.
    const named = rows.filter((r) => r.key !== 'other');
    const top = named.slice(0, 6).map((r) => ({ label: t(`expenseCategories.${r.key}`), value: r.total }));
    const rest = named.slice(6).reduce((s, r) => s + r.total, 0) + (rows.find((r) => r.key === 'other')?.total ?? 0);
    if (rest > 0) top.push({ label: t('expenseCategories.other'), value: rest });
    return top;
  }, [state.expenses, range, t]);

  const ranked = costed
    .filter((c) => c.cost.foodCostMargin !== null)
    .sort((a, b) => (b.cost.foodCostMargin ?? 0) - (a.cost.foodCostMargin ?? 0));
  const highest = ranked.slice(0, 3);
  const lowest = ranked.slice(-3).reverse();
  const avgFood = averageFoodCostPct(costed.map((c) => c.cost));
  const pricedCount = costed.filter((c) => c.cost.foodCostPct !== null).length;

  const isLoss = current.operatingProfit < 0;
  const empty = current.revenueRecords + current.expenseRecords === 0;
  const recorded = <Badge>{t('common.recorded')}</Badge>;
  const deltaLabel = t('common.noComparison');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('overview.title')}
        description={t('overview.subtitle', { name: state.settings.restaurantName })}
        actions={<PeriodFilter />}
      />

      <section aria-label={t('overview.title')} className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        <StatTile label={t('overview.revenue')} value={fmt.money(current.revenue)} delta={delta(current.revenue, previous.revenue)} deltaLabel={deltaLabel} hint={t('common.vsPrevious')} badge={recorded} />
        <StatTile label={t('overview.expenses')} value={fmt.money(current.expenses)} delta={delta(current.expenses, previous.expenses)} deltaLabel={deltaLabel} inverse hint={t('common.vsPrevious')} badge={recorded} />
        <StatTile
          emphasis
          label={isLoss ? t('overview.loss') : t('overview.profit')}
          value={fmt.money(current.operatingProfit)}
          tone={isLoss ? 'negative' : 'positive'}
          hint={current.operatingMargin !== null ? `${t('overview.margin')}: ${fmt.pct(current.operatingMargin)}` : undefined}
          badge={<Badge tone="brand">{t('common.recorded')}</Badge>}
        />
        <StatTile
          label={t('overview.margin')}
          value={current.operatingMargin !== null ? fmt.pct(current.operatingMargin) : '—'}
          tone={current.operatingMargin !== null && current.operatingMargin < 0 ? 'negative' : 'default'}
          hint={hasPrev && previous.operatingMargin !== null ? `${fmt.pct(previous.operatingMargin)} · ${t('common.vsPrevious')}` : deltaLabel}
          badge={recorded}
        />
        <StatTile
          label={t('overview.aov')}
          value={current.averageOrderValue !== null ? fmt.money(current.averageOrderValue) : '—'}
          delta={hasPrev && current.averageOrderValue !== null && previous.averageOrderValue !== null ? pctChange(current.averageOrderValue, previous.averageOrderValue) : null}
          deltaLabel={deltaLabel}
          hint={t('overview.ordersHint', { orders: fmt.int(current.orders) })}
          badge={recorded}
        />
        <StatTile
          label={t('overview.avgFoodCost')}
          value={avgFood !== null ? fmt.pct(avgFood) : '—'}
          hint={t('overview.avgFoodCostHint', { count: pricedCount })}
          badge={<Badge tone="info">{t('common.estimate')}</Badge>}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={t('overview.revVsExp')}
          empty={empty}
          legend={<Legend items={[{ label: t('charts.revenue'), color: VIZ.revenue }, { label: t('charts.expenses'), color: VIZ.expenses }]} />}
          columns={[t('charts.period'), t('charts.revenue'), t('charts.expenses')]}
          rows={chartData.map((d) => [granularity === 'week' ? t('charts.weekOf', { date: d.label }) : d.label, fmt.money(d.revenue), fmt.money(d.expenses)])}
        >
          <ColumnChart
            data={chartData}
            series={[
              { key: 'revenue', name: t('charts.revenue'), color: VIZ.revenue },
              { key: 'expenses', name: t('charts.expenses'), color: VIZ.expenses },
            ]}
            formatValue={fmt.money}
            formatTick={fmt.moneyCompact}
            tooltipLabel={granularity === 'week' ? (l) => t('charts.weekOf', { date: l }) : undefined}
          />
        </ChartCard>

        <ChartCard
          title={t('overview.expenseBreakdown')}
          empty={expenseByCat.length === 0}
          columns={[t('common.category'), t('charts.amount')]}
          rows={expenseByCat.map((r) => [r.label, fmt.money(r.value)])}
        >
          <BarList data={expenseByCat} name={t('charts.expenses')} formatValue={fmt.moneyWhole} />
        </ChartCard>
      </div>

      {empty && (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-semibold">{t('overview.noData')}</p>
            <p className="text-sm text-muted">{t('overview.noDataHelp')}</p>
          </div>
          <ButtonLink to="/app/revenue" variant="accent">
            {t('overview.recordSales')}
          </ButtonLink>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('overview.marginLeaders')}
            action={
              <Link to="/app/profitability" className="text-[13px] font-semibold text-muted hover:text-carbon">
                {t('common.viewAll')}
              </Link>
            }
          />
          <div className="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-1">
            {[
              { title: t('overview.highest'), list: highest },
              { title: t('overview.lowest'), list: lowest },
            ].map((group) => (
              <div key={group.title}>
                <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-muted uppercase">{group.title}</h3>
                <ul className="divide-y divide-line">
                  {group.list.map(({ item, cost }) => (
                    <li key={item.id}>
                      <Link to={`/app/menu/${item.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{item.name}</span>
                          <StatusBadge status={cost.status} label={t(`status.${cost.status}`)} />
                        </span>
                        <span className="text-right">
                          <span className="tabular block text-sm font-semibold">{fmt.pct(cost.foodCostMargin ?? 0)}</span>
                          <span className="tabular block text-[12px] text-muted">{fmt.money(item.sellingPrice)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-3 xl:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">{t('overview.topInsights')}</h2>
            <Link to="/app/insights" className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-carbon">
              {t('common.viewAll')} <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          {insights.slice(0, 3).map((i) => (
            <InsightCard key={i.id} insight={i} compact />
          ))}
        </div>
      </div>

      <p className="flex gap-2 rounded-xl border border-line bg-white/60 p-4 text-[12px] leading-relaxed text-muted">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        {t('overview.basisNote')}
      </p>
    </div>
  );
}
