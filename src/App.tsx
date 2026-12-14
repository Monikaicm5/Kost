import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ConfirmProvider } from './components/ui/Confirm';
import { PageLoader } from './components/ui/Feedback';
import { ToastProvider } from './components/ui/Toast';
import { useI18n } from './i18n';

// Each page is loaded on demand so the landing page stays fast.
const Landing = lazy(() => import('./pages/landing/Landing'));
const Overview = lazy(() => import('./pages/app/Overview'));
const Ingredients = lazy(() => import('./pages/app/Ingredients'));
const MenuList = lazy(() => import('./pages/app/MenuList'));
const MenuEditor = lazy(() => import('./pages/app/MenuEditor'));
const Revenue = lazy(() => import('./pages/app/Revenue'));
const Expenses = lazy(() => import('./pages/app/Expenses'));
const Profitability = lazy(() => import('./pages/app/Profitability'));
const Simulator = lazy(() => import('./pages/app/Simulator'));
const Insights = lazy(() => import('./pages/app/Insights'));
const SettingsPage = lazy(() => import('./pages/app/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

const TITLES: Record<string, string> = {
  '/app': 'nav.overview',
  '/app/ingredients': 'nav.ingredients',
  '/app/menu': 'nav.menu',
  '/app/revenue': 'nav.revenue',
  '/app/expenses': 'nav.expenses',
  '/app/profitability': 'nav.profitability',
  '/app/simulator': 'nav.simulator',
  '/app/insights': 'nav.insights',
  '/app/settings': 'nav.settings',
};

function DocumentSync() {
  const { t, lang } = useI18n();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.documentElement.lang = lang;
    const base = pathname.startsWith('/app/menu/') ? 'nav.menu' : TITLES[pathname];
    document.title = base ? `${t(base)} · KOSTS` : 'KOSTS — Know your costs. Own your profits.';
  }, [pathname, lang, t]);
  useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    // Wait for lazy pages to render before scrolling to an anchor.
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { t } = useI18n();
  return (
    <BrowserRouter>
      <ToastProvider>
        <ConfirmProvider>
          <DocumentSync />
          <Suspense fallback={<div className="mx-auto max-w-5xl p-8"><PageLoader label={t('common.loading')} /></div>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<Overview />} />
                <Route path="ingredients" element={<Ingredients />} />
                <Route path="menu" element={<MenuList />} />
                <Route path="menu/:id" element={<MenuEditor />} />
                <Route path="revenue" element={<Revenue />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="profitability" element={<Profitability />} />
                <Route path="simulator" element={<Simulator />} />
                <Route path="insights" element={<Insights />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ConfirmProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
