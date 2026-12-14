import { ArrowRight, History, Pencil, Plus, Trash2, Wheat } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { SimpleLine } from '../../components/charts/Charts';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/Confirm';
import { Badge, EmptyState } from '../../components/ui/Feedback';
import { Field, Input, SearchInput, Select } from '../../components/ui/Form';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../components/ui/cn';
import { useI18n } from '../../i18n';
import { costMenuItem, costPerBaseUnit, costPerUnit, indexIngredients, itemsUsingIngredient, pctChange } from '../../lib/finance';
import { INGREDIENT_CATEGORIES, type Ingredient, type IngredientCategory, type Unit } from '../../lib/types';
import { PURCHASE_UNITS, UNIT_DEFS } from '../../lib/units';
import { hasErrors, parseNumber, validateNumber, validateText } from '../../lib/validation';
import { addIngredient, deleteIngredient, updateIngredient, type IngredientInput } from '../../store/actions';
import { useAppState } from '../../store/store';

interface FormState {
  name: string;
  category: IngredientCategory;
  supplier: string;
  purchasePrice: string;
  purchaseQuantity: string;
  unit: Unit;
}

const emptyForm: FormState = { name: '', category: 'meat', supplier: '', purchasePrice: '', purchaseQuantity: '', unit: 'lb' };

function toForm(i: Ingredient): FormState {
  return {
    name: i.name,
    category: i.category,
    supplier: i.supplier,
    purchasePrice: String(i.purchasePrice),
    purchaseQuantity: String(i.purchaseQuantity),
    unit: i.unit,
  };
}

