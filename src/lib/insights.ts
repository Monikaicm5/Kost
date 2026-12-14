// Rule-based business insights. Every rule only fires when the data supports it.
// This is deliberately NOT generative AI: each insight comes from an explicit,
// explainable rule. A future AI layer can implement the same `InsightProvider`
// signature and be swapped in or combined with these rules.

import { addDays, daysBetween, type DateRange, previousRange } from './dates';
import {
  costMenuItem,
  costPerBaseUnit,
  indexIngredients,
  itemsUsingIngredient,
  pctChange,
  safeDivide,
  summarize,
} from './finance';
import type { AppState, Unit } from './types';
import { UNIT_DEFS } from './units';

export type InsightSeverity = 'critical' | 'warning' | 'info' | 'positive';

export type InsightKind =
  | 'noRevenue'
  | 'expensesExceedRevenue'
  | 'negativeContribution'
  | 'foodCostOverTarget'
  | 'ingredientPriceIncrease'
  | 'primeCostHigh'
  | 'revenueUpMarginDown'
  | 'packagingShareGrowing'
  | 'aovDecline'
  | 'revenueGrowth'
  | 'healthyMargin';

export interface Insight {
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  /** Already formatted values for the translated message templates. */
  params: Record<string, string | number>;
  /** In-app route where the owner can act on it. */
  link?: string;
}

export interface Formatters {
  money: (n: number) => string;
  pct: (n: number) => string;
  unitLabel: (u: Unit) => string;
}

export type InsightProvider = (state: AppState, range: DateRange, f: Formatters) => Insight[];

const SEVERITY_ORDER: Record<InsightSeverity, number> = { critical: 0, warning: 1, info: 2, positive: 3 };

/** How recent an ingredient price change must be to be flagged. */
export const PRICE_CHANGE_WINDOW_DAYS = 60;
/** Minimum cost increase (%) to flag. */
export const PRICE_CHANGE_THRESHOLD = 3;
/** Prime cost (labor + ingredients + packaging) above this share of revenue is flagged. */
export const PRIME_COST_THRESHOLD = 65;
/** Trend and margin rules need at least this many days to be meaningful. */
export const MIN_TREND_DAYS = 7;

