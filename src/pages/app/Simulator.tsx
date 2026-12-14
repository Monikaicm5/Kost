import { FlaskConical, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/Confirm';
import { Badge, EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { Field, Input, Select } from '../../components/ui/Form';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../components/ui/cn';
import { useMenuCosts } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';
import { NEAR_TARGET_BAND, roundMoney, safeDivide, type MarginStatus } from '../../lib/finance';
import { parseNumber } from '../../lib/validation';
import { setMenuItemPrice } from '../../store/actions';

interface Scenario {
  price: string;
  ingredientChange: string;
  directCosts: string;
  target: string;
  volume: string;
}

const clampNum = (s: string, min: number, max: number, fallback: number) => {
  const n = parseNumber(s);
  if (n === null) return fallback;
  return Math.min(max, Math.max(min, n));
};

function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  prefix,
  suffix,
  inputMode = 'decimal',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  inputMode?: 'decimal' | 'numeric';
}) {
  const n = parseNumber(value) ?? 0;
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <Field label={label} className="flex-1">
          <Input value={value} onChange={(e) => onChange(e.target.value)} inputMode={inputMode} prefix={prefix} suffix={suffix} />
        </Field>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, n))}
        onChange={(e) => onChange(e.target.value)}
        className="kosts-range"
        aria-label={label}
      />
      <div className="flex justify-between text-[11px] text-muted tabular">
        <span>{prefix}{min}{suffix}</span>
        <span>{prefix}{max}{suffix}</span>
      </div>
    </div>
  );
}

function statusFor(price: number, foodPct: number | null, contribution: number, target: number): MarginStatus {
  if (price <= 0) return 'noPrice';
  if (contribution < 0) return 'negative';
  if (foodPct !== null && foodPct > target) return 'over';
  if (foodPct !== null && foodPct >= target - NEAR_TARGET_BAND) return 'near';
  return 'ok';
}

