import type { Dimension, Unit } from './types';

interface UnitDef {
  dimension: Dimension;
  /** How many base units (grams, milliliters, or each) one of this unit equals. */
  toBase: number;
}

// Exact conversion factors (US customary units, US liquid gallon).
export const UNIT_DEFS: Record<Unit, UnitDef> = {
  g: { dimension: 'mass', toBase: 1 },
  kg: { dimension: 'mass', toBase: 1000 },
  oz: { dimension: 'mass', toBase: 28.349523125 },
  lb: { dimension: 'mass', toBase: 453.59237 },
  ml: { dimension: 'volume', toBase: 1 },
  l: { dimension: 'volume', toBase: 1000 },
  fl_oz: { dimension: 'volume', toBase: 29.5735295625 },
  cup: { dimension: 'volume', toBase: 236.5882365 },
  tbsp: { dimension: 'volume', toBase: 14.78676478125 },
  tsp: { dimension: 'volume', toBase: 4.92892159375 },
  gal: { dimension: 'volume', toBase: 3785.411784 },
  unit: { dimension: 'count', toBase: 1 },
};

export const UNITS = Object.keys(UNIT_DEFS) as Unit[];

/** Units that make sense for buying ingredients (the spec's list). */
export const PURCHASE_UNITS: Unit[] = ['lb', 'oz', 'kg', 'g', 'l', 'ml', 'gal', 'unit'];

export function dimensionOf(unit: Unit): Dimension {
  return UNIT_DEFS[unit].dimension;
}

export function areCompatible(a: Unit, b: Unit): boolean {
  return UNIT_DEFS[a].dimension === UNIT_DEFS[b].dimension;
}

/** Units a recipe may use for an ingredient bought in `unit`. */
export function compatibleUnits(unit: Unit): Unit[] {
  return UNITS.filter((u) => areCompatible(u, unit));
}

/**
 * Convert a quantity between units. Returns null when the units measure
 * different things (e.g. pounds and liters) — we never guess a density.
 */
export function convert(quantity: number, from: Unit, to: Unit): number | null {
  if (!areCompatible(from, to)) return null;
  return (quantity * UNIT_DEFS[from].toBase) / UNIT_DEFS[to].toBase;
}