function IngredientFormModal({ editing, onClose }: { editing: Ingredient | 'new' | null; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const toast = useToast();
  const state = useAppState();
  const isNew = editing === 'new';
  const original = editing && editing !== 'new' ? editing : null;
  const [form, setForm] = useState<FormState>(original ? toForm(original) : emptyForm);
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    name: validateText(form.name, { required: true, max: 80 }),
    supplier: validateText(form.supplier, { max: 80 }),
    purchasePrice: validateNumber(form.purchasePrice, { required: true, min: 'nonNegative', max: 1_000_000 }),
    purchaseQuantity: validateNumber(form.purchaseQuantity, { required: true, min: 'positive', max: 1_000_000 }),
  };
  const err = (k: keyof typeof errors) => (submitted && errors[k] ? t(errors[k]!, { max: 80 }) : null);

  const price = parseNumber(form.purchasePrice);
  const qty = parseNumber(form.purchaseQuantity);
  const validTerms = price !== null && qty !== null && qty > 0 && price >= 0;
  const previewCost = validTerms ? costPerUnit({ purchasePrice: price!, purchaseQuantity: qty! }) : null;

  // Live impact of this price change on every recipe that uses the ingredient.
  const impact = useMemo(() => {
    if (!original || !validTerms) return [];
    const affected = itemsUsingIngredient(original.id, state.menuItems);
    const before = indexIngredients(state.ingredients);
    const after = indexIngredients(
      state.ingredients.map((i) => (i.id === original.id ? { ...i, purchasePrice: price!, purchaseQuantity: qty!, unit: form.unit } : i)),
    );
    return affected.map((m) => ({ item: m, before: costMenuItem(m, before), after: costMenuItem(m, after) }));
  }, [original, validTerms, price, qty, form.unit, state]);

  const unitLocked = original ? itemsUsingIngredient(original.id, state.menuItems).length > 0 : false;
  const unitOptions = unitLocked && original ? PURCHASE_UNITS.filter((u) => UNIT_DEFS[u].dimension === UNIT_DEFS[original.unit].dimension) : PURCHASE_UNITS;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors(errors)) {
      toast.error(t('errors.formInvalid'));
      return;
    }
    const input: IngredientInput = {
      name: form.name,
      category: form.category,
      supplier: form.supplier,
      purchasePrice: price!,
      purchaseQuantity: qty!,
      unit: form.unit,
    };
    if (isNew) {
      addIngredient(input);
      toast.success(t('ingredients.added', { name: input.name.trim() }));
    } else if (original) {
      updateIngredient(original.id, input);
      const changed = impact.filter((x) => Math.abs(x.after.ingredientCostPerServing - x.before.ingredientCostPerServing) > 1e-9).length;
      toast.success(
        changed > 0
          ? t('ingredients.updatedWithImpact', { name: input.name.trim(), count: changed })
          : t('ingredients.updated', { name: input.name.trim() }),
      );
    }
    onClose();
  };

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal
      open={!!editing}
      onClose={onClose}
      title={isNew ? t('ingredients.add') : t('ingredients.edit')}
      closeLabel={t('common.close')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="ingredient-form">
            {isNew ? t('ingredients.add') : t('common.saveChanges')}
          </Button>
        </>
      }
    >
      <form id="ingredient-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label={t('ingredients.name')} error={err('name')} className="sm:col-span-2">
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('ingredients.namePlaceholder')} maxLength={80} autoComplete="off" data-autofocus />
        </Field>
        <Field label={t('common.category')}>
          <Select value={form.category} onChange={(e) => set('category', e.target.value as IngredientCategory)}>
            {INGREDIENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`ingredientCategories.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('ingredients.supplier')} optional={t('common.optional')} error={err('supplier')}>
          <Input value={form.supplier} onChange={(e) => set('supplier', e.target.value)} placeholder={t('ingredients.supplierPlaceholder')} maxLength={80} />
        </Field>
        <Field label={t('ingredients.purchasePrice')} error={err('purchasePrice')}>
          <Input value={form.purchasePrice} onChange={(e) => set('purchasePrice', e.target.value)} inputMode="decimal" prefix="$" placeholder="45.00" />
        </Field>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field label={t('ingredients.purchaseQuantity')} error={err('purchaseQuantity')}>
            <Input value={form.purchaseQuantity} onChange={(e) => set('purchaseQuantity', e.target.value)} inputMode="decimal" placeholder="20" />
          </Field>
          <Field label={t('ingredients.unit')}>
            <Select value={form.unit} onChange={(e) => set('unit', e.target.value as Unit)} className="w-[132px]">
              {unitOptions.map((u) => (
                <option key={u} value={u}>
                  {t(`unitNames.${u}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium ring-1 ring-brand/30 sm:col-span-2" aria-live="polite">
          {previewCost !== null
            ? t('ingredients.preview', { cost: fmt.moneyPrecise(previewCost), unit: t(`units.${form.unit}`) })
            : `${t('ingredients.costPerUnit')}: —`}
        </div>

        {impact.length > 0 && (
          <div className="sm:col-span-2">
            <h3 className="text-sm font-semibold">{t('ingredients.impactTitle')}</h3>
            <p className="text-[12px] text-muted">{t('ingredients.impactHelp')}</p>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line" aria-live="polite">
              {impact.map(({ item, before, after }) => {
                const up = (after.foodCostPct ?? 0) > (before.foodCostPct ?? 0) + 0.05;
                const down = (after.foodCostPct ?? 0) < (before.foodCostPct ?? 0) - 0.05;
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                    <span className="truncate">{item.name}</span>
                    <span className="tabular flex shrink-0 items-center gap-1.5">
                      <span className="text-muted">{before.foodCostPct !== null ? fmt.pct(before.foodCostPct) : '—'}</span>
                      <ArrowRight size={12} aria-hidden className="text-muted" />
                      <span className={cn('font-semibold', up && 'text-negative', down && 'text-positive')}>
                        {after.foodCostPct !== null ? fmt.pct(after.foodCostPct) : '—'}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </form>
    </Modal>
  );
}

function HistoryModal({ ingredient, onClose }: { ingredient: Ingredient | null; onClose: () => void }) {
  const { t, fmt } = useI18n();
  if (!ingredient) return null;
  const unit = ingredient.unit;
  const per = (p: Ingredient['priceHistory'][number]) => costPerBaseUnit(p) * UNIT_DEFS[unit].toBase;
  const points = ingredient.priceHistory;
  return (
    <Modal open onClose={onClose} title={t('ingredients.historyFor', { name: ingredient.name })} closeLabel={t('common.close')} size="lg">
      {points.length > 1 && (
        <SimpleLine
          data={points.map((p) => ({ label: fmt.shortDate(p.date), value: per(p) }))}
          name={`${t('ingredients.costPerUnit')} (${t(`units.${unit}`)})`}
          formatValue={fmt.moneyPrecise}
          formatTick={fmt.money}
        />
      )}
      {points.length <= 1 && <p className="mb-4 text-sm text-muted">{t('ingredients.historyEmpty')}</p>}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th scope="col" className="py-2 font-medium">{t('common.date')}</th>
              <th scope="col" className="py-2 text-right font-medium">{t('ingredients.purchase')}</th>
              <th scope="col" className="py-2 text-right font-medium">{t('ingredients.costPerUnit')}</th>
              <th scope="col" className="py-2 text-right font-medium">{t('ingredients.change')}</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((p, i, arr) => {
              const prev = arr[i + 1];
              const change = prev ? pctChange(per(p), per(prev)) : null;
              return (
                <tr key={p.date + i} className="border-b border-line/60 last:border-0">
                  <td className="py-2">{fmt.date(p.date)}</td>
                  <td className="tabular py-2 text-right">
                    {fmt.money(p.purchasePrice)} / {fmt.number(p.purchaseQuantity)} {t(`units.${p.unit}`)}
                  </td>
                  <td className="tabular py-2 text-right font-medium">
                    {fmt.moneyPrecise(per(p))} / {t(`units.${unit}`)}
                  </td>
                  <td className={cn('tabular py-2 text-right font-semibold', change !== null && change > 0 && 'text-negative', change !== null && change < 0 && 'text-positive')}>
                    {change === null ? '—' : `${change > 0 ? '+' : ''}${fmt.pct(change)}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

export default function Ingredients() {
  const { t, fmt } = useI18n();
  const { ingredients, menuItems } = useAppState();
  const toast = useToast();
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | IngredientCategory>('all');
  const [editing, setEditing] = useState<Ingredient | 'new' | null>(null);
  const [historyFor, setHistoryFor] = useState<Ingredient | null>(null);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of menuItems) for (const id of new Set(item.lines.map((l) => l.ingredientId))) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  }, [menuItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ingredients
      .filter((i) => category === 'all' || i.category === category)
      .filter((i) => !q || i.name.toLowerCase().includes(q) || i.supplier.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, query, category]);

  const onDelete = async (ing: Ingredient) => {
    const users = itemsUsingIngredient(ing.id, menuItems);
    if (users.length > 0) {
      toast.error(t('ingredients.cannotDelete', { name: ing.name, items: users.map((u) => u.name).join(', ') }));
      return;
    }
    const ok = await confirm({
      title: t('ingredients.deleteTitle', { name: ing.name }),
      message: t('ingredients.deleteBody'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;
    const res = deleteIngredient(ing.id);
    if (res.ok) toast.success(t('ingredients.deleted', { name: ing.name }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('ingredients.title')}
        description={t('ingredients.subtitle')}
        actions={
          <Button icon={<Plus size={16} aria-hidden />} onClick={() => setEditing('new')}>
            {t('ingredients.add')}
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput
            label={t('common.search')}
            placeholder={t('ingredients.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="sm:max-w-xs sm:flex-1"
          />
          <Select
            aria-label={t('common.category')}
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | IngredientCategory)}
            className="sm:w-56"
          >
            <option value="all">{t('ingredients.allCategories')}</option>
            {INGREDIENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`ingredientCategories.${c}`)}
              </option>
            ))}
          </Select>
          <p className="text-[13px] text-muted sm:ml-auto">{t('ingredients.count', { count: filtered.length })}</p>
        </div>

        {ingredients.length === 0 ? (
          <EmptyState
            icon={Wheat}
            title={t('ingredients.empty')}
            description={t('ingredients.emptyHelp')}
            action={<Button onClick={() => setEditing('new')}>{t('ingredients.add')}</Button>}
          />
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">
            {t('common.noResults')}{' '}
            <button type="button" className="font-semibold text-carbon underline" onClick={() => { setQuery(''); setCategory('all'); }}>
              {t('common.clearFilters')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">{t('ingredients.name')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('common.category')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t('ingredients.purchase')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t('ingredients.costPerUnit')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('ingredients.usedIn')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('ingredients.lastUpdated')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium"><span className="sr-only">{t('common.actions')}</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ing) => {
                  const h = ing.priceHistory;
                  const change = h.length > 1 ? pctChange(costPerBaseUnit(h[h.length - 1]), costPerBaseUnit(h[h.length - 2])) : null;
                  const used = usage.get(ing.id) ?? 0;
                  return (
                    <tr key={ing.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                      <td className="px-4 py-3">
                        <p className="font-medium">{ing.name}</p>
                        {ing.supplier && <p className="text-[12px] text-muted">{ing.supplier}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{t(`ingredientCategories.${ing.category}`)}</Badge>
                      </td>
                      <td className="tabular px-4 py-3 text-right whitespace-nowrap">
                        {fmt.money(ing.purchasePrice)} / {fmt.number(ing.purchaseQuantity)} {t(`units.${ing.unit}`)}
                      </td>
                      <td className="tabular px-4 py-3 text-right whitespace-nowrap">
                        <span className="font-semibold">{fmt.moneyPrecise(costPerUnit(ing))}</span>
                        <span className="text-muted"> / {t(`units.${ing.unit}`)}</span>
                        {change !== null && Math.abs(change) >= 0.05 && (
                          <span className={cn('ml-2 text-[12px] font-semibold', change > 0 ? 'text-negative' : 'text-positive')}>
                            {change > 0 ? '▲' : '▼'} {fmt.pct(Math.abs(change))}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-muted">
                        {used > 0 ? t(used === 1 ? 'ingredients.usedInCountOne' : 'ingredients.usedInCount', { count: used }) : t('ingredients.notUsed')}
                      </td>
                      <td className="px-4 py-3 text-[13px] whitespace-nowrap text-muted">{fmt.date(ing.updatedAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-0.5">
                          <IconButton label={`${t('ingredients.history')}: ${ing.name}`} onClick={() => setHistoryFor(ing)}>
                            <History size={16} />
                          </IconButton>
                          <IconButton label={`${t('common.edit')}: ${ing.name}`} onClick={() => setEditing(ing)}>
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton label={`${t('common.delete')}: ${ing.name}`} tone="danger" onClick={() => onDelete(ing)}>
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && <IngredientFormModal key={editing === 'new' ? 'new' : editing.id} editing={editing} onClose={() => setEditing(null)} />}
      <HistoryModal ingredient={historyFor} onClose={() => setHistoryFor(null)} />
    </div>
  );
}
