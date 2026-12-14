import { Download, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { BarList, ColumnChart } from '../../components/charts/Charts';
import { ChartCard } from '../../components/charts/ChartCard';
import { VIZ } from '../../components/charts/theme';
import { PeriodFilter } from '../../components/period/PeriodFilter';
import { usePeriod } from '../../components/period/PeriodContext';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/Confirm';
import { Badge, EmptyState } from '../../components/ui/Feedback';
import { Field, Input, SearchInput, Select, Textarea } from '../../components/ui/Form';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { StatTile } from '../../components/ui/StatTile';
import { useToast } from '../../components/ui/Toast';
import { useI18n } from '../../i18n';
import { downloadCSV, toCSV } from '../../lib/csv';
import { previousRange, today } from '../../lib/dates';
import { inRange, pctChange, safeDivide, summarize } from '../../lib/finance';
import { monthlyTotals, totalsBy } from '../../lib/series';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory } from '../../lib/types';
import { hasErrors, parseNumber, validateDate, validateNumber, validateText } from '../../lib/validation';
import { deleteExpense, saveExpense } from '../../store/actions';
import { useAppState } from '../../store/store';

const PAGE_SIZE = 20;

function ExpenseForm({ record, onClose }: { record: Expense | 'new'; onClose: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const isNew = record === 'new';
  const [form, setForm] = useState(() =>
    isNew
      ? { date: today(), category: 'ingredients' as ExpenseCategory, amount: '', description: '', vendor: '', notes: '' }
      : { date: record.date, category: record.category, amount: String(record.amount), description: record.description, vendor: record.vendor, notes: record.notes },
  );
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    date: validateDate(form.date),
    amount: validateNumber(form.amount, { required: true, min: 'positive', max: 10_000_000 }),
    description: validateText(form.description, { required: true, max: 120 }),
    vendor: validateText(form.vendor, { max: 120 }),
    notes: validateText(form.notes, { max: 200 }),
  };
  const err = (k: keyof typeof errors) => (submitted && errors[k] ? t(errors[k]!, { max: k === 'notes' ? 200 : 120 }) : null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors(errors)) {
      toast.error(t('errors.formInvalid'));
      return;
    }
    saveExpense({
      id: isNew ? undefined : record.id,
      date: form.date,
      category: form.category,
      amount: parseNumber(form.amount)!,
      description: form.description,
      vendor: form.vendor,
      notes: form.notes,
    });
    toast.success(isNew ? t('expenses.saved') : t('expenses.updated'));
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? t('expenses.add') : t('expenses.edit')}
      closeLabel={t('common.close')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="expense-form">{isNew ? t('expenses.add') : t('common.saveChanges')}</Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label={t('expenses.amount')} error={err('amount')}>
          <Input value={form.amount} onChange={(e) => set('amount', e.target.value)} inputMode="decimal" prefix="$" placeholder="250.00" data-autofocus />
        </Field>
        <Field label={t('common.date')} error={err('date')}>
          <Input type="date" value={form.date} max={today()} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label={t('common.category')}>
          <Select value={form.category} onChange={(e) => set('category', e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t(`expenseCategories.${c}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t('expenses.vendor')} optional={t('common.optional')} error={err('vendor')}>
          <Input value={form.vendor} onChange={(e) => set('vendor', e.target.value)} placeholder={t('expenses.vendorPlaceholder')} maxLength={120} />
        </Field>
        <Field label={t('expenses.description')} error={err('description')} className="sm:col-span-2">
          <Input value={form.description} onChange={(e) => set('description', e.target.value)} placeholder={t('expenses.descriptionPlaceholder')} maxLength={120} />
        </Field>
        <Field label={t('common.notes')} optional={t('common.optional')} error={err('notes')} className="sm:col-span-2">
          <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={200} rows={2} />
        </Field>
      </form>
    </Modal>
  );
}

export default function Expenses() {
  const { t, fmt } = useI18n();
  const state = useAppState();
  const { range } = usePeriod();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const [category, setCategory] = useState<'all' | ExpenseCategory>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const current = useMemo(() => summarize(state.revenue, state.expenses, range.start, range.end), [state, range]);
  const previous = useMemo(() => {
    const p = previousRange(range);
    return summarize(state.revenue, state.expenses, p.start, p.end);
  }, [state, range]);
  const hasPrev = previous.expenseRecords > 0;

  const inPeriod = useMemo(() => state.expenses.filter((e) => inRange(e.date, range.start, range.end)), [state.expenses, range]);
  const byCategory = totalsBy(inPeriod, (e) => e.category, (e) => e.amount);
  const largest = byCategory[0];
  const categoryBars = byCategory.slice(0, 8).map((r) => ({ label: t(`expenseCategories.${r.key}`), value: r.total }));
  const monthly = monthlyTotals(state.expenses, (e) => e.amount, today()).map((m) => ({ label: fmt.month(m.key), total: m.total }));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inPeriod
      .filter((e) => category === 'all' || e.category === category)
      .filter((e) => !q || e.description.toLowerCase().includes(q) || e.vendor.toLowerCase().includes(q) || e.notes.toLowerCase().includes(q));
  }, [inPeriod, category, query]);
  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)));
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filteredTotal = rows.reduce((s, e) => s + e.amount, 0);

  const exportCsv = () => {
    const csv = toCSV(
      [t('common.date'), t('common.category'), t('expenses.description'), t('expenses.vendor'), t('expenses.amount'), t('common.notes')],
      rows.map((e) => [e.date, t(`expenseCategories.${e.category}`), e.description, e.vendor, e.amount.toFixed(2), e.notes]),
    );
    downloadCSV(`kosts-expenses-${range.start}-to-${range.end}.csv`, csv);
  };

  const onDelete = async (e: Expense) => {
    const ok = await confirm({
      title: t('expenses.deleteTitle'),
      message: t('expenses.deleteBody', { amount: fmt.money(e.amount), description: e.description }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;
    deleteExpense(e.id);
    toast.success(t('expenses.deleted'));
  };

  const ratio = safeDivide(current.expenses, current.revenue);

  return (
    <div className="space-y-6">
      <PageHeader title={t('expenses.title')} description={t('expenses.subtitle')} actions={<PeriodFilter />} />

      <div className="flex flex-wrap gap-2">
        <Button icon={<Plus size={16} aria-hidden />} onClick={() => setEditing('new')}>{t('expenses.add')}</Button>
        <Button variant="secondary" icon={<Download size={16} aria-hidden />} onClick={exportCsv} disabled={rows.length === 0}>
          {t('common.exportCsv')}
        </Button>
      </div>

      <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatTile label={t('expenses.total')} value={fmt.money(current.expenses)} delta={hasPrev ? pctChange(current.expenses, previous.expenses) : null} deltaLabel={t('common.noComparison')} inverse hint={t('common.vsPrevious')} />
        <StatTile
          label={t('expenses.ofRevenue')}
          value={ratio !== null ? fmt.pct(ratio * 100) : '—'}
          tone={ratio !== null && ratio > 1 ? 'negative' : 'default'}
          hint={t('expenses.ofRevenueHint')}
        />
        <StatTile
          label={t('expenses.largest')}
          value={largest ? t(`expenseCategories.${largest.key}`) : '—'}
          hint={largest ? `${fmt.money(largest.total)} · ${fmt.pct((largest.total / (current.expenses || 1)) * 100)}` : undefined}
        />
        <StatTile label={t('expenses.count')} value={fmt.int(current.expenseRecords)} />
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title={t('expenses.byCategory')} empty={categoryBars.length === 0} columns={[t('common.category'), t('expenses.amount')]} rows={categoryBars.map((r) => [r.label, fmt.money(r.value)])}>
          <BarList data={categoryBars} name={t('charts.expenses')} formatValue={fmt.moneyWhole} />
        </ChartCard>
        <ChartCard title={t('expenses.monthly')} columns={[t('charts.period'), t('charts.expenses')]} rows={monthly.map((m) => [m.label, fmt.money(m.total)])}>
          <ColumnChart data={monthly} series={[{ key: 'total', name: t('charts.expenses'), color: VIZ.expenses }]} formatValue={fmt.money} formatTick={fmt.moneyCompact} height={Math.max(220, categoryBars.length * 38 + 16)} />
        </ChartCard>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput label={t('common.search')} placeholder={t('expenses.searchPlaceholder')} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="sm:max-w-xs sm:flex-1" />
          <Select aria-label={t('common.category')} value={category} onChange={(e) => { setCategory(e.target.value as 'all' | ExpenseCategory); setPage(1); }} className="sm:w-60">
            <option value="all">{t('expenses.allCategories')}</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t(`expenseCategories.${c}`)}</option>
            ))}
          </Select>
          {rows.length > 0 && (
            <p className="tabular text-[13px] text-muted sm:ml-auto">
              {t('expenses.total')}: <span className="font-semibold text-carbon">{fmt.money(filteredTotal)}</span>
            </p>
          )}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Receipt} title={t('expenses.empty')} description={t('expenses.emptyHelp')} action={<Button onClick={() => setEditing('new')}>{t('expenses.add')}</Button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[12px] text-muted">
                    <th scope="col" className="px-4 py-3 font-medium">{t('common.date')}</th>
                    <th scope="col" className="px-4 py-3 font-medium">{t('expenses.description')}</th>
                    <th scope="col" className="px-4 py-3 font-medium">{t('common.category')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('expenses.amount')}</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">{t('common.actions')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((e) => (
                    <tr key={e.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                      <td className="px-4 py-2.5 whitespace-nowrap">{fmt.date(e.date)}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{e.description}</p>
                        {(e.vendor || e.notes) && <p className="text-[12px] text-muted">{[e.vendor, e.notes].filter(Boolean).join(' · ')}</p>}
                      </td>
                      <td className="px-4 py-2.5"><Badge>{t(`expenseCategories.${e.category}`)}</Badge></td>
                      <td className="tabular px-4 py-2.5 text-right font-semibold">{fmt.money(e.amount)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-0.5">
                          <IconButton label={`${t('common.edit')}: ${e.description}`} onClick={() => setEditing(e)}><Pencil size={16} /></IconButton>
                          <IconButton label={`${t('common.delete')}: ${e.description}`} tone="danger" onClick={() => onDelete(e)}><Trash2 size={16} /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={safePage} pageSize={PAGE_SIZE} total={rows.length} onPage={setPage} />
          </>
        )}
      </Card>

      {editing && <ExpenseForm record={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
