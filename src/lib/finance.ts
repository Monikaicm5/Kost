import { convert, UNIT_DEFS } from './units';
import type { Expense, Ingredient, MenuItem, PricePoint, RevenueRecord } from './types';

/** Round to cents. Used for display and for values we persist from user input. */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Safe division: returns null instead of Infinity/NaN. */
export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  return numerator / denominator;
}

/** Ingredient cost per unit = Purchase price ÷ Purchase quantity (in the purchase unit). */
export function costPerUnit(ing: Pick<Ingredient, 'purchasePrice' | 'purchaseQuantity'>): number {
  return safeDivide(ing.purchasePrice, ing.purchaseQuantity) ?? 0;
}

/** Cost per base unit (per gram, per milliliter or per each) — lets us compare prices across units. */
export function costPerBaseUnit(p: Pick<PricePoint, 'purchasePrice' | 'purchaseQuantity' | 'unit'>): number {
  return safeDivide(p.purchasePrice, p.purchaseQuantity * UNIT_DEFS[p.unit].toBase) ?? 0;
}

export type LineIssue = 'missingIngredient' | 'incompatibleUnit';

export interface LineCost {
  lineId: string;
  ingredient?: Ingredient;
  /** Cost of the quantity used in the whole recipe batch. */
  cost: number;
  isPackaging: boolean;
  issue?: LineIssue;
}

export type MarginStatus = 'ok' | 'near' | 'over' | 'negative' | 'noPrice';

export interface MenuItemCost {
  lines: LineCost[];
  /** Batch totals (whole recipe). */
  batchIngredientCost: number;
  batchPackagingCost: number;
  /** Per-serving figures. */
  ingredientCostPerServing: number;
  packagingCostPerServing: number;
  otherDirectCostPerServing: number;
  totalDirectCostPerServing: number;
  /** Selling price − total direct costs per serving. NOT net profit. */
  contribution: number;
  /** Ingredient cost per serving ÷ selling price × 100. null if no price. */
  foodCostPct: number | null;
  /** (Selling price − ingredient cost per serving) ÷ selling price × 100. */
  foodCostMargin: number | null;
  /** Ingredient cost per serving ÷ target (as decimal). null if no target. */
  recommendedPrice: number | null;
  status: MarginStatus;
  hasIssues: boolean;
}

/** Percentage points below target at which an item is flagged as "approaching". */
export const NEAR_TARGET_BAND = 3;

export function costRecipeLine(
  line: MenuItem['lines'][number],
  ingredientsById: Map<string, Ingredient>,
): LineCost {
  const ingredient = ingredientsById.get(line.ingredientId);
  if (!ingredient) return { lineId: line.id, cost: 0, isPackaging: false, issue: 'missingIngredient' };
  const qtyInPurchaseUnit = convert(line.quantity, line.unit, ingredient.unit);
  const isPackaging = ingredient.category === 'packaging';
  if (qtyInPurchaseUnit === null) {
    return { lineId: line.id, ingredient, cost: 0, isPackaging, issue: 'incompatibleUnit' };
  }
  // Ingredient cost used in recipe = cost per unit × quantity used (after unit conversion)
  return { lineId: line.id, ingredient, cost: costPerUnit(ingredient) * qtyInPurchaseUnit, isPackaging };
}

/**
 * Full cost breakdown for one menu item. Ingredients in the "packaging" category
 * count as packaging cost, not food cost, so containers don't inflate food cost %.
 */
