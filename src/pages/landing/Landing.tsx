import {
  ArrowRight,
  Calculator,
  ChartColumn,
  Check,
  ChefHat,
  ChevronDown,
  CircleX,
  FileSpreadsheet,
  Gauge,
  Languages,
  LayoutDashboard,
  Lightbulb,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Wheat,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { LanguageToggle } from '../../components/layout/LanguageToggle';
import { ButtonLink, buttonClasses } from '../../components/ui/Button';
import { Badge, StatusBadge } from '../../components/ui/Feedback';
import { Logo } from '../../components/ui/Logo';
import { cn } from '../../components/ui/cn';
import { useMenuCosts } from '../../hooks/useFinance';
import { useI18n } from '../../i18n';
import { bucketKey, bucketsInRange, presetRange, today } from '../../lib/dates';
import { averageFoodCostPct, summarize } from '../../lib/finance';
import { generateRuleInsights } from '../../lib/insights';
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_TEL } from '../../lib/contact';
import { useAppState } from '../../store/store';

function Eyebrow({ children, dark }: { children: string; dark?: boolean }) {
  return (
    <p className={cn('mb-3 inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] uppercase', dark ? 'text-pink-light' : 'text-muted')}>
      <span className={cn('h-1.5 w-1.5 rounded-[2px]', dark ? 'bg-pink' : 'bg-carbon')} aria-hidden />
      {children}
    </p>
  );
}