export default function Simulator() {
  const { t, fmt } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const costed = useMenuCosts();
  const defaultId = (costed.find((c) => c.cost.status === 'over') ?? costed[0])?.item.id ?? '';
  const [selectedId, setSelectedId] = useState(defaultId);
  const selected = costed.find((c) => c.item.id === selectedId) ?? costed[0];

  const baseline = useMemo<Scenario | null>(() => {
    if (!selected) return null;
    const { item, cost } = selected;
    return {
      price: item.sellingPrice.toFixed(2),
      ingredientChange: '0',
      directCosts: (cost.packagingCostPerServing + cost.otherDirectCostPerServing).toFixed(2),
      target: String(item.targetFoodCostPct),
      volume: String(item.monthlyUnits || 0),
    };
  }, [selected]);

  const [scenario, setScenario] = useState<Scenario | null>(baseline);
  // Reset the scenario whenever another item is chosen (or its real data changes).
  useEffect(() => setScenario(baseline), [baseline]);

  if (!selected || !scenario || !baseline) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('simulator.title')} description={t('simulator.subtitle')} />
        <Card>
          <EmptyState icon={SlidersHorizontal} title={t('simulator.noItems')} action={<ButtonLink to="/app/menu/new">{t('menu.add')}</ButtonLink>} />
        </Card>
      </div>
    );
  }

  const { item, cost } = selected;
  const set = (k: keyof Scenario) => (v: string) => setScenario((s) => (s ? { ...s, [k]: v } : s));

  // Current (real) figures
  const p0 = item.sellingPrice;
  const i0 = cost.ingredientCostPerServing;
  const d0 = cost.packagingCostPerServing + cost.otherDirectCostPerServing;
  const fc0 = safeDivide(i0, p0);
  const c0 = p0 - i0 - d0;
  const u0 = item.monthlyUnits || 0;
  const m0 = c0 * u0;

  // Simulated figures
  // Untouched fields use the exact current values, not their rounded display text.
  const p1 = scenario.price === baseline.price ? p0 : clampNum(scenario.price, 0, 100_000, p0);
  const change = clampNum(scenario.ingredientChange, -90, 500, 0);
  const i1 = i0 * (1 + change / 100);
  const d1 = scenario.directCosts === baseline.directCosts ? d0 : clampNum(scenario.directCosts, 0, 10_000, d0);
  const target = clampNum(scenario.target, 1, 100, item.targetFoodCostPct);
  const u1 = Math.round(clampNum(scenario.volume, 0, 1_000_000, u0));
  const fc1 = safeDivide(i1, p1);
  const c1 = p1 - i1 - d1;
  const m1 = c1 * u1;
  const impact = m1 - m0;
  const recommended = i1 / (target / 100);
  const status1 = statusFor(p1, fc1 === null ? null : fc1 * 100, c1, target);
  const changed = JSON.stringify(scenario) !== JSON.stringify(baseline);
  const priceChanged = Math.abs(roundMoney(p1) - p0) >= 0.01 && p1 > 0;

  const money = (n: number) => fmt.money(n);
  const pct = (r: number | null) => (r === null ? '—' : fmt.pct(r * 100));
  const diffMoney = (a: number, b: number) => {
    const d = b - a;
    return { text: `${d > 0 ? '+' : ''}${fmt.money(d)}`, sign: Math.abs(d) < 0.005 ? 0 : Math.sign(d) };
  };

  const rows: { label: string; cur: string; sim: string; diff: { text: string; sign: number }; goodWhenUp: boolean }[] = [
    { label: t('simulator.price'), cur: money(p0), sim: money(p1), diff: diffMoney(p0, p1), goodWhenUp: true },
    { label: t('simulator.ingredientCost'), cur: money(i0), sim: money(i1), diff: diffMoney(i0, i1), goodWhenUp: false },
    {
      label: t('simulator.foodCostPct'),
      cur: pct(fc0),
      sim: pct(fc1),
      diff: fc0 !== null && fc1 !== null ? { text: `${fc1 - fc0 > 0 ? '+' : ''}${fmt.number((fc1 - fc0) * 100)} pts`, sign: Math.abs(fc1 - fc0) < 0.0005 ? 0 : Math.sign(fc1 - fc0) } : { text: '—', sign: 0 },
      goodWhenUp: false,
    },
    { label: t('simulator.contribution'), cur: money(c0), sim: money(c1), diff: diffMoney(c0, c1), goodWhenUp: true },
    { label: t('simulator.monthlyContribution'), cur: money(m0), sim: money(m1), diff: diffMoney(m0, m1), goodWhenUp: true },
  ];

  const apply = async () => {
    const ok = await confirm({
      title: t('simulator.applyTitle'),
      message: t('simulator.applyBody', { item: item.name, from: fmt.money(p0), to: fmt.money(p1) }),
      confirmLabel: t('simulator.apply', { price: fmt.money(p1) }),
      cancelLabel: t('common.cancel'),
      tone: 'primary',
    });
    if (!ok) return;
    setMenuItemPrice(item.id, p1);
    toast.success(t('simulator.applied', { item: item.name, price: fmt.money(p1) }));
  };

  const cell = (children: ReactNode, className?: string) => <td className={cn('tabular px-4 py-3 text-right', className)}>{children}</td>;

  return (
    <div className="space-y-6">
      <PageHeader title={t('simulator.title')} description={t('simulator.subtitle')} />

      <p role="note" className="flex items-center gap-2 rounded-xl bg-info-soft px-4 py-3 text-[13px] font-medium text-info">
        <FlaskConical size={16} aria-hidden />
        {t('simulator.banner')}
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <Card>
          <CardHeader title={t('simulator.scenario')} />
          <div className="space-y-5 p-5">
            <Field label={t('simulator.chooseItem')}>
              <Select value={item.id} onChange={(e) => setSelectedId(e.target.value)}>
                {costed.map((c) => (
                  <option key={c.item.id} value={c.item.id}>{c.item.name}</option>
                ))}
              </Select>
            </Field>
            <SliderField label={t('simulator.sellingPrice')} value={scenario.price} onChange={set('price')} min={0} max={Math.max(30, Math.ceil(p0 * 2))} step={0.05} prefix="$" />
            <SliderField label={t('simulator.ingredientChange')} value={scenario.ingredientChange} onChange={set('ingredientChange')} min={-50} max={100} step={1} suffix="%" />
            <Field label={t('simulator.directCosts')}>
              <Input value={scenario.directCosts} onChange={(e) => set('directCosts')(e.target.value)} inputMode="decimal" prefix="$" />
            </Field>
            <SliderField label={t('simulator.target')} value={scenario.target} onChange={set('target')} min={10} max={60} step={1} suffix="%" />
            <SliderField label={t('simulator.volume')} value={scenario.volume} onChange={set('volume')} min={0} max={Math.max(1000, u0 * 2)} step={10} inputMode="numeric" />
            <Button variant="secondary" className="w-full" icon={<RotateCcw size={16} aria-hidden />} onClick={() => setScenario(baseline)} disabled={!changed}>
              {t('simulator.resetScenario')}
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="on-dark rounded-2xl bg-carbon p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] text-white/70">{t('simulator.impact')}</p>
                <Badge tone="brand">{t('common.estimate')}</Badge>
              </div>
              <p
                className={cn('font-display tabular mt-2 text-4xl font-semibold', impact > 0.005 ? 'text-positive-light' : impact < -0.005 ? 'text-[#ff8a8f]' : 'text-white')}
                aria-live="polite"
              >
                {impact > 0.005 ? '+' : ''}
                {fmt.money(impact)}
                <span className="ml-1 text-base font-normal text-white/60">{t('common.perMonth')}</span>
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-white/60">{t('simulator.impactHelp', { units: fmt.int(u1) })}</p>
            </div>
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] text-muted">{t('simulator.foodCostPct')}</p>
                <StatusBadge status={status1} label={t(`status.${status1}`)} />
              </div>
              <p className="font-display tabular mt-2 text-4xl font-semibold" aria-live="polite">{pct(fc1)}</p>
              <p className="mt-2 text-[12px] text-muted">
                {t('simulator.recommended', { target: fmt.pct(target), price: fmt.money(recommended) })}
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader title={t('simulator.results')} description={!changed ? t('simulator.noChange') : undefined} />
            <div className="overflow-x-auto px-1 pb-2">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[12px] text-muted">
                    <th scope="col" className="px-4 py-3 text-left font-medium">{t('simulator.metric')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('simulator.current')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('simulator.simulated')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('simulator.difference')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const good = r.diff.sign !== 0 && (r.diff.sign > 0) === r.goodWhenUp;
                    const bad = r.diff.sign !== 0 && !good;
                    return (
                      <tr key={r.label} className="border-b border-line/70 last:border-0">
                        <th scope="row" className="px-4 py-3 text-left font-medium">{r.label}</th>
                        {cell(r.cur, 'text-muted')}
                        {cell(r.sim, 'font-semibold')}
                        {cell(r.diff.sign === 0 ? '—' : r.diff.text, cn('font-semibold', good && 'text-positive', bad && 'text-negative'))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button onClick={apply} disabled={!priceChanged}>
              {t('simulator.apply', { price: fmt.money(p1) })}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
