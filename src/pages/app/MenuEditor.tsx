import { ArrowLeft, CircleX, Info, OctagonAlert, Plus, SearchX, Trash2, TriangleAlert, Wheat } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink, IconButton } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/Confirm';
import { EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../components/ui/cn';
import { useI18n } from '../../i18n';
import { costMenuItem, indexIngredients, roundMoney } from '../../lib/finance';
import { newId } from '../../lib/id';
import { MENU_CATEGORIES, type MenuCategory, type MenuItem, type Unit } from '../../lib/types';
import { compatibleUnits } from '../../lib/units';
import { hasErrors, parseNumber, validateNumber, validatePercent, validateText, type ErrorKey } from '../../lib/validation';
import { deleteMenuItem, saveMenuItem } from '../../store/actions';
import { useAppState } from '../../store/store';

interface LineDraft {
  id: string;
  ingredientId: string;
  quantity: string;
  unit: Unit;
}

interface Draft {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  servings: string;
  packagingCost: string;
  otherDirectCost: string;
  sellingPrice: string;
  targetFoodCostPct: string;
  monthlyUnits: string;
  lines: LineDraft[];
}

function toDraft(m: MenuItem): Draft {
  return {
    id: m.id,
    name: m.name,
    category: m.category,
    description: m.description,
    servings: String(m.servings),
    packagingCost: String(m.packagingCost),
    otherDirectCost: String(m.otherDirectCost),
    sellingPrice: m.sellingPrice.toFixed(2),
    targetFoodCostPct: String(m.targetFoodCostPct),
    monthlyUnits: m.monthlyUnits ? String(m.monthlyUnits) : '',
    lines: m.lines.map((l) => ({ id: l.id, ingredientId: l.ingredientId, quantity: String(l.quantity), unit: l.unit })),
  };
}

const num = (s: string, fallback = 0) => parseNumber(s) ?? fallback;

function fromDraft(d: Draft): MenuItem {
  return {
    id: d.id,
    name: d.name,
    category: d.category,
    description: d.description,
    servings: Math.max(num(d.servings, 1), 0) || 1,
    packagingCost: Math.max(0, num(d.packagingCost)),
    otherDirectCost: Math.max(0, num(d.otherDirectCost)),
    sellingPrice: Math.max(0, num(d.sellingPrice)),
    targetFoodCostPct: num(d.targetFoodCostPct),
    monthlyUnits: Math.max(0, Math.round(num(d.monthlyUnits))),
    updatedAt: '',
    lines: d.lines
      .filter((l) => l.ingredientId)
      .map((l) => ({ id: l.id, ingredientId: l.ingredientId, quantity: Math.max(0, num(l.quantity)), unit: l.unit })),
  };
}

function Row({ label, value, strong, help }: { label: string; value: string; strong?: boolean; help?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className={cn('text-[13px]', strong ? 'font-semibold text-carbon' : 'text-muted')}>
        {label}
        {help && <span className="mt-0.5 block text-[11px] font-normal text-muted">{help}</span>}
      </dt>
      <dd className={cn('tabular text-right', strong ? 'text-base font-semibold' : 'text-sm')}>{value}</dd>
    </div>
  );
}

export default function MenuEditor() {
  const { id = 'new' } = useParams();
  const { t, fmt } = useI18n();
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const isNew = id === 'new';
  const existing = state.menuItems.find((m) => m.id === id);

  const [draft, setDraft] = useState<Draft>(() =>
    existing
      ? toDraft(existing)
      : {
          id: newId('menu'),
          name: '',
          category: 'mains',
          description: '',
          servings: '1',
          packagingCost: '0',
          otherDirectCost: '0',
          sellingPrice: '',
          targetFoodCostPct: String(state.settings.defaultTargetFoodCostPct),
          monthlyUnits: '',
          lines: [{ id: newId('l'), ingredientId: '', quantity: '', unit: 'oz' }],
        },
  );
  const [submitted, setSubmitted] = useState(false);

  const ingredientsById = useMemo(() => indexIngredients(state.ingredients), [state.ingredients]);
  const sortedIngredients = useMemo(() => [...state.ingredients].sort((a, b) => a.name.localeCompare(b.name)), [state.ingredients]);
  const preview = useMemo(() => fromDraft(draft), [draft]);
  const cost = useMemo(() => costMenuItem(preview, ingredientsById), [preview, ingredientsById]);

  if (!isNew && !existing) {
    return (
      <Card>
        <EmptyState icon={SearchX} title={t('menu.notFound')} action={<ButtonLink to="/app/menu">{t('common.back')}</ButtonLink>} />
      </Card>
    );
  }

  const errors: Record<string, ErrorKey> = {
    name: validateText(draft.name, { required: true, max: 80 }),
    description: validateText(draft.description, { max: 240 }),
    servings: validateNumber(draft.servings, { required: true, min: 'positive', max: 10_000 }),
    sellingPrice: validateNumber(draft.sellingPrice, { required: true, min: 'nonNegative', max: 100_000 }),
    packagingCost: validateNumber(draft.packagingCost, { min: 'nonNegative', max: 10_000 }),
    otherDirectCost: validateNumber(draft.otherDirectCost, { min: 'nonNegative', max: 10_000 }),
    targetFoodCostPct: validatePercent(draft.targetFoodCostPct),
    monthlyUnits: validateNumber(draft.monthlyUnits, { min: 'nonNegative', integer: true, max: 1_000_000 }),
    lines: draft.lines.filter((l) => l.ingredientId).length === 0 ? 'errors.recipeEmpty' : null,
  };
  draft.lines.forEach((l) => {
    errors[`line-${l.id}-ing`] = l.ingredientId ? null : 'errors.lineIngredient';
    errors[`line-${l.id}-qty`] = validateNumber(l.quantity, { required: true, min: 'positive', max: 100_000 });
  });
  const err = (k: string) => (submitted && errors[k] ? t(errors[k]!, { max: k === 'description' ? 240 : 80 }) : null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setLine = (lineId: string, patch: Partial<LineDraft>) =>
    setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)) }));

  const chooseIngredient = (lineId: string, ingredientId: string) => {
    const ing = ingredientsById.get(ingredientId);
    setLine(lineId, { ingredientId, unit: ing ? ing.unit : 'oz' });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors(errors)) {
      toast.error(t('errors.formInvalid'));
      return;
    }
    const saved = saveMenuItem(fromDraft(draft));
    toast.success(t('menu.saved', { name: saved.name }));
    if (isNew) navigate(`/app/menu/${saved.id}`, { replace: true });
  };

  const onDelete = async () => {
    if (!existing) return;
    const ok = await confirm({
      title: t('menu.deleteTitle', { name: existing.name }),
      message: t('menu.deleteBody'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;
    deleteMenuItem(existing.id);
    toast.success(t('menu.deleted', { name: existing.name }));
    navigate('/app/menu');
  };

  const price = preview.sellingPrice;
  const sliderMax = Math.max(20, Math.ceil(Math.max(price * 2, (cost.recommendedPrice ?? 0) * 1.5)));
  const target = preview.targetFoodCostPct;

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link to="/app/menu" className="mb-2 inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-carbon">
            <ArrowLeft size={14} aria-hidden /> {t('nav.menu')}
          </Link>
          <h1 className="text-[26px] font-bold sm:text-3xl">{isNew ? t('menu.newTitle') : draft.name || t('menu.editTitle')}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isNew && (
            <Button variant="secondary" icon={<Trash2 size={16} aria-hidden />} onClick={onDelete}>
              {t('common.delete')}
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate('/app/menu')}>
            {t('common.cancel')}
          </Button>
          <Button type="submit">{t('common.save')}</Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('menu.name')} error={err('name')} className="sm:col-span-2">
                <Input value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder={t('menu.namePlaceholder')} maxLength={80} />
              </Field>
              <Field label={t('common.category')}>
                <Select value={draft.category} onChange={(e) => set('category', e.target.value as MenuCategory)}>
                  {MENU_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t(`menuCategories.${c}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('menu.servings')} hint={t('menu.servingsHelp')} error={err('servings')}>
                <Input value={draft.servings} onChange={(e) => set('servings', e.target.value)} inputMode="decimal" />
              </Field>
              <Field label={t('menu.description')} optional={t('common.optional')} error={err('description')} className="sm:col-span-2">
                <Textarea value={draft.description} onChange={(e) => set('description', e.target.value)} maxLength={240} rows={2} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title={t('menu.recipe')} description={t('menu.recipeHelp')} />
            {state.ingredients.length === 0 ? (
              <EmptyState
                icon={Wheat}
                title={t('menu.noIngredients')}
                action={<ButtonLink to="/app/ingredients">{t('menu.goToIngredients')}</ButtonLink>}
              />
            ) : (
              <div className="p-5">
                {submitted && errors.lines && (
                  <p role="alert" className="mb-3 text-[13px] font-medium text-negative">
                    {t(errors.lines)}
                  </p>
                )}
                <div className="hidden grid-cols-[minmax(0,1fr)_96px_112px_88px_36px] gap-2 pb-2 text-[12px] font-medium text-muted md:grid">
                  <span>{t('menu.ingredient')}</span>
                  <span>{t('menu.quantity')}</span>
                  <span>{t('ingredients.unit')}</span>
                  <span className="text-right">{t('menu.lineCost')}</span>
                  <span />
                </div>
                <ul className="space-y-3 md:space-y-2">
                  {draft.lines.map((line, idx) => {
                    const ing = ingredientsById.get(line.ingredientId);
                    const lc = cost.lines.find((l) => l.lineId === line.id);
                    const units = ing ? compatibleUnits(ing.unit) : (['oz'] as Unit[]);
                    const ingErr = err(`line-${line.id}-ing`);
                    const qtyErr = err(`line-${line.id}-qty`);
                    const ingName = ing?.name ?? `#${idx + 1}`;
                    return (
                      <li key={line.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-xl border border-line p-3 md:grid-cols-[minmax(0,1fr)_96px_112px_88px_36px] md:items-start md:border-0 md:p-0">
                        <div className="col-span-3 md:col-span-1">
                          <label className="sr-only" htmlFor={`ing-${line.id}`}>{t('menu.ingredient')}</label>
                          <Select
                            id={`ing-${line.id}`}
                            value={line.ingredientId}
                            onChange={(e) => chooseIngredient(line.id, e.target.value)}
                            aria-invalid={!!ingErr || undefined}
                          >
                            <option value="">{t('menu.chooseIngredient')}</option>
                            {sortedIngredients.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name}
                              </option>
                            ))}
                          </Select>
                          {ingErr && <p className="mt-1 text-[12px] text-negative">{ingErr}</p>}
                          {lc?.issue && (
                            <p className="mt-1 text-[12px] font-medium text-negative">
                              {lc.issue === 'incompatibleUnit' ? t('menu.incompatible') : t('menu.missing')}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="sr-only" htmlFor={`qty-${line.id}`}>{t('menu.quantity')}</label>
                          <Input
                            id={`qty-${line.id}`}
                            value={line.quantity}
                            onChange={(e) => setLine(line.id, { quantity: e.target.value })}
                            inputMode="decimal"
                            placeholder="0"
                            aria-invalid={!!qtyErr || undefined}
                          />
                          {qtyErr && <p className="mt-1 text-[12px] text-negative">{qtyErr}</p>}
                        </div>
                        <div>
                          <label className="sr-only" htmlFor={`unit-${line.id}`}>{t('ingredients.unit')}</label>
                          <Select id={`unit-${line.id}`} value={line.unit} onChange={(e) => setLine(line.id, { unit: e.target.value as Unit })} disabled={!ing}>
                            {units.map((u) => (
                              <option key={u} value={u}>
                                {t(`units.${u}`)}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <p className="tabular col-span-2 flex h-10 items-center text-sm font-semibold md:col-span-1 md:justify-end">
                          {lc && !lc.issue ? fmt.money(lc.cost) : '—'}
                          {lc?.isPackaging && <span className="ml-1.5 text-[11px] font-normal text-muted">({t('menu.packaging')})</span>}
                        </p>
                        <div className="flex h-10 items-center justify-end">
                          <IconButton
                            label={t('menu.removeLine', { name: ingName })}
                            tone="danger"
                            onClick={() => setDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== line.id) }))}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  icon={<Plus size={14} aria-hidden />}
                  onClick={() => setDraft((d) => ({ ...d, lines: [...d.lines, { id: newId('l'), ingredientId: '', quantity: '', unit: 'oz' }] }))}
                >
                  {t('menu.addLine')}
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title={t('menu.costs')} />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label={t('menu.packagingCost')} error={err('packagingCost')}>
                <Input value={draft.packagingCost} onChange={(e) => set('packagingCost', e.target.value)} inputMode="decimal" prefix="$" />
              </Field>
              <Field label={t('menu.otherDirectCost')} hint={t('menu.otherDirectHelp')} error={err('otherDirectCost')}>
                <Input value={draft.otherDirectCost} onChange={(e) => set('otherDirectCost', e.target.value)} inputMode="decimal" prefix="$" />
              </Field>
              <Field label={t('menu.targetFoodCost')} error={err('targetFoodCostPct')}>
                <Input value={draft.targetFoodCostPct} onChange={(e) => set('targetFoodCostPct', e.target.value)} inputMode="decimal" suffix="%" />
              </Field>
              <Field label={t('menu.monthlyUnits')} hint={t('menu.monthlyUnitsHelp')} optional={t('common.optional')} error={err('monthlyUnits')}>
                <Input value={draft.monthlyUnits} onChange={(e) => set('monthlyUnits', e.target.value)} inputMode="numeric" />
              </Field>
            </div>
          </Card>
        </div>

        {/* Live cost panel */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <Card className="overflow-hidden">
            <div className="on-dark bg-carbon p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold">{t('menu.breakdown')}</h2>
                <StatusBadge status={cost.status} label={t(`status.${cost.status}`)} />
              </div>
              <Field label={<span className="text-white/80">{t('menu.sellingPrice')}</span>} error={err('sellingPrice')} className="mt-4">
                <Input
                  value={draft.sellingPrice}
                  onChange={(e) => set('sellingPrice', e.target.value)}
                  inputMode="decimal"
                  prefix="$"
                  className="h-12 text-lg font-semibold"
                />
              </Field>
              <input
                type="range"
                min={0}
                max={sliderMax}
                step={0.05}
                value={Math.min(price, sliderMax)}
                onChange={(e) => set('sellingPrice', Number(e.target.value).toFixed(2))}
                className="kosts-range mt-3"
                aria-label={t('menu.sellingPrice')}
              />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[12px] text-white/60">{t('menu.foodCostPct')}</p>
                  <p className={cn('font-display tabular text-2xl font-semibold', cost.status === 'over' || cost.status === 'negative' ? 'text-[#ff8a8f]' : 'text-positive-light')} aria-live="polite">
                    {cost.foodCostPct !== null ? fmt.pct(cost.foodCostPct) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-white/60">{t('menu.contribution')}</p>
                  <p className={cn('font-display tabular text-2xl font-semibold', cost.contribution < 0 ? 'text-[#ff8a8f]' : 'text-white')} aria-live="polite">
                    {fmt.money(cost.contribution)}
                  </p>
                </div>
              </div>
            </div>
            <dl className="divide-y divide-line px-5 py-2">
              <Row label={`${t('menu.ingredientCost')} (${t('menu.perServing')})`} value={fmt.money(cost.ingredientCostPerServing)} />
              <Row label={t('menu.packaging')} value={fmt.money(cost.packagingCostPerServing)} />
              <Row label={t('menu.otherDirect')} value={fmt.money(cost.otherDirectCostPerServing)} />
              <Row label={t('menu.totalDirect')} value={fmt.money(cost.totalDirectCostPerServing)} strong />
              <Row label={t('menu.contribution')} value={fmt.money(cost.contribution)} strong help={t('menu.contributionHelp')} />
              <Row label={t('menu.foodCostMargin')} value={cost.foodCostMargin !== null ? fmt.pct(cost.foodCostMargin) : '—'} />
              <Row
                label={t('menu.recommendedPrice')}
                value={cost.recommendedPrice !== null ? fmt.money(cost.recommendedPrice) : '—'}
                help={target > 0 ? t('menu.recommendedHelp', { target: fmt.pct(target) }) : undefined}
              />
            </dl>
            {cost.recommendedPrice !== null && cost.recommendedPrice > 0 && Math.abs(roundMoney(cost.recommendedPrice) - price) >= 0.01 && (
              <div className="px-5 pb-5">
                <Button variant="accent" size="sm" className="w-full" onClick={() => set('sellingPrice', roundMoney(cost.recommendedPrice!).toFixed(2))}>
                  {t('menu.useRecommended', { price: fmt.money(cost.recommendedPrice) })}
                </Button>
              </div>
            )}
          </Card>

          {(cost.status === 'over' || cost.status === 'near' || cost.status === 'negative') && (
            <div
              role="status"
              className={cn(
                'flex gap-3 rounded-2xl p-4 text-[13px] leading-relaxed',
                cost.status === 'near' ? 'bg-warning-soft text-warning' : 'bg-negative-soft text-negative',
              )}
            >
              {cost.status === 'negative' ? <CircleX size={18} className="shrink-0" aria-hidden /> : cost.status === 'over' ? <OctagonAlert size={18} className="shrink-0" aria-hidden /> : <TriangleAlert size={18} className="shrink-0" aria-hidden />}
              <p>
                {cost.status === 'negative'
                  ? t('menu.negativeWarning', { amount: fmt.money(Math.abs(cost.contribution)) })
                  : cost.status === 'over'
                    ? t('menu.overWarning', { pct: fmt.pct(cost.foodCostPct ?? 0), target: fmt.pct(target), price: fmt.money(cost.recommendedPrice ?? 0) })
                    : t('menu.nearWarning', { pct: fmt.pct(cost.foodCostPct ?? 0), target: fmt.pct(target) })}
              </p>
            </div>
          )}

          <p className="flex gap-2 text-[12px] leading-relaxed text-muted">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
            {t('menu.contributionHelp')}
          </p>
        </aside>
      </div>
    </form>
  );
}
