import { describe, expect, it } from 'vitest';
import { convert, areCompatible } from './units';
import { costMenuItem, costPerUnit, indexIngredients, pctChange, roundMoney, safeDivide, summarize } from './finance';
import type { Ingredient, MenuItem } from './types';

const ing = (over: Partial<Ingredient>): Ingredient => ({
  id: 'i1', name: 'Chicken', category: 'meat', supplier: '', purchasePrice: 45, purchaseQuantity: 20, unit: 'lb',
  updatedAt: '2026-01-01', priceHistory: [], ...over,
});

const item = (over: Partial<MenuItem>): MenuItem => ({
  id: 'm1', name: 'Test', category: 'mains', description: '', lines: [], servings: 1, packagingCost: 0,
  otherDirectCost: 0, sellingPrice: 10, targetFoodCostPct: 30, monthlyUnits: 0, updatedAt: '2026-01-01', ...over,
});

describe('unit conversion', () => {
  it('converts mass units exactly', () => {
    expect(convert(1, 'lb', 'oz')).toBeCloseTo(16, 10);
    expect(convert(1, 'kg', 'g')).toBe(1000);
    expect(convert(1, 'lb', 'g')).toBeCloseTo(453.59237, 8);
    expect(convert(500, 'g', 'kg')).toBe(0.5);
  });
  it('converts volume units exactly', () => {
    expect(convert(1, 'gal', 'l')).toBeCloseTo(3.785411784, 9);
    expect(convert(1, 'cup', 'tbsp')).toBeCloseTo(16, 10);
    expect(convert(1, 'tbsp', 'tsp')).toBeCloseTo(3, 10);
    expect(convert(1, 'gal', 'fl_oz')).toBeCloseTo(128, 9);
  });
  it('refuses to convert between different dimensions', () => {
    expect(convert(1, 'lb', 'l')).toBeNull();
    expect(convert(1, 'unit', 'g')).toBeNull();
    expect(areCompatible('oz', 'kg')).toBe(true);
  });
});

