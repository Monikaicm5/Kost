import { createDemoState } from '../data/demo';
import { today } from '../lib/dates';
import { itemsUsingIngredient, roundMoney } from '../lib/finance';
import { newId } from '../lib/id';
import type { Expense, Ingredient, MenuItem, RevenueRecord, Settings } from '../lib/types';
import { getState, replaceState, setState } from './store';

// ---------------------------------------------------------------------------
// Ingredients
// ---------------------------------------------------------------------------

export type IngredientInput = Pick<
  Ingredient,
  'name' | 'category' | 'supplier' | 'purchasePrice' | 'purchaseQuantity' | 'unit'
>;

export function addIngredient(input: IngredientInput): Ingredient {
  const date = today();
  const ing: Ingredient = {
    ...input,
    name: input.name.trim(),
    supplier: input.supplier.trim(),
    purchasePrice: roundMoney(input.purchasePrice),
    id: newId('ing'),
    updatedAt: date,
    priceHistory: [
      { date, purchasePrice: roundMoney(input.purchasePrice), purchaseQuantity: input.purchaseQuantity, unit: input.unit },
    ],
  };
  setState((s) => ({ ...s, ingredients: [ing, ...s.ingredients] }));
  return ing;
}

/**
 * Update an ingredient. When the purchase terms change, a price-history point
 * is recorded (one per day: a second change on the same day replaces it).
 * Recipes reference ingredients by id, so every dependent menu item is
 * recalculated automatically on the next render.
 */
export function updateIngredient(id: string, input: IngredientInput): void {
  setState((s) => ({
    ...s,
    ingredients: s.ingredients.map((ing) => {
      if (ing.id !== id) return ing;
      const price = roundMoney(input.purchasePrice);
      const termsChanged =
        price !== ing.purchasePrice || input.purchaseQuantity !== ing.purchaseQuantity || input.unit !== ing.unit;
      const date = today();
      let history = ing.priceHistory;
      if (termsChanged) {
        const point = { date, purchasePrice: price, purchaseQuantity: input.purchaseQuantity, unit: input.unit };
        const last = history[history.length - 1];
        // A second change on the same day replaces today's point.
        const base = last && last.date === date ? history.slice(0, -1) : history;
        const prev = base[base.length - 1];
        const sameAsPrev =
          prev && prev.purchasePrice === price && prev.purchaseQuantity === point.purchaseQuantity && prev.unit === point.unit;
        history = sameAsPrev ? base : [...base, point];
      }
      return {
        ...ing,
        ...input,
        name: input.name.trim(),
        supplier: input.supplier.trim(),
        purchasePrice: price,
        updatedAt: termsChanged ? date : ing.updatedAt,
        priceHistory: history,
      };
    }),
  }));
}

/** Refuses to delete an ingredient still used by recipes; returns their names instead. */
export function deleteIngredient(id: string): { ok: true } | { ok: false; usedBy: string[] } {
  const usedBy = itemsUsingIngredient(id, getState().menuItems).map((m) => m.name);
  if (usedBy.length > 0) return { ok: false, usedBy };
  setState((s) => ({ ...s, ingredients: s.ingredients.filter((i) => i.id !== id) }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Menu items
// ---------------------------------------------------------------------------

export function saveMenuItem(item: MenuItem): MenuItem {
  const clean: MenuItem = {
    ...item,
    name: item.name.trim(),
    description: item.description.trim(),
    sellingPrice: roundMoney(item.sellingPrice),
    packagingCost: roundMoney(item.packagingCost),
    otherDirectCost: roundMoney(item.otherDirectCost),
    updatedAt: today(),
  };
  setState((s) => {
    const exists = s.menuItems.some((m) => m.id === clean.id);
    return {
      ...s,
      menuItems: exists ? s.menuItems.map((m) => (m.id === clean.id ? clean : m)) : [...s.menuItems, clean],
    };
  });
  return clean;
}

export function setMenuItemPrice(id: string, price: number): void {
  setState((s) => ({
    ...s,
    menuItems: s.menuItems.map((m) => (m.id === id ? { ...m, sellingPrice: roundMoney(price), updatedAt: today() } : m)),
  }));
}

export function setAllTargets(targetPct: number): void {
  setState((s) => ({ ...s, menuItems: s.menuItems.map((m) => ({ ...m, targetFoodCostPct: targetPct })) }));
}

export function deleteMenuItem(id: string): void {
  setState((s) => ({ ...s, menuItems: s.menuItems.filter((m) => m.id !== id) }));
}

// ---------------------------------------------------------------------------
// Expenses & revenue
// ---------------------------------------------------------------------------

const byDateDesc = <T extends { date: string }>(a: T, b: T) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

export function saveExpense(e: Omit<Expense, 'id'> & { id?: string }): void {
  const clean: Expense = {
    ...e,
    id: e.id ?? newId('exp'),
    amount: roundMoney(e.amount),
    description: e.description.trim(),
    vendor: e.vendor.trim(),
    notes: e.notes.trim(),
  };
  setState((s) => {
    const exists = s.expenses.some((x) => x.id === clean.id);
    const list = exists ? s.expenses.map((x) => (x.id === clean.id ? clean : x)) : [clean, ...s.expenses];
    return { ...s, expenses: [...list].sort(byDateDesc) };
  });
}

export function deleteExpense(id: string): void {
  setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }));
}

export function saveRevenue(r: Omit<RevenueRecord, 'id'> & { id?: string }): void {
  const clean: RevenueRecord = {
    ...r,
    id: r.id ?? newId('rev'),
    totalSales: roundMoney(r.totalSales),
    orders: Math.round(r.orders),
    notes: r.notes.trim(),
  };
  setState((s) => {
    const exists = s.revenue.some((x) => x.id === clean.id);
    const list = exists ? s.revenue.map((x) => (x.id === clean.id ? clean : x)) : [clean, ...s.revenue];
    return { ...s, revenue: [...list].sort(byDateDesc) };
  });
}

export function deleteRevenue(id: string): void {
  setState((s) => ({ ...s, revenue: s.revenue.filter((r) => r.id !== id) }));
}

// ---------------------------------------------------------------------------
// Settings & demo
// ---------------------------------------------------------------------------

export function updateSettings(patch: Partial<Settings>): void {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

/** Restore the original fictional dataset, keeping the visitor's language choice. */
export function resetDemo(): void {
  const lang = getState().settings.language;
  const fresh = createDemoState();
  fresh.settings.language = lang;
  replaceState(fresh);
}