function Section({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28', className)}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

/** Product preview computed from the live demo data (not a static screenshot). */
function ProductPreview() {
  const { t, fmt } = useI18n();
  const state = useAppState();
  const costed = useMenuCosts();
  const range = useMemo(() => presetRange('last30', today()), []);
  const summary = summarize(state.revenue, state.expenses, range.start, range.end);
  const avgFood = averageFoodCostPct(costed.map((c) => c.cost));
  const weeks = useMemo(() => {
    const keys = bucketsInRange(range, 'week');
    const totals = new Map(keys.map((k) => [k, { rev: 0, exp: 0 }]));
    for (const r of state.revenue) if (r.date >= range.start && r.date <= range.end) totals.get(bucketKey(r.date, 'week'))!.rev += r.totalSales;
    for (const e of state.expenses) if (e.date >= range.start && e.date <= range.end) totals.get(bucketKey(e.date, 'week'))!.exp += e.amount;
    return [...totals.values()];
  }, [state, range]);
  const max = Math.max(1, ...weeks.flatMap((w) => [w.rev, w.exp]));
  const alert = useMemo(
    () =>
      generateRuleInsights(state, range, { money: fmt.money, pct: fmt.pct, unitLabel: (u) => t(`units.${u}`) }).find(
        (i) => i.kind === 'ingredientPriceIncrease' || i.kind === 'foodCostOverTarget',
      ),
    [state, range, fmt, t],
  );
  const items = [...costed].sort((a, b) => (b.cost.foodCostPct ?? 0) - (a.cost.foodCostPct ?? 0)).slice(0, 3);

  return (
    <figure className="relative min-w-0" aria-label={t('landing.preview.label')}>
      <div className="absolute -inset-4 -z-10 rounded-[32px] bg-brand/25 blur-3xl" aria-hidden />
      <div className="on-dark overflow-hidden rounded-[22px] border border-white/10 bg-carbon p-2 shadow-pop">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </div>
          <span className="text-[11px] text-white/40">{state.settings.restaurantName} · {t('common.fictional')}</span>
        </div>
        <div className="grid gap-2 rounded-2xl bg-[#181818] p-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/[0.06] sm:col-span-2">
            <p className="text-[11px] text-white/50">{t('landing.preview.revenue')}</p>
            <p className="font-display tabular text-2xl font-semibold text-white">{fmt.money(summary.revenue)}</p>
            <div className="mt-3 flex h-24 items-end gap-2" aria-hidden>
              {weeks.map((w, i) => (
                <div key={i} className="flex h-full flex-1 items-end gap-[2px]">
                  <div className="flex-1 rounded-t-[4px] bg-[#338ced]" style={{ height: `${(w.rev / max) * 100}%` }} />
                  <div className="flex-1 rounded-t-[4px] bg-[#e76624]" style={{ height: `${(w.exp / max) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-3 text-[10px] text-white/50" aria-hidden>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#338ced]" />{t('charts.revenue')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#e76624]" />{t('charts.expenses')}</span>
            </div>
          </div>
          <div className="grid gap-2">
            <div className="rounded-xl bg-brand p-3 text-white">
              <p className="text-[11px] font-medium text-white/75">{t('landing.preview.profit')}</p>
              <p className="font-display tabular text-xl font-semibold">{fmt.money(summary.operatingProfit)}</p>
              {summary.operatingMargin !== null && <p className="tabular text-[11px] font-medium">{fmt.pct(summary.operatingMargin)}</p>}
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/[0.06]">
              <p className="text-[11px] text-white/50">{t('landing.preview.foodCost')}</p>
              <p className="font-display tabular text-xl font-semibold text-white">{avgFood !== null ? fmt.pct(avgFood) : '—'}</p>
            </div>
          </div>
          {alert && (
            <div className="flex items-start gap-2 rounded-xl bg-white/[0.04] p-3 text-[12px] text-white ring-1 ring-white/[0.06] sm:col-span-3">
              <Lightbulb size={14} className="mt-0.5 shrink-0 text-pink-light" aria-hidden />
              <span>{t(`insights.kinds.${alert.kind}.title`, alert.params)}</span>
            </div>
          )}
          <div className="rounded-xl bg-white p-3 sm:col-span-3">
            <p className="mb-1 text-[11px] font-semibold text-muted">{t('landing.preview.items')}</p>
            <ul className="divide-y divide-line">
              {items.map(({ item, cost }) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-1.5 text-[12px]">
                  <span className="truncate font-medium text-carbon">{item.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular font-semibold text-carbon">{cost.foodCostPct !== null ? fmt.pct(cost.foodCostPct) : '—'}</span>
                    <StatusBadge status={cost.status} label={t(`status.${cost.status}`)} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-[12px] text-muted">{t('landing.preview.label')}</figcaption>
    </figure>
  );
}

export default function Landing() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  const problems: [LucideIcon, string][] = [
    [Target, 'p1'],
    [TrendingUp, 'p2'],
    [FileSpreadsheet, 'p3'],
    [CircleX, 'p4'],
  ];
  const benefits: [LucideIcon, string][] = [
    [Calculator, 'b1'],
    [Zap, 'b2'],
    [ShieldCheck, 'b3'],
    [Languages, 'b4'],
  ];
  const features: [LucideIcon, string][] = [
    [LayoutDashboard, 'f1'],
    [ChefHat, 'f2'],
    [Wheat, 'f3'],
    [Receipt, 'f4'],
    [ChartColumn, 'f5'],
    [SlidersHorizontal, 'f6'],
    [Lightbulb, 'f7'],
    [Languages, 'f8'],
  ];

  const plans = [
    { key: 'starter', price: t('landing.pricing.free'), features: 4, cta: t('landing.pricing.ctaStarter'), highlight: false, planned: false },
    { key: 'pro', price: '$29', features: 7, cta: t('landing.pricing.ctaPro'), highlight: true, planned: false },
    { key: 'biz', price: '$59', features: 6, cta: t('landing.pricing.ctaBiz'), highlight: false, planned: true },
  ];

  return (
    <div className="min-h-screen bg-paper">
      <a href="#top" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
        {t('app.skipToContent')}
      </a>

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8" aria-label={t('nav.mainNav')}>
          <Link to="/" aria-label="KOSTS">
            <Logo className="text-[26px]" />
          </Link>
          <ul className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <li><a href="#features" className="hover:text-carbon">{t('landing.nav.product')}</a></li>
            <li><a href="#how" className="hover:text-carbon">{t('landing.nav.how')}</a></li>
            <li><a href="#pricing" className="hover:text-carbon">{t('landing.nav.pricing')}</a></li>
            <li><a href="#faq" className="hover:text-carbon">{t('landing.nav.faq')}</a></li>
          </ul>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ButtonLink to="/app" size="sm" className="hidden sm:inline-flex">
              {t('landing.nav.demo')}
            </ButtonLink>
          </div>
        </nav>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="relative overflow-hidden px-5 pt-14 pb-20 sm:px-8 sm:pt-20 lg:pb-28">
          <div
            className="pointer-events-none absolute inset-0 -z-0 opacity-[0.5] [background-image:linear-gradient(to_right,#e5e5de_1px,transparent_1px),linear-gradient(to_bottom,#e5e5de_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]"
            aria-hidden
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
            <div className="min-w-0">
              <Eyebrow>{t('landing.hero.eyebrow')}</Eyebrow>
              <h1 className="text-[40px] leading-[1.04] break-words font-bold tracking-[-0.035em] sm:text-6xl lg:text-[68px]">
                {t('landing.hero.title1')}{' '}
                <span className="box-decoration-clone bg-[linear-gradient(transparent_58%,var(--color-pink-light)_58%,var(--color-pink-light)_92%,transparent_92%)] px-1">
                  {t('landing.hero.title2')}
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{t('landing.hero.body')}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#pricing" className={buttonClasses('primary', 'lg')}>
                  {t('landing.hero.primary')}
                  <ArrowRight size={18} aria-hidden />
                </a>
                <ButtonLink to="/app" variant="accent" size="lg" className="ring-1 ring-carbon">
                  {t('landing.hero.secondary')}
                </ButtonLink>
              </div>
              <p className="mt-4 text-[13px] text-muted">{t('landing.hero.note')}</p>
            </div>
            <ProductPreview />
          </div>
        </section>

        {/* Problem */}
        <Section className="bg-white">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.problem.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.problem.title')}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted">{t('landing.problem.body')}</p>
          </div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {problems.map(([Icon, k]) => (
              <div key={k} className="bg-white p-6">
                <Icon size={22} aria-hidden className="text-negative" />
                <h3 className="mt-4 text-lg font-semibold">{t(`landing.problem.${k}Title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`landing.problem.${k}Body`)}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Transformation */}
        <Section>
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>{t('landing.transform.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.transform.title')}</h2>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-line bg-white p-7">
              <p className="text-sm font-semibold tracking-wide text-muted uppercase">{t('landing.transform.before')}</p>
              <ul className="mt-5 space-y-4">
                {['b1', 'b2', 'b3', 'b4'].map((k) => (
                  <li key={k} className="flex items-start gap-3 text-[15px] text-muted">
                    <CircleX size={20} className="mt-0.5 shrink-0 text-negative" aria-hidden />
                    {t(`landing.transform.${k}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="on-dark rounded-2xl bg-carbon p-7 text-white">
              <p className="text-sm font-semibold tracking-wide text-pink-light uppercase">{t('landing.transform.after')}</p>
              <ul className="mt-5 space-y-4">
                {['a1', 'a2', 'a3', 'a4'].map((k) => (
                  <li key={k} className="flex items-start gap-3 text-[15px]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink text-white" aria-hidden>
                      <Check size={13} strokeWidth={3} />
                    </span>
                    {t(`landing.transform.${k}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        {/* Benefits */}
        <Section className="on-dark bg-carbon text-white">
          <div className="max-w-3xl">
            <Eyebrow dark>{t('landing.benefits.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.benefits.title')}</h2>
          </div>
          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(([Icon, k]) => (
              <div key={k}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand" aria-hidden>
                  <Icon size={20} />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{t(`landing.benefits.${k}Title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{t(`landing.benefits.${k}Body`)}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Features */}
        <Section id="features">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.features.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.features.title')}</h2>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(([Icon, k]) => (
              <div key={k} className="rounded-2xl border border-line bg-white p-6 transition-colors hover:border-carbon/25">
                <Icon size={22} aria-hidden />
                <h3 className="mt-4 font-semibold">{t(`landing.features.${k}Title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`landing.features.${k}Body`)}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* How it works */}
        <Section id="how" className="bg-white">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.how.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.how.title')}</h2>
          </div>
          <ol className="mt-14 grid gap-8 md:grid-cols-4">
            {['s1', 's2', 's3', 's4'].map((k, i) => (
              <li key={k} className="relative">
                <span className="font-display flex h-12 w-12 items-center justify-center rounded-2xl bg-carbon text-lg font-bold text-pink-light">{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{t(`landing.how.${k}Title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`landing.how.${k}Body`)}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Pricing */}
        <Section id="pricing">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>{t('landing.pricing.eyebrow')}</Eyebrow>
            <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.pricing.title')}</h2>
            <p className="mt-4 text-sm text-muted">{t('landing.pricing.note')}</p>
          </div>
          <div className="mt-14 grid gap-4 lg:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.key}
                className={cn(
                  'flex flex-col rounded-3xl p-7',
                  p.highlight ? 'on-dark bg-carbon text-white shadow-pop lg:-my-3 lg:py-10' : 'border border-line bg-white',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-semibold">{t(`landing.pricing.${p.key}Name`)}</h3>
                  {p.highlight && <Badge tone="brand">{t('landing.pricing.popular')}</Badge>}
                  {p.planned && <Badge tone="neutral">{t('landing.pricing.planned')}</Badge>}
                </div>
                <p className={cn('mt-1 text-sm', p.highlight ? 'text-white/65' : 'text-muted')}>{t(`landing.pricing.${p.key}Desc`)}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-bold tracking-tight">{p.price}</span>
                  {p.price.startsWith('$') && <span className={p.highlight ? 'text-white/60' : 'text-muted'}>{t('landing.pricing.month')}</span>}
                </p>
                <ul className="mt-7 flex-1 space-y-3">
                  {Array.from({ length: p.features }, (_, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <Check size={16} className={cn('mt-0.5 shrink-0', p.highlight ? 'text-pink-light' : p.planned ? 'text-brand-gray' : 'text-positive')} aria-hidden />
                      <span className={p.planned ? 'text-muted' : ''}>
                        {t(`landing.pricing.${p.key}F${i + 1}`)}
                        {p.planned && <span className="ml-2 text-[11px] font-semibold text-muted uppercase">· {t('landing.pricing.comingSoon')}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                {p.planned ? (
                  <span className={cn(buttonClasses('secondary', 'lg', 'mt-8 w-full cursor-not-allowed opacity-70'))} aria-disabled="true">
                    {t('landing.pricing.ctaBiz')}
                  </span>
                ) : (
                  <ButtonLink to="/app" variant={p.highlight ? 'accent' : 'primary'} size="lg" className="mt-8 w-full">
                    {p.cta}
                  </ButtonLink>
                )}
              </div>
            ))}
          </div>
        </Section>

        {/* FAQ */}
        <Section id="faq" className="bg-white">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <Eyebrow>{t('landing.faq.eyebrow')}</Eyebrow>
              <h2 className="text-4xl font-bold sm:text-5xl">{t('landing.faq.title')}</h2>
              <div className="mt-8 rounded-2xl border border-line bg-paper p-5">
                <p className="font-semibold">{t('landing.faq.more')}</p>
                <p className="mt-1 text-sm text-muted">
                  {t('landing.faq.contact')}{' '}
                  <a href={`tel:${SUPPORT_PHONE_TEL}`} className="font-semibold text-carbon underline decoration-pink decoration-2 underline-offset-4 hover:decoration-carbon">{SUPPORT_PHONE_DISPLAY}</a>
                </p>
              </div>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <details key={n} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                    {t(`landing.faq.q${n}`)}
                    <ChevronDown size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-3 pr-8 text-[15px] leading-relaxed text-muted">{t(`landing.faq.a${n}`)}</p>
                </details>
              ))}
            </div>
          </div>
        </Section>

        {/* Final CTA */}
        <section className="px-5 py-20 sm:px-8">
          <div className="on-dark relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-carbon px-8 py-16 text-center text-white sm:px-16 sm:py-20">
            <Gauge size={240} className="pointer-events-none absolute -right-10 -bottom-16 text-white/[0.04]" aria-hidden />
            <h2 className="mx-auto max-w-2xl text-4xl font-bold sm:text-5xl">{t('landing.cta.title')}</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/65">{t('landing.cta.body')}</p>
            <ButtonLink to="/app" variant="accent" size="lg" className="mt-8">
              {t('landing.cta.button')}
              <ArrowRight size={18} aria-hidden />
            </ButtonLink>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line px-5 py-12 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo className="text-[28px]" />
            <p className="mt-3 text-sm font-semibold">Know your costs. Own your profits.</p>
            <p className="mt-2 max-w-sm text-sm text-muted">{t('landing.footer.tagline')}</p>
          </div>
          <div>
            <h2 className="text-[12px] font-semibold tracking-wider text-muted uppercase">{t('landing.footer.product')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#features" className="hover:underline">{t('landing.nav.product')}</a></li>
              <li><a href="#pricing" className="hover:underline">{t('landing.nav.pricing')}</a></li>
              <li><a href="#faq" className="hover:underline">{t('landing.nav.faq')}</a></li>
              <li><Link to="/app" className="hover:underline">{t('landing.nav.demo')}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-[12px] font-semibold tracking-wider text-muted uppercase">{t('landing.footer.company')}</h2>
            <p className="mt-3 text-sm text-muted">{t('landing.footer.about')}</p>
            <p className="mt-3 text-sm text-muted">
              {t('landing.footer.contact')}{' '}
              <a href={`tel:${SUPPORT_PHONE_TEL}`} className="font-semibold text-carbon underline decoration-pink decoration-2 underline-offset-4 hover:decoration-carbon">{SUPPORT_PHONE_DISPLAY}</a>
            </p>
            <p className="mt-3 text-[12px] text-muted">{t('landing.footer.demoNote')}</p>
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-6xl border-t border-line pt-6 text-[12px] text-muted">{t('landing.footer.rights', { year })}</p>
      </footer>
    </div>
  );
}
