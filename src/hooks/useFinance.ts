import { useMemo } from 'react';
import { useI18n } from '../i18n';
import { costMenuItem, indexIngredients, type MenuItemCost } from '../lib/finance';
import type { DateRange } from '../lib/dates';
import { generateRuleInsights, type Formatters } from '../lib/insights';
import type { MenuItem } from '../lib/types';
import { useAppState } from '../store/store';

export interface CostedItem {
  item: MenuItem;
  cost: MenuItemCost;
}

/** Every menu item with its live cost breakdown. Recomputes whenever ingredients or recipes change. */
export function useMenuCosts(): CostedItem[] {
  const { menuItems, ingredients } = useAppState();
  return useMemo(() => {
    const idx = indexIngredients(ingredients);
    return menuItems.map((item) => ({ item, cost: costMenuItem(item, idx) }));
  }, [menuItems, ingredients]);
}

export function useInsights(range: DateRange) {
  const state = useAppState();
  const { fmt, t } = useI18n();
  return useMemo(() => {
    const f: Formatters = { money: fmt.money, pct: fmt.pct, unitLabel: (u) => t(`units.${u}`) };
    return generateRuleInsights(state, range, f);
  }, [state, range, fmt, t]);
}
