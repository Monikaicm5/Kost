import { Phone, RotateCcw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/Confirm';
import { Badge } from '../../components/ui/Feedback';
import { Field, Input, Select } from '../../components/ui/Form';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../components/ui/Toast';
import { LANGUAGES, useI18n } from '../../i18n';
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_TEL } from '../../lib/contact';
import { RESTAURANT_TYPES, type Language, type RestaurantType, type Settings } from '../../lib/types';
import { hasErrors, parseNumber, validatePercent, validateText } from '../../lib/validation';
import { resetDemo, setAllTargets, updateSettings } from '../../store/actions';
import { getState, useAppState } from '../../store/store';

const CURRENCIES = ['USD', 'EUR', 'MXN', 'CAD', 'COP'];

function toForm(s: Settings) {
  return {
    restaurantName: s.restaurantName,
    restaurantType: s.restaurantType,
    currency: s.currency,
    target: String(s.defaultTargetFoodCostPct),
    ownerName: s.ownerName,
    ownerEmail: s.ownerEmail,
  };
}

export default function SettingsPage() {
  const { t, fmt, setLang } = useI18n();
  const { settings } = useAppState();
  const toast = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState(() => toForm(settings));
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    restaurantName: validateText(form.restaurantName, { required: true, max: 80 }),
    target: validatePercent(form.target),
    ownerName: validateText(form.ownerName, { required: true, max: 80 }),
    ownerEmail: form.ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail) ? 'errors.email' : validateText(form.ownerEmail, { max: 120 }),
  };
  const err = (k: keyof typeof errors) => (submitted && errors[k] ? t(errors[k]!, { max: 80 }) : null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors(errors)) {
      toast.error(t('errors.formInvalid'));
      return;
    }
    updateSettings({
      restaurantName: form.restaurantName.trim(),
      restaurantType: form.restaurantType,
      currency: form.currency,
      defaultTargetFoodCostPct: parseNumber(form.target)!,
      ownerName: form.ownerName.trim(),
      ownerEmail: form.ownerEmail.trim(),
    });
    toast.success(t('settings.saved'));
  };

  const applyAll = () => {
    if (validatePercent(form.target)) {
      setSubmitted(true);
      return;
    }
    const pct = parseNumber(form.target)!;
    setAllTargets(pct);
    updateSettings({ defaultTargetFoodCostPct: pct });
    toast.success(t('settings.appliedToAll', { pct: fmt.pct(pct) }));
  };

  const reset = async () => {
    const ok = await confirm({
      title: t('settings.resetTitle'),
      message: t('settings.resetBody'),
      confirmLabel: t('settings.resetConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;
    resetDemo();
    toast.success(t('settings.resetDone'));
    setForm(toForm(getState().settings));
    setSubmitted(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />

      <form onSubmit={save} noValidate className="space-y-6">
        <Card>
          <CardHeader title={t('settings.restaurant')} />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label={t('settings.restaurantName')} error={err('restaurantName')} className="sm:col-span-2">
              <Input value={form.restaurantName} onChange={(e) => set('restaurantName', e.target.value)} maxLength={80} />
            </Field>
            <Field label={t('settings.restaurantType')}>
              <Select value={form.restaurantType} onChange={(e) => set('restaurantType', e.target.value as RestaurantType)}>
                {RESTAURANT_TYPES.map((r) => (
                  <option key={r} value={r}>{t(`restaurantTypes.${r}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('settings.currency')} hint={t('settings.currencyHelp')}>
              <Select value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('settings.targetFoodCost')} hint={t('settings.targetHelp')} error={err('target')}>
              <Input value={form.target} onChange={(e) => set('target', e.target.value)} inputMode="decimal" suffix="%" />
            </Field>
            <div className="flex items-end">
              <Button variant="secondary" onClick={applyAll} className="w-full sm:w-auto">
                {t('settings.applyToAll')}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={t('settings.profile')} />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label={t('settings.ownerName')} error={err('ownerName')}>
              <Input value={form.ownerName} onChange={(e) => set('ownerName', e.target.value)} maxLength={80} autoComplete="name" />
            </Field>
            <Field label={t('settings.email')} error={err('ownerEmail')}>
              <Input type="email" value={form.ownerEmail} onChange={(e) => set('ownerEmail', e.target.value)} maxLength={120} autoComplete="email" />
            </Field>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">{t('common.saveChanges')}</Button>
        </div>
      </form>

      <Card>
        <CardHeader title={t('settings.preferences')} />
        <div className="p-5">
          <Field label={t('settings.language')}>
            <Select value={settings.language} onChange={(e) => setLang(e.target.value as Language)} className="sm:w-64">
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t('settings.plan')} action={<Badge tone="brand">{t('settings.planName')}</Badge>} />
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">{t('settings.planHelp')}</p>
          <Link to="/#pricing" className="text-sm font-semibold underline decoration-pink decoration-2 underline-offset-4">
            {t('settings.seePricing')}
          </Link>
        </div>
      </Card>

      <Card>
        <CardHeader title={t('settings.support')} />
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">{t('settings.supportHelp')}</p>
          <a href={`tel:${SUPPORT_PHONE_TEL}`} className="inline-flex items-center gap-2 text-sm font-semibold underline decoration-pink decoration-2 underline-offset-4 hover:decoration-carbon">
            <Phone size={16} aria-hidden />
            {SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
      </Card>

      <Card id="demo" className="scroll-mt-6 border-negative/30">
        <CardHeader title={t('settings.demo')} description={t('settings.demoHelp')} />
        <div className="p-5">
          <Button variant="danger" icon={<RotateCcw size={16} aria-hidden />} onClick={reset}>
            {t('app.demoReset')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
