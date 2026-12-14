// Fictional demo dataset for "Flavors of Cabimas".
// All prices, sales and vendors are invented for demonstration only.
// Records are generated relative to a reference date so filters such as
// "Today" or "Last 30 days" always contain data, and a seeded random number
// generator makes the dataset identical every time the demo is reset.

import { addDays, addMonths, parseISODate, startOfMonth, today } from '../lib/dates';
import type {
  AppState,
  Expense,
  Ingredient,
  IngredientCategory,
  MenuCategory,
  MenuItem,
  PricePoint,
  RevenueRecord,
  SalesChannel,
  Unit,
} from '../lib/types';

export const SCHEMA_VERSION = 1;
const HISTORY_DAYS = 150;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

interface IngredientSeed {
  id: string;
  name: string;
  category: IngredientCategory;
  supplier: string;
  /** Price points as [daysAgo, price]; quantity and unit stay the same. */
  prices: [number, number][];
  qty: number;
  unit: Unit;
}

const INGREDIENTS: IngredientSeed[] = [
  { id: 'ing_chicken', name: 'Chicken (boneless thighs)', category: 'meat', supplier: 'Gulf Breeze Meats (fictional)', prices: [[120, 38], [70, 41], [9, 45]], qty: 20, unit: 'lb' },
  { id: 'ing_beef', name: 'Ground beef 80/20', category: 'meat', supplier: 'Gulf Breeze Meats (fictional)', prices: [[110, 46], [12, 50]], qty: 10, unit: 'lb' },
  { id: 'ing_chuck', name: 'Beef chuck (for shredding)', category: 'meat', supplier: 'Gulf Breeze Meats (fictional)', prices: [[100, 52]], qty: 10, unit: 'lb' },
  { id: 'ing_franks', name: 'Beef franks', category: 'meat', supplier: 'Gulf Breeze Meats (fictional)', prices: [[95, 36]], qty: 48, unit: 'unit' },
  { id: 'ing_avocado', name: 'Avocado', category: 'fruits', supplier: 'Sunrise Produce Co. (fictional)', prices: [[90, 48], [30, 44]], qty: 48, unit: 'unit' },
  { id: 'ing_plantain', name: 'Sweet plantains', category: 'fruits', supplier: 'Sunrise Produce Co. (fictional)', prices: [[90, 22]], qty: 40, unit: 'unit' },
  { id: 'ing_cornflour', name: 'Corn flour (precooked)', category: 'grains', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 24]], qty: 10, unit: 'kg' },
  { id: 'ing_corn', name: 'Sweet corn kernels', category: 'vegetables', supplier: 'Sunrise Produce Co. (fictional)', prices: [[100, 30]], qty: 20, unit: 'lb' },
  { id: 'ing_cheese', name: 'Cheese (queso blanco)', category: 'dairy', supplier: 'Lácteos del Sur (fictional)', prices: [[100, 58]], qty: 10, unit: 'lb' },
  { id: 'ing_eggs', name: 'Eggs', category: 'dairy', supplier: 'Lácteos del Sur (fictional)', prices: [[100, 66]], qty: 180, unit: 'unit' },
  { id: 'ing_rice', name: 'Rice (long grain)', category: 'grains', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 28]], qty: 50, unit: 'lb' },
  { id: 'ing_beans', name: 'Black beans (dry)', category: 'grains', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 36]], qty: 25, unit: 'lb' },
  { id: 'ing_lettuce', name: 'Lettuce', category: 'vegetables', supplier: 'Sunrise Produce Co. (fictional)', prices: [[100, 32]], qty: 24, unit: 'unit' },
  { id: 'ing_tomato', name: 'Tomatoes', category: 'vegetables', supplier: 'Sunrise Produce Co. (fictional)', prices: [[100, 30]], qty: 25, unit: 'lb' },
  { id: 'ing_onion', name: 'Onions', category: 'vegetables', supplier: 'Sunrise Produce Co. (fictional)', prices: [[100, 22]], qty: 50, unit: 'lb' },
  { id: 'ing_oil', name: 'Cooking oil', category: 'oils', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 39]], qty: 4, unit: 'gal' },
  { id: 'ing_mayo', name: 'Mayonnaise', category: 'oils', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 22]], qty: 1, unit: 'gal' },
  { id: 'ing_seasoning', name: 'House seasoning blend', category: 'seasonings', supplier: 'La Despensa Wholesale (fictional)', prices: [[100, 18]], qty: 5, unit: 'lb' },
  { id: 'ing_buns', name: 'Hamburger buns', category: 'grains', supplier: 'Panadería Central (fictional)', prices: [[100, 18]], qty: 48, unit: 'unit' },
  { id: 'ing_hotdogbuns', name: 'Hot dog buns', category: 'grains', supplier: 'Panadería Central (fictional)', prices: [[100, 14]], qty: 48, unit: 'unit' },
  { id: 'ing_tortillas', name: 'Flour tortillas (12")', category: 'grains', supplier: 'Panadería Central (fictional)', prices: [[100, 18]], qty: 72, unit: 'unit' },
  { id: 'ing_containers', name: 'Packaging containers', category: 'packaging', supplier: 'EcoPack Supply (fictional)', prices: [[100, 54], [20, 58]], qty: 250, unit: 'unit' },
];

