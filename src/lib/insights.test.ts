import { describe, expect, it } from 'vitest';
import { createDemoState } from '../data/demo';
import { presetRange } from './dates';
import { generateRuleInsights, type Formatters } from './insights';

const f: Formatters = { money: (n) => n.toFixed(2), pct: (n) => `${n.toFixed(1)}%`, unitLabel: (u) => u };
const REF = '2026-06-17';

describe('rule-based insights', () => {
  it('produces data-backed insights for the demo restaurant', () => {
    const state = createDemoState(REF);
    const kinds = generateRuleInsights(state, presetRange('last30', REF), f).map((i) => i.kind);
    expect(kinds).toContain('foodCostOverTarget'); // Classic Burger
    expect(kinds).toContain('ingredientPriceIncrease'); // chicken
  });

  it('flags expenses exceeding revenue and responds to new data', () => {
    const state = createDemoState(REF);
    const range = presetRange('today', REF);
    state.expenses.push({ id: 'x', date: REF, amount: 1_000_000, category: 'equipment', description: '', vendor: '', notes: '' });
    const kinds = generateRuleInsights(state, range, f).map((i) => i.kind);
    expect(kinds[0]).toBe('expensesExceedRevenue');
  });

  it('only reports what the data supports', () => {
    const state = createDemoState(REF);
    state.revenue = [];
    state.menuItems = [];
    const kinds = generateRuleInsights(state, presetRange('last30', REF), f).map((i) => i.kind);
    expect(kinds).toEqual(['noRevenue']);
  });

  it('chicken price increase affects the three chicken dishes', () => {
    const state = createDemoState(REF);
    const chicken = generateRuleInsights(state, presetRange('last30', REF), f).find((i) => i.id === 'price-ing_chicken');
    expect(chicken?.params.count).toBe(3);
  });
});
