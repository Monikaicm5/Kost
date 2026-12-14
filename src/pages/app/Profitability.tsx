import { ArrowDown, ArrowUp, ArrowUpDown, ChartColumn, Lightbulb } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarList } from '../../components/charts/Charts';
import { ChartCard } from '../../components/charts/ChartCard';
import { ButtonLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge, EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { SearchInput, Select } from '../../components/ui/Form';
import { PageHeader } from '../../components/ui/PageHeader';
import { cn } from '../../components/ui/cn';
import { useMenuCosts, type CostedItem } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';
import type { MarginStatus } from '../../lib/finance';
import { MENU_CATEGORIES, type MenuCategory } from '../../lib/types';

type SortKey = 'name' | 'price' | 'ingredient' | 'direct' | 'contribution' | 'foodCost' | 'margin' | 'recommended' | 'units' | 'monthly';

const monthlyContribution = (c: CostedItem) => (c.item.monthlyUnits > 0 ? c.cost.contribution * c.item.monthlyUnits : null);

const SORTERS: Record<SortKey, (c: CostedItem) => number | string> = {
  name: (c) => c.item.name.toLowerCase(),
  price: (c) => c.item.sellingPrice,
  ingredient: (c) => c.cost.ingredientCostPerServing,
  direct: (c) => c.cost.totalDirectCostPerServing,
  contribution: (c) => c.cost.contribution,
  foodCost: (c) => c.cost.foodCostPct ?? -1,
  margin: (c) => c.cost.foodCostMargin ?? -1,
  recommended: (c) => c.cost.recommendedPrice ?? -1,
  units: (c) => c.item.monthlyUnits,
  monthly: (c) => monthlyContribution(c) ?? -Infinity,
};

const STATUS_FILTERS: MarginStatus[] = ['ok', 'near', 'over', 'negative'];

export default function Profitability() {
  const { t, fmt } = useI18n();
  const costed = useMenuCosts();
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'foodCost', dir: 'desc' });
  const [status, setStatus] = useState<'all' | MarginStatus>('all');
  const [category, setCategory] = useState<'all' | MenuCategory>('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = costed
      .filter((c) => status === 'all' || c.cost.status === status)
      .filter((c) => category === 'all' || c.item.category === category)
      .filter((c) => !q || c.item.name.toLowerCase().includes(q));
    const getter = SORTERS[sort.key];
    return [...list].sort((a, b) => {
      const va = getter(a);
      const vb = getter(b);
      const cmp = typeof va === 'string' ? va.localeCompare(String(vb)) : (va as number) - (vb as number);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [costed, sort, status, category, query]);

  const counts = useMemo(() => {
    const c: Record<MarginStatus, number> = { ok: 0, near: 0, over: 0, negative: 0, noPrice: 0 };
    for (const x of costed) c[x.cost.status]++;
    return c;
  }, [costed]);

  const withUnits = costed.filter((c) => c.item.monthlyUnits > 0);
  const chart = [...withUnits]
    .map((c) => ({ label: c.item.name, value: monthlyContribution(c) ?? 0 }))
    .sort((a, b) => b.value - a.value);

  const bestMargin = [...costed].filter((c) => c.cost.foodCostMargin !== null).sort((a, b) => (b.cost.foodCostMargin ?? 0) - (a.cost.foodCostMargin ?? 0))[0];
  const bestTotal = [...withUnits].sort((a, b) => (monthlyContribution(b) ?? 0) - (monthlyContribution(a) ?? 0))[0];

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }));

  const th = (k: SortKey, label: string, align: 'left' | 'right' = 'right') => {
    const active = sort.key === k;
    const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
    return (
      <th key={k} scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-3 py-3 font-medium', align === 'right' ? 'text-right' : 'text-left')}>
        <button
          type="button"
          onClick={() => toggleSort(k)}
          className={cn('inline-flex items-center gap-1 rounded hover:text-carbon', active && 'text-carbon', align === 'right' && 'flex-row-reverse')}
          aria-label={t('common.sortBy', { column: label })}
        >
          {label}
          <Icon size={12} aria-hidden className={active ? '' : 'opacity-40'} />
        </button>
      </th>
    );
  };

  if (costed.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('profitability.title')} description={t('profitability.subtitle')} />
        <Card>
          <EmptyState icon={ChartColumn} title={t('menu.empty')} description={t('menu.emptyHelp')} action={<ButtonLink to="/app/menu/new">{t('menu.add')}</ButtonLink>} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('profitability.title')} description={t('profitability.subtitle')} />

      <div className="flex flex-wrap gap-2" aria-live="polite">
        <StatusBadge status="over" label={t('profitability.summaryOver', { count: counts.over + counts.negative })} />
        <StatusBadge status="near" label={t('profitability.summaryNear', { count: counts.near })} />
        <StatusBadge status="ok" label={t('profitability.summaryOk', { count: counts.ok })} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput label={t('common.search')} placeholder={t('menu.searchPlaceholder')} value={query} onChange={(e) => setQuery(e.target.value)} className="lg:max-w-xs lg:flex-1" />
          <div role="group" aria-label={t('profitability.status')} className="flex flex-wrap gap-1">
            {(['all', ...STATUS_FILTERS] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={cn(
                  'h-8 rounded-lg border px-3 text-[12px] font-medium transition-colors',
                  status === s ? 'border-carbon bg-carbon text-white' : 'border-line-strong bg-white text-muted hover:text-carbon',
                )}
              >
                {s === 'all' ? t('profitability.allStatuses') : t(`status.${s}`)}
              </button>
            ))}
          </div>
          <Select aria-label={t('common.category')} value={category} onChange={(e) => setCategory(e.target.value as 'all' | MenuCategory)} className="lg:ml-auto lg:w-52">
            <option value="all">{t('menu.allCategories')}</option>
            {MENU_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t(`menuCategories.${c}`)}</option>
            ))}
          </Select>
        </div>
        {rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted">{t('common.noResults')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-sm">
              <thead>
                <tr className="border-b border-line text-[12px] text-muted">
                  {th('name', t('profitability.item'), 'left')}
                  {th('price', t('profitability.price'))}
                  {th('ingredient', t('profitability.ingredientCost'))}
                  {th('direct', t('profitability.directCost'))}
                  {th('contribution', t('profitability.contribution'))}
                  {th('foodCost', t('profitability.foodCostPct'))}
                  {th('margin', t('profitability.margin'))}
                  {th('recommended', t('profitability.recommended'))}
                  <th scope="col" className="px-3 py-3 text-left font-medium">{t('profitability.status')}</th>
                  {th('units', t('profitability.units'))}
                  {th('monthly', t('profitability.monthlyContribution'))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ item, cost }) => {
                  const monthly = monthlyContribution({ item, cost });
                  return (
                    <tr key={item.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                      <td className="min-w-[190px] px-3 py-3">
                        <Link to={`/app/menu/${item.id}`} className="font-medium hover:underline hover:decoration-lime hover:decoration-2 hover:underline-offset-4">
                          {item.name}
                        </Link>
                        <p className="text-[12px] text-muted">{t(`menuCategories.${item.category}`)}</p>
                      </td>
                      <td className="tabular px-3 py-3 text-right font-semibold">{fmt.money(item.sellingPrice)}</td>
                      <td className="tabular px-3 py-3 text-right">{fmt.money(cost.ingredientCostPerServing)}</td>
                      <td className="tabular px-3 py-3 text-right">{fmt.money(cost.totalDirectCostPerServing)}</td>
                      <td className={cn('tabular px-3 py-3 text-right font-semibold', cost.contribution < 0 && 'text-negative')}>{fmt.money(cost.contribution)}</td>
                      <td className="tabular px-3 py-3 text-right">
                        {cost.foodCostPct !== null ? fmt.pct(cost.foodCostPct) : '—'}
                        <span className="block text-[11px] text-muted">/ {fmt.pct(item.targetFoodCostPct)}</span>
                      </td>
                      <td className="tabular px-3 py-3 text-right">{cost.foodCostMargin !== null ? fmt.pct(cost.foodCostMargin) : '—'}</td>
                      <td className="tabular px-3 py-3 text-right">{cost.recommendedPrice !== null ? fmt.money(cost.recommendedPrice) : '—'}</td>
                      <td className="px-3 py-3"><StatusBadge status={cost.status} label={t(`status.${cost.status}`)} /></td>
                      <td className="tabular px-3 py-3 text-right">{item.monthlyUnits > 0 ? fmt.int(item.monthlyUnits) : '—'}</td>
                      <td className="tabular px-3 py-3 text-right font-semibold">{monthly !== null ? fmt.money(monthly) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={t('profitability.chartTitle')}
          description={t('profitability.chartNote')}
          empty={chart.length === 0}
          columns={[t('profitability.item'), t('profitability.monthlyContribution')]}
          rows={chart.map((c) => [c.label, fmt.money(c.value)])}
        >
          <BarList data={chart} name={t('profitability.monthlyContribution')} formatValue={fmt.moneyWhole} />
        </ChartCard>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime text-carbon" aria-hidden>
              <Lightbulb size={16} />
            </span>
            <h2 className="text-[15px] font-semibold">{t('profitability.insightTitle')}</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {!bestTotal || !bestMargin
              ? t('profitability.noUnits')
              : bestTotal.item.id === bestMargin.item.id
                ? t('profitability.insightSame', { item: bestTotal.item.name })
                : t('profitability.insightBody', {
                    marginItem: bestMargin.item.name,
                    margin: fmt.pct(bestMargin.cost.foodCostMargin ?? 0),
                    totalItem: bestTotal.item.name,
                    total: fmt.money(monthlyContribution(bestTotal) ?? 0),
                  })}
          </p>
          <Badge tone="info" className="mt-4">{t('common.estimate')}</Badge>
        </Card>
      </div>
    </div>
  );
}
