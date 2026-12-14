import { Download, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { BarList, ColumnChart } from '../../components/charts/Charts';
import { ChartCard } from '../../components/charts/ChartCard';
import { bucketLabel } from '../../components/charts/labels';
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
import { daysBetween, previousRange, today } from '../../lib/dates';
import { inRange, pctChange, safeDivide, summarize } from '../../lib/finance';
import { monthlyTotals, revenueExpenseBuckets, totalsBy } from '../../lib/series';
import { SALES_CHANNELS, type RevenueRecord, type SalesChannel } from '../../lib/types';
import { hasErrors, parseNumber, validateDate, validateNumber, validateText } from '../../lib/validation';
import { deleteRevenue, saveRevenue } from '../../store/actions';
import { useAppState } from '../../store/store';

const PAGE_SIZE = 20;

function RevenueForm({ record, onClose }: { record: RevenueRecord | 'new'; onClose: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const isNew = record === 'new';
  const [form, setForm] = useState(() =>
    isNew
      ? { date: today(), channel: 'dineIn' as SalesChannel, totalSales: '', orders: '', notes: '' }
      : { date: record.date, channel: record.channel, totalSales: String(record.totalSales), orders: String(record.orders), notes: record.notes },
  );
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    date: validateDate(form.date),
    totalSales: validateNumber(form.totalSales, { required: true, min: 'nonNegative', max: 1_000_000 }),
    orders: validateNumber(form.orders, { required: true, min: 'positive', integer: true, max: 100_000 }),
    notes: validateText(form.notes, { max: 200 }),
  };
  const err = (k: keyof typeof errors) => (submitted && errors[k] ? t(errors[k]!, { max: 200 }) : null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors(errors)) {
      toast.error(t('errors.formInvalid'));
      return;
    }
    saveRevenue({
      id: isNew ? undefined : record.id,
      date: form.date,
      channel: form.channel,
      totalSales: parseNumber(form.totalSales)!,
      orders: parseNumber(form.orders)!,
      notes: form.notes,
    });
    toast.success(isNew ? t('revenue.saved') : t('revenue.updated'));
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? t('revenue.add') : t('revenue.edit')}
      closeLabel={t('common.close')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="revenue-form">{isNew ? t('revenue.add') : t('common.saveChanges')}</Button>
        </>
      }
    >
      <form id="revenue-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label={t('common.date')} error={err('date')}>
          <Input type="date" value={form.date} max={today()} onChange={(e) => set('date', e.target.value)} data-autofocus />
        </Field>
        <Field label={t('revenue.channel')}>
          <Select value={form.channel} onChange={(e) => set('channel', e.target.value as SalesChannel)}>
            {SALES_CHANNELS.map((c) => (
              <option key={c} value={c}>{t(`channels.${c}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t('revenue.totalSales')} hint={t('revenue.totalSalesHelp')} error={err('totalSales')}>
          <Input value={form.totalSales} onChange={(e) => set('totalSales', e.target.value)} inputMode="decimal" prefix="$" placeholder="1,250.00" />
        </Field>
        <Field label={t('revenue.numOrders')} error={err('orders')}>
          <Input value={form.orders} onChange={(e) => set('orders', e.target.value)} inputMode="numeric" placeholder="52" />
        </Field>
        <Field label={t('common.notes')} optional={t('common.optional')} error={err('notes')} className="sm:col-span-2">
          <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={200} rows={2} />
        </Field>
      </form>
    </Modal>
  );
}

export default function Revenue() {
  const { t, fmt } = useI18n();
  const state = useAppState();
  const { range } = usePeriod();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<RevenueRecord | 'new' | null>(null);
  const [channel, setChannel] = useState<'all' | SalesChannel>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const current = useMemo(() => summarize(state.revenue, state.expenses, range.start, range.end), [state, range]);
  const previous = useMemo(() => {
    const p = previousRange(range);
    return summarize(state.revenue, state.expenses, p.start, p.end);
  }, [state, range]);
  const hasPrev = previous.revenueRecords > 0;
  const days = daysBetween(range.start, range.end);

  const { granularity, buckets } = useMemo(() => revenueExpenseBuckets(state.revenue, [], range), [state.revenue, range]);
  const trend = buckets.map((b) => ({ label: bucketLabel(b.key, granularity, fmt), revenue: b.revenue }));
  const inPeriod = useMemo(() => state.revenue.filter((r) => inRange(r.date, range.start, range.end)), [state.revenue, range]);
  const byChannel = totalsBy(inPeriod, (r) => r.channel, (r) => r.totalSales).map((r) => ({ label: t(`channels.${r.key}`), value: r.total }));
  const monthly = monthlyTotals(state.revenue, (r) => r.totalSales, today()).map((m) => ({ label: fmt.month(m.key), total: m.total }));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inPeriod
      .filter((r) => channel === 'all' || r.channel === channel)
      .filter((r) => !q || r.notes.toLowerCase().includes(q) || t(`channels.${r.channel}`).toLowerCase().includes(q));
  }, [inPeriod, channel, query, t]);
  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)));
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    const csv = toCSV(
      [t('common.date'), t('revenue.channel'), t('revenue.totalSales'), t('revenue.orders'), t('revenue.aov'), t('common.notes')],
      rows.map((r) => [r.date, t(`channels.${r.channel}`), r.totalSales.toFixed(2), r.orders, (safeDivide(r.totalSales, r.orders) ?? 0).toFixed(2), r.notes]),
    );
    downloadCSV(`kosts-revenue-${range.start}-to-${range.end}.csv`, csv);
  };

  const onDelete = async (r: RevenueRecord) => {
    const ok = await confirm({
      title: t('revenue.deleteTitle'),
      message: t('revenue.deleteBody', { amount: fmt.money(r.totalSales), date: fmt.date(r.date), channel: t(`channels.${r.channel}`) }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;
    deleteRevenue(r.id);
    toast.success(t('revenue.deleted'));
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t('revenue.title')} description={t('revenue.subtitle')} actions={<PeriodFilter />} />

      <div className="flex flex-wrap gap-2">
        <Button icon={<Plus size={16} aria-hidden />} onClick={() => setEditing('new')}>{t('revenue.add')}</Button>
        <Button variant="secondary" icon={<Download size={16} aria-hidden />} onClick={exportCsv} disabled={rows.length === 0}>
          {t('common.exportCsv')}
        </Button>
      </div>

      <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatTile label={t('revenue.total')} value={fmt.money(current.revenue)} delta={hasPrev ? pctChange(current.revenue, previous.revenue) : null} deltaLabel={t('common.noComparison')} hint={t('common.vsPrevious')} />
        <StatTile label={t('revenue.orders')} value={fmt.int(current.orders)} delta={hasPrev ? pctChange(current.orders, previous.orders) : null} deltaLabel={t('common.noComparison')} hint={t('common.vsPrevious')} />
        <StatTile
          label={t('revenue.aov')}
          value={current.averageOrderValue !== null ? fmt.money(current.averageOrderValue) : '—'}
          delta={hasPrev && current.averageOrderValue !== null && previous.averageOrderValue !== null ? pctChange(current.averageOrderValue, previous.averageOrderValue) : null}
          deltaLabel={t('common.noComparison')}
          hint={t('common.vsPrevious')}
        />
        <StatTile label={t('revenue.dailyAvg')} value={fmt.money(current.revenue / days)} />
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={t('revenue.trend')}
          empty={inPeriod.length === 0}
          columns={[t('charts.period'), t('charts.revenue')]}
          rows={trend.map((d) => [d.label, fmt.money(d.revenue)])}
        >
          <ColumnChart
            data={trend}
            series={[{ key: 'revenue', name: t('charts.revenue'), color: VIZ.revenue }]}
            formatValue={fmt.money}
            formatTick={fmt.moneyCompact}
            tooltipLabel={granularity === 'week' ? (l) => t('charts.weekOf', { date: l }) : undefined}
          />
        </ChartCard>
        <ChartCard title={t('revenue.byChannel')} empty={byChannel.length === 0} columns={[t('revenue.channel'), t('charts.revenue')]} rows={byChannel.map((r) => [r.label, fmt.money(r.value)])}>
          <BarList data={byChannel} name={t('charts.revenue')} formatValue={fmt.moneyWhole} />
        </ChartCard>
      </div>

      <ChartCard title={t('revenue.monthly')} columns={[t('charts.period'), t('charts.revenue')]} rows={monthly.map((m) => [m.label, fmt.money(m.total)])}>
        <ColumnChart data={monthly} series={[{ key: 'total', name: t('charts.revenue'), color: VIZ.revenue }]} formatValue={fmt.money} formatTick={fmt.moneyCompact} height={220} />
      </ChartCard>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput label={t('common.search')} placeholder={t('revenue.searchPlaceholder')} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="sm:max-w-xs sm:flex-1" />
          <Select aria-label={t('revenue.channel')} value={channel} onChange={(e) => { setChannel(e.target.value as 'all' | SalesChannel); setPage(1); }} className="sm:w-52">
            <option value="all">{t('revenue.allChannels')}</option>
            {SALES_CHANNELS.map((c) => (
              <option key={c} value={c}>{t(`channels.${c}`)}</option>
            ))}
          </Select>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={TrendingUp} title={t('revenue.empty')} description={t('revenue.emptyHelp')} action={<Button onClick={() => setEditing('new')}>{t('revenue.add')}</Button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[12px] text-muted">
                    <th scope="col" className="px-4 py-3 font-medium">{t('common.date')}</th>
                    <th scope="col" className="px-4 py-3 font-medium">{t('revenue.channel')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('revenue.totalSales')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('revenue.orders')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">{t('revenue.aov')}</th>
                    <th scope="col" className="px-4 py-3 font-medium">{t('common.notes')}</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">{t('common.actions')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((r) => (
                    <tr key={r.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                      <td className="px-4 py-2.5 whitespace-nowrap">{fmt.date(r.date)}</td>
                      <td className="px-4 py-2.5"><Badge>{t(`channels.${r.channel}`)}</Badge></td>
                      <td className="tabular px-4 py-2.5 text-right font-semibold">{fmt.money(r.totalSales)}</td>
                      <td className="tabular px-4 py-2.5 text-right">{fmt.int(r.orders)}</td>
                      <td className="tabular px-4 py-2.5 text-right">{fmt.money(safeDivide(r.totalSales, r.orders) ?? 0)}</td>
                      <td className="max-w-[220px] truncate px-4 py-2.5 text-[13px] text-muted">{r.notes}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-0.5">
                          <IconButton label={`${t('common.edit')}: ${fmt.date(r.date)}`} onClick={() => setEditing(r)}><Pencil size={16} /></IconButton>
                          <IconButton label={`${t('common.delete')}: ${fmt.date(r.date)}`} tone="danger" onClick={() => onDelete(r)}><Trash2 size={16} /></IconButton>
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

      {editing && <RevenueForm record={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