export const generateRuleInsights: InsightProvider = (state, range, f) => {
  const out: Insight[] = [];
  const current = summarize(state.revenue, state.expenses, range.start, range.end);
  const prevRange = previousRange(range);
  const previous = summarize(state.revenue, state.expenses, prevRange.start, prevRange.end);
  const ingredientsById = indexIngredients(state.ingredients);

  // --- Period-level rules --------------------------------------------------
  if (current.revenueRecords === 0) {
    out.push({ id: 'noRevenue', kind: 'noRevenue', severity: 'info', params: {}, link: '/app/revenue' });
  } else {
    if (current.expenses > current.revenue) {
      out.push({
        id: 'expensesExceedRevenue',
        kind: 'expensesExceedRevenue',
        severity: 'critical',
        params: {
          expenses: f.money(current.expenses),
          revenue: f.money(current.revenue),
          gap: f.money(current.expenses - current.revenue),
        },
        link: '/app/expenses',
      });
    }

    const prime = state.expenses
      .filter((e) => e.date >= range.start && e.date <= range.end)
      .filter((e) => e.category === 'payroll' || e.category === 'ingredients' || e.category === 'packaging')
      .reduce((s, e) => s + e.amount, 0);
    const primePct = safeDivide(prime, current.revenue);
    if (daysBetween(range.start, range.end) >= MIN_TREND_DAYS && primePct !== null && primePct * 100 > PRIME_COST_THRESHOLD) {
      out.push({
        id: 'primeCostHigh',
        kind: 'primeCostHigh',
        severity: 'warning',
        params: { pct: f.pct(primePct * 100), threshold: f.pct(PRIME_COST_THRESHOLD) },
        link: '/app/expenses',
      });
    }

    const longEnough = daysBetween(range.start, range.end) >= MIN_TREND_DAYS;
    const hasPrevious = longEnough && previous.revenueRecords > 0;
    const revChange = hasPrevious ? pctChange(current.revenue, previous.revenue) : null;

    if (
      hasPrevious &&
      revChange !== null &&
      revChange > 0 &&
      current.operatingMargin !== null &&
      previous.operatingMargin !== null &&
      current.operatingMargin < previous.operatingMargin - 0.5
    ) {
      out.push({
        id: 'revenueUpMarginDown',
        kind: 'revenueUpMarginDown',
        severity: 'warning',
        params: {
          change: f.pct(revChange),
          now: f.pct(current.operatingMargin),
          prev: f.pct(previous.operatingMargin),
        },
        link: '/app/expenses',
      });
    }

    if (hasPrevious && current.averageOrderValue !== null && previous.averageOrderValue !== null) {
      const aovChange = pctChange(current.averageOrderValue, previous.averageOrderValue);
      if (aovChange !== null && aovChange <= -5) {
        out.push({
          id: 'aovDecline',
          kind: 'aovDecline',
          severity: 'warning',
          params: {
            now: f.money(current.averageOrderValue),
            prev: f.money(previous.averageOrderValue),
            change: f.pct(Math.abs(aovChange)),
          },
          link: '/app/revenue',
        });
      }
    }

    const packagingShare = (s: { start: string; end: string }, total: number) => {
      const p = state.expenses
        .filter((e) => e.category === 'packaging' && e.date >= s.start && e.date <= s.end)
        .reduce((sum, e) => sum + e.amount, 0);
      const r = safeDivide(p, total);
      return r === null ? null : r * 100;
    };
    const pkgNow = packagingShare(range, current.expenses);
    const pkgPrev = packagingShare(prevRange, previous.expenses);
    if (hasPrevious && pkgNow !== null && pkgPrev !== null && pkgNow > 0 && pkgNow - pkgPrev >= 0.5) {
      out.push({
        id: 'packagingShareGrowing',
        kind: 'packagingShareGrowing',
        severity: 'info',
        params: { now: f.pct(pkgNow), prev: f.pct(pkgPrev) },
        link: '/app/expenses',
      });
    }

    if (revChange !== null && revChange >= 5) {
      out.push({
        id: 'revenueGrowth',
        kind: 'revenueGrowth',
        severity: 'positive',
        params: { change: f.pct(revChange), now: f.money(current.revenue), prev: f.money(previous.revenue) },
        link: '/app/revenue',
      });
    }

    if (longEnough && current.operatingMargin !== null && current.operatingMargin >= 10 && current.expenses <= current.revenue) {
      out.push({
        id: 'healthyMargin',
        kind: 'healthyMargin',
        severity: 'positive',
        params: { margin: f.pct(current.operatingMargin) },
        link: '/app',
      });
    }
  }

  // --- Menu-level rules (current recipes and prices) -----------------------
  for (const item of state.menuItems) {
    const c = costMenuItem(item, ingredientsById);
    if (c.status === 'negative') {
      out.push({
        id: `negative-${item.id}`,
        kind: 'negativeContribution',
        severity: 'critical',
        params: { item: item.name, contribution: f.money(c.contribution), price: f.money(item.sellingPrice) },
        link: `/app/menu/${item.id}`,
      });
    } else if (c.status === 'over' && c.foodCostPct !== null) {
      out.push({
        id: `over-${item.id}`,
        kind: 'foodCostOverTarget',
        severity: 'warning',
        params: {
          item: item.name,
          pct: f.pct(c.foodCostPct),
          target: f.pct(item.targetFoodCostPct),
          price: f.money(item.sellingPrice),
          recommended: f.money(c.recommendedPrice ?? 0),
        },
        link: `/app/menu/${item.id}`,
      });
    }
  }

  // --- Ingredient price changes ---------------------------------------------
  const cutoff = addDays(range.end, -PRICE_CHANGE_WINDOW_DAYS);
  for (const ing of state.ingredients) {
    const h = ing.priceHistory;
    if (h.length < 2) continue;
    const last = h[h.length - 1];
    const prev = h[h.length - 2];
    if (last.date < cutoff || last.date > range.end) continue;
    const change = pctChange(costPerBaseUnit(last), costPerBaseUnit(prev));
    if (change === null || change < PRICE_CHANGE_THRESHOLD) continue;
    const affected = itemsUsingIngredient(ing.id, state.menuItems);
    if (affected.length === 0) continue;
    // Express both prices per the ingredient's current unit for readability.
    const perUnit = (p: typeof last) => costPerBaseUnit(p) * UNIT_DEFS[ing.unit].toBase;
    out.push({
      id: `price-${ing.id}`,
      kind: 'ingredientPriceIncrease',
      severity: affected.length >= 3 ? 'warning' : 'info',
      params: {
        ingredient: ing.name,
        change: f.pct(change),
        from: f.money(perUnit(prev)),
        to: f.money(perUnit(last)),
        unit: f.unitLabel(ing.unit),
        count: affected.length,
        items: affected.map((a) => a.name).join(', '),
      },
      link: '/app/ingredients',
    });
  }

  return out.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
};
