import {
  ChartColumn,
  ChefHat,
  FlaskConical,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Receipt,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useAppState, storageAvailable } from '../../store/store';
import { PeriodProvider } from '../period/PeriodContext';
import { cn } from '../ui/cn';
import { PageLoader } from '../ui/Feedback';
import { Logo } from '../ui/Logo';
import { LanguageToggle } from './LanguageToggle';
import { ErrorBoundary } from './ErrorBoundary';

const NAV: { to: string; key: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/app', key: 'overview', icon: LayoutDashboard, end: true },
  { to: '/app/ingredients', key: 'ingredients', icon: Wheat },
  { to: '/app/menu', key: 'menu', icon: ChefHat },
  { to: '/app/revenue', key: 'revenue', icon: TrendingUp },
  { to: '/app/expenses', key: 'expenses', icon: Receipt },
  { to: '/app/profitability', key: 'profitability', icon: ChartColumn },
  { to: '/app/simulator', key: 'simulator', icon: SlidersHorizontal },
  { to: '/app/insights', key: 'insights', icon: Lightbulb },
  { to: '/app/settings', key: 'settings', icon: Settings },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const { settings } = useAppState();
  return (
    <div className="on-dark flex h-full flex-col text-white">
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <Link to="/" onClick={onNavigate} aria-label={t('nav.backToSite')}>
          <Logo tone="light" className="text-[26px]" />
        </Link>
      </div>

      <div className="mx-3 mb-4 rounded-xl bg-white/[0.05] px-3 py-3 ring-1 ring-white/10">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{settings.restaurantName}</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-pink-light px-2 py-0.5 text-[10px] font-bold tracking-wider text-carbon uppercase">
            <FlaskConical size={11} aria-hidden />
            {t('app.demoBadge')}
          </span>
        </div>
        <p className="mt-0.5 text-[12px] text-white/50">{t(`restaurantTypes.${settings.restaurantType}`)}</p>
      </div>

      <nav aria-label={t('nav.mainNav')} className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-0.5">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-medium transition-colors',
                    isActive ? 'bg-white/[0.08] text-white' : 'text-white/65 hover:bg-white/[0.04] hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn('absolute left-0 h-5 w-[3px] rounded-r-full bg-pink transition-opacity', isActive ? 'opacity-100' : 'opacity-0')}
                      aria-hidden
                    />
                    <Icon size={18} aria-hidden className={isActive ? 'text-pink-light' : ''} />
                    {t(`nav.${key}`)}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-3 border-t border-white/10 px-3 py-4">
        <LanguageToggle tone="dark" />
        <Link
          to="/app/settings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white" aria-hidden>
            {initials(settings.ownerName) || 'K'}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{settings.ownerName}</span>
            <span className="block text-[12px] text-white/50">{t('app.ownerRole')}</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    document.getElementById('main')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <PeriodProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
        {t('app.skipToContent')}
      </a>
      <div className="min-h-screen lg:pl-[264px]">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] bg-carbon lg:block">
          <SidebarContent />
        </aside>

        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t('nav.openMenu')}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-carbon/5"
          >
            <Menu size={20} />
          </button>
          <Logo />
          <span className="w-10" />
        </header>

        {/* Mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden" id="mobile-nav">
            <div className="absolute inset-0 bg-carbon/50" onClick={() => setOpen(false)} aria-hidden />
            <aside className="animate-fade-up absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-carbon shadow-pop" role="dialog" aria-modal="true" aria-label={t('nav.mainNav')}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="absolute right-3 top-5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </aside>
          </div>
        )}

        <div className="border-b border-brand/20 bg-brand-soft">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-[13px] sm:px-6 lg:px-10">
            <p className="flex items-center gap-2 text-carbon">
              <FlaskConical size={14} aria-hidden />
              {t('app.demoBanner')}
            </p>
            <Link to="/app/settings#demo" className="font-semibold text-carbon underline decoration-carbon/30 underline-offset-2 hover:decoration-carbon">
              {t('app.demoReset')}
            </Link>
          </div>
          {!storageAvailable && (
            <p role="alert" className="bg-warning-soft px-4 py-2 text-center text-[13px] text-warning">
              {t('app.storageError')}
            </p>
          )}
        </div>

        <main id="main" tabIndex={-1} className="mx-auto max-w-[1400px] px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-10">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<PageLoader label={t('common.loading')} />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </PeriodProvider>
  );
}
