// Portions per week: a cook says how many portions of a dish they can make
// each week (inventory.weeklyPortions). The server counts the portions of
// paid orders per week in listing.weekSales (functions/src/weekly-portions.ts
// mirrors weekKey) and refuses a payment that would go over.
// Weeks run Monday to Sunday, German time; the count starts again each Monday.

import type { Inventory } from './types';

const TIME_ZONE = 'Europe/Berlin';

/** ISO week of a moment, in German time: "2026-W51". */
export function weekKey(date: Date): string {
  const [year, month, day] = date
    .toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
    .split('-')
    .map(Number);
  // ISO 8601: the week belongs to the year of its Thursday.
  const local = new Date(Date.UTC(year, month - 1, day));
  const weekday = local.getUTCDay() || 7;
  local.setUTCDate(local.getUTCDate() + 4 - weekday);
  const isoYear = local.getUTCFullYear();
  const firstDay = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((local.getTime() - firstDay.getTime()) / 86_400_000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** The weekly limit, or undefined when the dish has none. */
export function weeklyLimit(inventory: Pick<Inventory, 'weeklyPortions'>): number | undefined {
  const limit = inventory.weeklyPortions;
  return typeof limit === 'number' && limit > 0 ? Math.floor(limit) : undefined;
}

/**
 * Portions still available in the week of `at` (now by default), or undefined
 * when the dish has no weekly limit.
 */
export function weeklyRemaining(
  listing: { inventory: Pick<Inventory, 'weeklyPortions'>; weekSales?: Record<string, number> },
  at: Date = new Date(),
): number | undefined {
  const limit = weeklyLimit(listing.inventory);
  if (limit === undefined) return undefined;
  const sold = listing.weekSales?.[weekKey(at)] ?? 0;
  return Math.max(0, limit - sold);
}