export function costMenuItem(item: MenuItem, ingredientsById: Map<string, Ingredient>): MenuItemCost {
  const lines = item.lines.map((l) => costRecipeLine(l, ingredientsById));
  const servings = item.servings > 0 ? item.servings : 1;
  const batchIngredientCost = lines.filter((l) => !l.isPackaging).reduce((s, l) => s + l.cost, 0);
  const batchPackagingCost = lines.filter((l) => l.isPackaging).reduce((s, l) => s + l.cost, 0);

  const ingredientCostPerServing = batchIngredientCost / servings;
  const packagingCostPerServing = batchPackagingCost / servings + Math.max(0, item.packagingCost || 0);
  const otherDirectCostPerServing = Math.max(0, item.otherDirectCost || 0);
  const totalDirectCostPerServing = ingredientCostPerServing + packagingCostPerServing + otherDirectCostPerServing;

  const price = item.sellingPrice > 0 ? item.sellingPrice : 0;
  const contribution = price - totalDirectCostPerServing;
  const foodCostRatio = safeDivide(ingredientCostPerServing, price);
  const foodCostPct = foodCostRatio === null ? null : foodCostRatio * 100;
  const foodCostMargin = foodCostRatio === null ? null : (1 - foodCostRatio) * 100;
  const target = item.targetFoodCostPct > 0 ? item.targetFoodCostPct : 0;
  const recommendedPrice = target > 0 ? ingredientCostPerServing / (target / 100) : null;

  let status: MarginStatus;
  if (price <= 0) status = 'noPrice';
  else if (contribution < 0) status = 'negative';
  else if (foodCostPct !== null && target > 0 && foodCostPct > target) status = 'over';
  else if (foodCostPct !== null && target > 0 && foodCostPct >= target - NEAR_TARGET_BAND) status = 'near';
  else status = 'ok';

  return {
    lines,
    batchIngredientCost,
    batchPackagingCost,
    ingredientCostPerServing,
    packagingCostPerServing,
    otherDirectCostPerServing,
    totalDirectCostPerServing,
    contribution,
    foodCostPct,
    foodCostMargin,
    recommendedPrice,
    status,
    hasIssues: lines.some((l) => l.issue),
  };
}

export function indexIngredients(ingredients: Ingredient[]): Map<string, Ingredient> {
  return new Map(ingredients.map((i) => [i.id, i]));
}

/** Menu items that use a given ingredient. */
export function itemsUsingIngredient(ingredientId: string, menuItems: MenuItem[]): MenuItem[] {
  return menuItems.filter((m) => m.lines.some((l) => l.ingredientId === ingredientId));
}

// ---------------------------------------------------------------------------
// Period summaries (cash basis: recorded revenue minus recorded expenses)
// ---------------------------------------------------------------------------

export interface PeriodSummary {
  revenue: number;
  orders: number;
  expenses: number;
  /** Revenue − expenses, using recorded records only. */
  operatingProfit: number;
  /** Operating profit ÷ revenue × 100. null without revenue. */
  operatingMargin: number | null;
  /** Total sales ÷ number of orders. null without orders. */
  averageOrderValue: number | null;
  /** Expenses ÷ revenue × 100. */
  expenseRatio: number | null;
  revenueRecords: number;
  expenseRecords: number;
}

export function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function summarize(
  revenue: RevenueRecord[],
  expenses: Expense[],
  start: string,
  end: string,
): PeriodSummary {
  const rev = revenue.filter((r) => inRange(r.date, start, end));
  const exp = expenses.filter((e) => inRange(e.date, start, end));
  const totalRevenue = rev.reduce((s, r) => s + r.totalSales, 0);
  const orders = rev.reduce((s, r) => s + r.orders, 0);
  const totalExpenses = exp.reduce((s, e) => s + e.amount, 0);
  const profit = totalRevenue - totalExpenses;
  const margin = safeDivide(profit, totalRevenue);
  const aov = safeDivide(totalRevenue, orders);
  const ratio = safeDivide(totalExpenses, totalRevenue);
  return {
    revenue: totalRevenue,
    orders,
    expenses: totalExpenses,
    operatingProfit: profit,
    operatingMargin: margin === null ? null : margin * 100,
    averageOrderValue: aov,
    expenseRatio: ratio === null ? null : ratio * 100,
    revenueRecords: rev.length,
    expenseRecords: exp.length,
  };
}

/** Percentage change from `previous` to `current`. null when previous is 0. */
export function pctChange(current: number, previous: number): number | null {
  const r = safeDivide(current - previous, Math.abs(previous));
  return r === null ? null : r * 100;
}

/** Average food cost % across priced menu items (simple mean). */
export function averageFoodCostPct(costs: MenuItemCost[]): number | null {
  const pcts = costs.map((c) => c.foodCostPct).filter((p): p is number => p !== null);
  if (pcts.length === 0) return null;
  return pcts.reduce((s, p) => s + p, 0) / pcts.length;
}
