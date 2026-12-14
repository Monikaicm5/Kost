// Chart colors come from a validated, colorblind-safe categorical palette
// (adjacent slots 1–2 separate under all common color-vision deficiencies).
// Brand purple/pink are reserved for UI accents so they never read as a data series.
export const VIZ = {
  revenue: '#257de0',
  expenses: '#f47230',
  single: '#257de0',
  negative: '#dc3c3d',
  grid: '#ecece6',
  axis: '#5c5c57',
  surface: '#ffffff',
};

export const AXIS_TICK = { fill: VIZ.axis, fontSize: 12 } as const;