function buildIngredients(ref: string): Ingredient[] {
  return INGREDIENTS.map((s) => {
    const history: PricePoint[] = s.prices.map(([daysAgo, price]) => ({
      date: addDays(ref, -daysAgo),
      purchasePrice: price,
      purchaseQuantity: s.qty,
      unit: s.unit,
    }));
    const last = history[history.length - 1];
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      supplier: s.supplier,
      purchasePrice: last.purchasePrice,
      purchaseQuantity: s.qty,
      unit: s.unit,
      updatedAt: last.date,
      priceHistory: history,
    };
  });
}

type LineSeed = [ingredientId: string, quantity: number, unit: Unit];

interface MenuSeed {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  servings: number;
  packagingCost: number;
  otherDirectCost: number;
  monthlyUnits: number;
  lines: LineSeed[];
}

const MENU: MenuSeed[] = [
  {
    id: 'menu_reina', name: 'Reina Pepiada Arepa', category: 'arepas',
    description: 'Grilled arepa filled with shredded chicken and avocado salad.',
    price: 10.99, servings: 1, packagingCost: 0, otherDirectCost: 0.32, monthlyUnits: 620,
    lines: [['ing_cornflour', 120, 'g'], ['ing_chicken', 7, 'oz'], ['ing_avocado', 0.75, 'unit'], ['ing_mayo', 1, 'tbsp'], ['ing_onion', 0.5, 'oz'], ['ing_oil', 1, 'tbsp'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_pabellon', name: 'Pabellón Arepa', category: 'arepas',
    description: 'Shredded beef, black beans, sweet plantain and white cheese.',
    price: 12.99, servings: 1, packagingCost: 0, otherDirectCost: 0.38, monthlyUnits: 480,
    lines: [['ing_cornflour', 120, 'g'], ['ing_chuck', 6, 'oz'], ['ing_beans', 2, 'oz'], ['ing_plantain', 0.5, 'unit'], ['ing_cheese', 1, 'oz'], ['ing_oil', 2, 'tbsp'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_cachapa', name: 'Cachapa with Cheese', category: 'mains',
    description: 'Sweet corn pancake folded over fresh white cheese.',
    price: 10.99, servings: 1, packagingCost: 0, otherDirectCost: 0.32, monthlyUnits: 350,
    lines: [['ing_corn', 10, 'oz'], ['ing_cornflour', 40, 'g'], ['ing_cheese', 5, 'oz'], ['ing_eggs', 1, 'unit'], ['ing_oil', 1, 'tbsp'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_empanada', name: 'Beef Empanada', category: 'appetizers',
    description: 'Crispy corn empanada with seasoned ground beef. Recipe yields a batch of 24.',
    price: 4.49, servings: 24, packagingCost: 0.08, otherDirectCost: 0.13, monthlyUnits: 900,
    lines: [['ing_cornflour', 1, 'kg'], ['ing_beef', 3, 'lb'], ['ing_onion', 1, 'lb'], ['ing_tomato', 1, 'lb'], ['ing_oil', 0.5, 'gal'], ['ing_seasoning', 2, 'oz']],
  },
  {
    id: 'menu_burrito', name: 'Chicken Burrito', category: 'mains',
    description: 'Flour tortilla with chicken, rice, black beans, cheese and avocado.',
    price: 12.49, servings: 1, packagingCost: 0, otherDirectCost: 0.36, monthlyUnits: 300,
    lines: [['ing_tortillas', 1, 'unit'], ['ing_chicken', 6, 'oz'], ['ing_rice', 3, 'oz'], ['ing_beans', 2, 'oz'], ['ing_cheese', 1.5, 'oz'], ['ing_lettuce', 0.1, 'unit'], ['ing_tomato', 2, 'oz'], ['ing_avocado', 0.25, 'unit'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_burger', name: 'Classic Burger', category: 'mains',
    description: 'Two beef patties, cheese, lettuce, tomato and house sauce.',
    price: 9.99, servings: 1, packagingCost: 0, otherDirectCost: 0.29, monthlyUnits: 380,
    lines: [['ing_beef', 8, 'oz'], ['ing_buns', 1, 'unit'], ['ing_cheese', 2, 'oz'], ['ing_lettuce', 0.1, 'unit'], ['ing_tomato', 2, 'oz'], ['ing_mayo', 1, 'tbsp'], ['ing_oil', 1, 'tbsp'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_bowl', name: 'Chicken Rice Bowl', category: 'mains',
    description: 'Seasoned chicken over rice and black beans with avocado and corn.',
    price: 13.49, servings: 1, packagingCost: 0, otherDirectCost: 0.39, monthlyUnits: 260,
    lines: [['ing_chicken', 7, 'oz'], ['ing_rice', 4, 'oz'], ['ing_beans', 2.5, 'oz'], ['ing_avocado', 0.5, 'unit'], ['ing_lettuce', 0.15, 'unit'], ['ing_tomato', 3, 'oz'], ['ing_corn', 2, 'oz'], ['ing_oil', 1, 'tbsp'], ['ing_containers', 1, 'unit']],
  },
  {
    id: 'menu_hotdog', name: 'Venezuelan Hot Dog', category: 'mains',
    description: 'Beef frank with cheese, cabbage-style slaw, onions and sauces.',
    price: 8.49, servings: 1, packagingCost: 0, otherDirectCost: 0.25, monthlyUnits: 240,
    lines: [['ing_hotdogbuns', 1, 'unit'], ['ing_franks', 1, 'unit'], ['ing_cheese', 1, 'oz'], ['ing_mayo', 1, 'tbsp'], ['ing_lettuce', 0.05, 'unit'], ['ing_onion', 0.5, 'oz'], ['ing_containers', 1, 'unit']],
  },
];

function buildMenu(ref: string): MenuItem[] {
  return MENU.map((m) => ({
    id: m.id,
    name: m.name,
    category: m.category,
    description: m.description,
    servings: m.servings,
    packagingCost: m.packagingCost,
    otherDirectCost: m.otherDirectCost,
    sellingPrice: m.price,
    targetFoodCostPct: 30,
    monthlyUnits: m.monthlyUnits,
    updatedAt: addDays(ref, -14),
    lines: m.lines.map(([ingredientId, quantity, unit], i) => ({ id: `${m.id}_l${i}`, ingredientId, quantity, unit })),
  }));
}

// Average order value and share of daily orders per channel.
const CHANNELS: { channel: SalesChannel; aov: number; share: number }[] = [
  { channel: 'dineIn', aov: 24.5, share: 0.45 },
  { channel: 'takeout', aov: 19.8, share: 0.3 },
  { channel: 'delivery', aov: 27.4, share: 0.25 },
];

// Day-of-week demand multipliers (Sunday = 0). Mondays are the quietest day.
const DOW = [1.15, 0.6, 0.8, 0.85, 0.95, 1.3, 1.45];

function buildRevenue(ref: string, rand: () => number): RevenueRecord[] {
  const out: RevenueRecord[] = [];
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo--) {
    const date = addDays(ref, -daysAgo);
    const dow = parseISODate(date).getDay();
    // Gentle growth over time: recent weeks are busier than months ago.
    const trend = 1 + (HISTORY_DAYS - daysAgo) * 0.0012;
    const baseOrders = 66 * DOW[dow] * trend;
    for (const ch of CHANNELS) {
      const orders = Math.max(1, Math.round(baseOrders * ch.share * (0.85 + rand() * 0.3)));
      // Delivery order values drift down a little in the most recent month.
      const aovDrift = ch.channel === 'delivery' && daysAgo < 30 ? 0.93 : 1;
      const aov = ch.aov * aovDrift * (0.92 + rand() * 0.16);
      out.push({ id: `rev_${date}_${ch.channel}`, date, totalSales: round2(orders * aov), orders, channel: ch.channel, notes: '' });
    }
    // Occasional catering orders on Saturdays.
    if (dow === 6 && rand() < 0.45) {
      out.push({ id: `rev_${date}_catering`, date, totalSales: round2(420 + rand() * 520), orders: 1, channel: 'catering', notes: 'Fictional catering order' });
    }
  }
  return out;
}

function buildExpenses(ref: string, revenue: RevenueRecord[], rand: () => number): Expense[] {
  const out: Expense[] = [];
  let n = 0;
  const add = (date: string, amount: number, category: Expense['category'], description: string, vendor: string, notes = '') => {
    if (date > ref || date < addDays(ref, -HISTORY_DAYS)) return;
    out.push({ id: `exp_${++n}`, date, amount: round2(amount), category, description, vendor, notes });
  };

  // Monthly fixed costs, for the current month and the five before it.
  for (let m = -5; m <= 0; m++) {
    const month = addMonths(startOfMonth(ref), m);
    const day = (d: number) => addDays(month, d - 1);
    add(day(1), 4800, 'rent', 'Monthly rent', 'Palm Plaza Properties (fictional)');
    add(day(5), 1050 + rand() * 260, 'utilities', 'Electricity', 'City Power & Light (fictional)');
    add(day(6), 140 + rand() * 40, 'utilities', 'Water & sewer', 'County Water (fictional)');
    add(day(3), 420, 'insurance', 'General liability insurance', 'SafeTable Insurance (fictional)');
    add(day(2), 129, 'software', 'Point-of-sale subscription', 'POS provider (fictional)');
    add(day(2), 60, 'software', 'Scheduling & payroll app', 'Shift app (fictional)');
    add(day(10), 450 + rand() * 300, 'marketing', 'Social media ads', 'Social ads (fictional)');
    add(day(18), 180 + rand() * 260, 'maintenance', 'Hood cleaning & repairs', 'KitchenCare Services (fictional)');
    add(day(15), 350, 'other', 'Bookkeeping services', 'Ledger & Co. (fictional)');
  }

  // Bi-weekly payroll on Fridays.
  for (let d = HISTORY_DAYS; d >= 0; d--) {
    const date = addDays(ref, -d);
    const dow = parseISODate(date).getDay();
    if (dow === 5 && d % 14 < 7) add(date, 7700 + rand() * 600, 'payroll', 'Bi-weekly payroll', 'Payroll', 'Wages and payroll taxes');
  }

  // Weekly ingredient purchases (Tuesdays) — slightly higher in the last 6 weeks (chicken price increase).
  for (let d = HISTORY_DAYS; d >= 0; d--) {
    const date = addDays(ref, -d);
    if (parseISODate(date).getDay() !== 2) continue;
    const bump = d < 42 ? 1.12 : 1;
    add(date, (2250 + rand() * 250) * bump, 'ingredients', 'Meat & dairy order', 'Gulf Breeze Meats (fictional)');
    add(date, (980 + rand() * 180) * bump, 'ingredients', 'Produce order', 'Sunrise Produce Co. (fictional)');
    add(addDays(date, 2), 420 + rand() * 90, 'ingredients', 'Dry goods', 'La Despensa Wholesale (fictional)');
  }

  // Packaging every two weeks; growing with delivery and takeout.
  for (let d = HISTORY_DAYS; d >= 0; d -= 14) {
    const growth = d < 35 ? 1.35 : 1;
    add(addDays(ref, -d), (340 + rand() * 60) * growth, 'packaging', 'To-go containers & bags', 'EcoPack Supply (fictional)');
  }

  // Delivery platform commissions: ~20% of delivery sales, charged weekly on Mondays.
  for (let d = HISTORY_DAYS; d >= 0; d--) {
    const date = addDays(ref, -d);
    if (parseISODate(date).getDay() !== 1) continue;
    const weekStart = addDays(date, -7);
    const deliverySales = revenue
      .filter((r) => r.channel === 'delivery' && r.date >= weekStart && r.date < date)
      .reduce((s, r) => s + r.totalSales, 0);
    if (deliverySales > 0) add(date, deliverySales * 0.2, 'deliveryFees', 'Delivery app commissions', 'Delivery platforms (fictional)');
  }

  // Card processing fees: ~2.9% of non-catering sales, settled monthly on the 1st for the prior month.
  for (let m = -5; m <= 0; m++) {
    const month = addMonths(startOfMonth(ref), m);
    const prevMonth = addMonths(month, -1);
    const cardSales = revenue
      .filter((r) => r.channel !== 'catering' && r.date >= prevMonth && r.date < month)
      .reduce((s, r) => s + r.totalSales, 0);
    if (cardSales > 0) add(month, cardSales * 0.029, 'other', 'Card processing fees', 'Payment processor (fictional)');
  }

  // One-off equipment purchase.
  add(addDays(ref, -52), 1890, 'equipment', 'Replacement flat-top griddle', 'Restaurant Supply Depot (fictional)');

  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function createDemoState(ref: string = today()): AppState {
  const rand = mulberry32(20260415);
  const revenue = buildRevenue(ref, rand).sort((a, b) => (a.date < b.date ? 1 : -1));
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      restaurantName: 'Flavors of Cabimas',
      restaurantType: 'restaurant',
      currency: 'USD',
      defaultTargetFoodCostPct: 30,
      language: 'en',
      ownerName: 'Demo Owner',
      ownerEmail: 'demo@kosts.app',
    },
    ingredients: buildIngredients(ref),
    menuItems: buildMenu(ref),
    expenses: buildExpenses(ref, revenue, rand),
    revenue,
  };
}
