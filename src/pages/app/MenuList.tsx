import { ChefHat, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge, EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { SearchInput, Select } from '../../components/ui/Form';
import { PageHeader } from '../../components/ui/PageHeader';
import { cn } from '../../components/ui/cn';
import { useMenuCosts } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';
import { MENU_CATEGORIES, type MenuCategory } from '../../lib/types';

const BAR_COLORS: Record<string, string> = {
  ok: 'bg-positive',
  near: 'bg-[#e0a100]',
  over: 'bg-negative',
  negative: 'bg-negative',
  noPrice: 'bg-brand-gray',
};

export default function MenuList() {
  const { t, fmt } = useI18n();
  const costed = useMenuCosts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | MenuCategory>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return costed
      .filter(({ item }) => category === 'all' || item.category === category)
      .filter(({ item }) => !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q));
  }, [costed, query, category]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('menu.title')}
        description={t('menu.subtitle')}
        actions={
          <ButtonLink to="/app/menu/new" icon={<Plus size={16} aria-hidden />}>
            {t('menu.add')}
          </ButtonLink>
        }
      />

      {costed.length === 0 ? (
        <Card>
          <EmptyState
            icon={ChefHat}
            title={t('menu.empty')}
            description={t('menu.emptyHelp')}
            action={<ButtonLink to="/app/menu/new">{t('menu.add')}</ButtonLink>}
          />
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              label={t('common.search')}
              placeholder={t('menu.searchPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="sm:max-w-xs sm:flex-1"
            />
            <Select aria-label={t('common.category')} value={category} onChange={(e) => setCategory(e.target.value as 'all' | MenuCategory)} className="sm:w-56">
              <option value="all">{t('menu.allCategories')}</option>
              {MENU_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`menuCategories.${c}`)}
                </option>
              ))}
            </Select>
            <p className="text-[13px] text-muted sm:ml-auto">{t(filtered.length === 1 ? 'common.itemsOne' : 'common.items', { count: filtered.length })}</p>
          </div>

          {filtered.length === 0 ? (
            <Card className="p-10 text-center text-sm text-muted">{t('common.noResults')}</Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map(({ item, cost }) => {
                const pct = cost.foodCostPct;
                // Bar scale: 0–60% food cost, target marked.
                const scale = 60;
                return (
                  <li key={item.id}>
                    <Link
                      to={`/app/menu/${item.id}`}
                      className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-carbon/25 hover:shadow-pop"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Badge>{t(`menuCategories.${item.category}`)}</Badge>
                        <StatusBadge status={cost.status} label={t(`status.${cost.status}`)} />
                      </div>
                      <h2 className="mt-3 text-lg font-semibold leading-snug group-hover:underline group-hover:decoration-lime group-hover:decoration-2 group-hover:underline-offset-4">
                        {item.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-[13px] text-muted">{item.description}</p>
                      <div className="mt-auto pt-5">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-[12px] text-muted">{t('menu.price')}</p>
                            <p className="font-display tabular text-2xl font-semibold">{fmt.money(item.sellingPrice)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[12px] text-muted">{t('menu.contribution')}</p>
                            <p className={cn('tabular font-semibold', cost.contribution < 0 ? 'text-negative' : 'text-carbon')}>
                              {fmt.money(cost.contribution)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4">
                          <div className="mb-1 flex justify-between text-[12px]">
                            <span className="text-muted">{t('menu.foodCostPct')}</span>
                            <span className="tabular font-semibold">
                              {pct !== null ? fmt.pct(pct) : '—'} <span className="font-normal text-muted">/ {fmt.pct(item.targetFoodCostPct)}</span>
                            </span>
                          </div>
                          <div className="relative h-2 rounded-full bg-carbon/[0.06]" aria-hidden>
                            <div
                              className={cn('h-2 rounded-full', BAR_COLORS[cost.status])}
                              style={{ width: `${Math.min(100, ((pct ?? 0) / scale) * 100)}%` }}
                            />
                            <div
                              className="absolute -top-1 h-4 w-0.5 rounded bg-carbon"
                              style={{ left: `${Math.min(100, (item.targetFoodCostPct / scale) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
