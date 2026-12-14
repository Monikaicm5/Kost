// Core domain types for KOSTS. All money values are stored in the restaurant's
// currency as plain numbers (dollars, not cents) and rounded only for display.

export type Unit =
  | 'g'
  | 'kg'
  | 'oz'
  | 'lb'
  | 'ml'
  | 'l'
  | 'fl_oz'
  | 'cup'
  | 'tbsp'
  | 'tsp'
  | 'gal'
  | 'unit';

export type Dimension = 'mass' | 'volume' | 'count';

export const INGREDIENT_CATEGORIES = [
  'meat',
  'dairy',
  'vegetables',
  'fruits',
  'grains',
  'oils',
  'seasonings',
  'beverages',
  'packaging',
  'other',
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export const MENU_CATEGORIES = ['mains', 'arepas', 'appetizers', 'sides', 'desserts', 'beverages', 'other'] as const;
export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export const EXPENSE_CATEGORIES = [
  'rent',
  'payroll',
  'ingredients',
  'utilities',
  'marketing',
  'insurance',
  'equipment',
  'packaging',
  'maintenance',
  'software',
  'deliveryFees',
  'other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const SALES_CHANNELS = ['dineIn', 'takeout', 'delivery', 'online', 'catering', 'other'] as const;
export type SalesChannel = (typeof SALES_CHANNELS)[number];

export const RESTAURANT_TYPES = ['restaurant', 'foodTruck', 'cafe', 'bakery', 'other'] as const;
export type RestaurantType = (typeof RESTAURANT_TYPES)[number];

export type Language = 'en' | 'es';

/** A snapshot of an ingredient's purchase terms on a given date. */
export interface PricePoint {
  date: string; // YYYY-MM-DD
  purchasePrice: number;
  purchaseQuantity: number;
  unit: Unit;
}

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  supplier: string;
  purchasePrice: number;
  purchaseQuantity: number;
  unit: Unit;
  updatedAt: string; // YYYY-MM-DD
  /** Oldest first. The last entry always mirrors the current purchase terms. */
  priceHistory: PricePoint[];
}

export interface RecipeLine {
  id: string;
  ingredientId: string;
  quantity: number;
  unit: Unit;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  lines: RecipeLine[];
  /** Number of servings the recipe quantities produce (recipe yield). */
  servings: number;
  /** Extra packaging cost per serving not captured by packaging-category ingredients. */
  packagingCost: number;
  /** Other direct cost per serving (e.g. card fees, garnish). */
  otherDirectCost: number;
  sellingPrice: number;
  /** Target food cost as a percentage, e.g. 30 for 30%. */
  targetFoodCostPct: number;
  /** Owner's estimate of units sold per month. Optional; 0 means unknown. */
  monthlyUnits: number;
  updatedAt: string;
}

export interface Expense {
  id: string;
  date: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  vendor: string;
  notes: string;
}

export interface RevenueRecord {
  id: string;
  date: string;
  totalSales: number;
  orders: number;
  channel: SalesChannel;
  notes: string;
}

export interface Settings {
  restaurantName: string;
  restaurantType: RestaurantType;
  currency: string;
  defaultTargetFoodCostPct: number;
  language: Language;
  ownerName: string;
  ownerEmail: string;
}

export interface AppState {
  schemaVersion: number;
  settings: Settings;
  ingredients: Ingredient[];
  menuItems: MenuItem[];
  expenses: Expense[];
  revenue: RevenueRecord[];
}