describe('cost calculations', () => {
  it('cost per unit = price ÷ quantity, safe when quantity is 0', () => {
    expect(costPerUnit({ purchasePrice: 45, purchaseQuantity: 20 })).toBe(2.25);
    expect(costPerUnit({ purchasePrice: 45, purchaseQuantity: 0 })).toBe(0);
  });

  it('costs a recipe with unit conversion and yield', () => {
    const chicken = ing({});
    // 8 oz of chicken at $2.25/lb = $1.125, recipe yields 2 servings → $0.5625 per serving.
    const m = item({ lines: [{ id: 'l', ingredientId: 'i1', quantity: 8, unit: 'oz' }], servings: 2, sellingPrice: 5, targetFoodCostPct: 25 });
    const c = costMenuItem(m, indexIngredients([chicken]));
    expect(c.batchIngredientCost).toBeCloseTo(1.125, 10);
    expect(c.ingredientCostPerServing).toBeCloseTo(0.5625, 10);
    expect(c.foodCostPct).toBeCloseTo(11.25, 10);
    expect(c.foodCostMargin).toBeCloseTo(88.75, 10);
    expect(c.recommendedPrice).toBeCloseTo(2.25, 10);
    expect(c.contribution).toBeCloseTo(4.4375, 10);
    expect(c.status).toBe('ok');
  });

  it('treats packaging-category ingredients as packaging, not food cost', () => {
    const box = ing({ id: 'box', category: 'packaging', purchasePrice: 50, purchaseQuantity: 250, unit: 'unit' });
    const chicken = ing({});
    const m = item({
      lines: [
        { id: 'a', ingredientId: 'i1', quantity: 1, unit: 'lb' },
        { id: 'b', ingredientId: 'box', quantity: 1, unit: 'unit' },
      ],
      packagingCost: 0.1, otherDirectCost: 0.3, sellingPrice: 10,
    });
    const c = costMenuItem(m, indexIngredients([chicken, box]));
    expect(c.ingredientCostPerServing).toBeCloseTo(2.25, 10);
    expect(c.packagingCostPerServing).toBeCloseTo(0.3, 10);
    expect(c.totalDirectCostPerServing).toBeCloseTo(2.85, 10);
    expect(c.contribution).toBeCloseTo(7.15, 10);
    expect(c.foodCostPct).toBeCloseTo(22.5, 10);
  });

  it('price changes flow through to recipe cost', () => {
    const m = item({ lines: [{ id: 'a', ingredientId: 'i1', quantity: 1, unit: 'lb' }] });
    const before = costMenuItem(m, indexIngredients([ing({ purchasePrice: 40 })]));
    const after = costMenuItem(m, indexIngredients([ing({ purchasePrice: 60 })]));
    expect(before.ingredientCostPerServing).toBe(2);
    expect(after.ingredientCostPerServing).toBe(3);
  });

  it('flags statuses: near, over, negative, and no price', () => {
    const idx = indexIngredients([ing({ purchasePrice: 20, purchaseQuantity: 1, unit: 'lb' })]);
    const line = (q: number) => [{ id: 'a', ingredientId: 'i1', quantity: q, unit: 'lb' as const }];
    expect(costMenuItem(item({ lines: line(0.14), sellingPrice: 10 }), idx).status).toBe('near'); // 28%
    expect(costMenuItem(item({ lines: line(0.2), sellingPrice: 10 }), idx).status).toBe('over'); // 40%
    expect(costMenuItem(item({ lines: line(0.6), sellingPrice: 10 }), idx).status).toBe('negative');
    const noPrice = costMenuItem(item({ lines: line(0.1), sellingPrice: 0 }), idx);
    expect(noPrice.status).toBe('noPrice');
    expect(noPrice.foodCostPct).toBeNull();
  });

  it('reports incompatible units and missing ingredients instead of guessing', () => {
    const m = item({ lines: [{ id: 'a', ingredientId: 'i1', quantity: 1, unit: 'l' }, { id: 'b', ingredientId: 'gone', quantity: 1, unit: 'g' }] });
    const c = costMenuItem(m, indexIngredients([ing({})]));
    expect(c.lines.map((l) => l.issue)).toEqual(['incompatibleUnit', 'missingIngredient']);
    expect(c.hasIssues).toBe(true);
    expect(c.ingredientCostPerServing).toBe(0);
  });
});

describe('helpers', () => {
  it('rounds money consistently', () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(2.675)).toBe(2.68);
    expect(roundMoney(NaN)).toBe(0);
  });
  it('never divides by zero', () => {
    expect(safeDivide(1, 0)).toBeNull();
    expect(pctChange(10, 0)).toBeNull();
    expect(pctChange(110, 100)).toBeCloseTo(10, 10);
  });
  it('summarizes a period on a cash basis', () => {
    const s = summarize(
      [
        { id: 'r1', date: '2026-03-01', totalSales: 1000, orders: 40, channel: 'dineIn', notes: '' },
        { id: 'r2', date: '2026-03-05', totalSales: 500, orders: 10, channel: 'delivery', notes: '' },
        { id: 'r3', date: '2026-04-01', totalSales: 999, orders: 1, channel: 'delivery', notes: '' },
      ],
      [{ id: 'e1', date: '2026-03-03', amount: 1200, category: 'rent', description: '', vendor: '', notes: '' }],
      '2026-03-01',
      '2026-03-31',
    );
    expect(s.revenue).toBe(1500);
    expect(s.expenses).toBe(1200);
    expect(s.operatingProfit).toBe(300);
    expect(s.operatingMargin).toBeCloseTo(20, 10);
    expect(s.averageOrderValue).toBe(30);
    expect(s.expenseRatio).toBeCloseTo(80, 10);
  });
  it('handles an empty period without NaN', () => {
    const s = summarize([], [], '2026-03-01', '2026-03-31');
    expect(s.operatingMargin).toBeNull();
    expect(s.averageOrderValue).toBeNull();
  });
});
