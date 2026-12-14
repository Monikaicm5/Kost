import type { Granularity } from '../../lib/dates';
import type { Fmt } from '../../lib/format';

export function bucketLabel(key: string, g: Granularity, fmt: Fmt): string {
  return g === 'month' ? fmt.month(key) : fmt.shortDate(key);
}
