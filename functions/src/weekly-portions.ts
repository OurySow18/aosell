import { FieldPath, FieldValue, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

// Mirrors packages/core/weekly-portions.ts (functions cannot import the app
// packages): keep weekKey identical in both files.

const TIME_ZONE = 'Europe/Berlin';

/** Orders in these statuses use up portions (paid or in progress). */
export const PORTION_STATUSES = new Set(['paid', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']);

export function weekKey(date: Date): string {
  const [year, month, day] = date
    .toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
    .split('-')
    .map(Number);
  const local = new Date(Date.UTC(year, month - 1, day));
  const weekday = local.getUTCDay() || 7;
  local.setUTCDate(local.getUTCDate() + 4 - weekday);
  const isoYear = local.getUTCFullYear();
  const firstDay = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((local.getTime() - firstDay.getTime()) / 86_400_000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** The week an order is for: its pre-order slot, else the day it was placed. */
export function orderWeek(order: Record<string, any>): string {
  const slot = order.scheduledSlot?.startsAt?.toDate?.() as Date | undefined;
  const created = order.createdAt?.toDate?.() as Date | undefined;
  return weekKey(slot ?? created ?? new Date());
}

/** Portions per listing in an order. */
function portionsByListing(order: Record<string, any>): Map<string, number> {
  const totals = new Map<string, number>();
  for (const item of order.items ?? []) {
    const listingId = String(item.listingId ?? '');
    const quantity = Number(item.quantity ?? 0);
    if (listingId && quantity > 0) totals.set(listingId, (totals.get(listingId) ?? 0) + quantity);
  }
  return totals;
}

/**
 * Before taking the money: refuses an order that would go over a dish's
 * portions for its week. The order itself is not counted yet (it counts once
 * paid), so its own portions are added here.
 */
export async function assertWeeklyPortions(db: Firestore, order: Record<string, any>) {
  const week = orderWeek(order);
  for (const [listingId, quantity] of portionsByListing(order)) {
    const listing = (await db.collection('listings').doc(listingId).get()).data();
    const limit = Number(listing?.inventory?.weeklyPortions ?? 0);
    if (!limit) continue;
    const sold = Number(listing?.weekSales?.[week] ?? 0);
    if (sold + quantity > limit) throw new HttpsError('resource-exhausted', 'weekFull');
  }
}

/**
 * Keeps listing.weekSales in step with an order's status: its portions are
 * added when it becomes paid and removed when it is cancelled or refunded.
 * Old weeks are dropped so the map stays small.
 */
export async function countOrderPortions(db: Firestore, before: Record<string, any> | undefined, after: Record<string, any> | undefined) {
  const wasCounted = before ? PORTION_STATUSES.has(String(before.status)) : false;
  const isCounted = after ? PORTION_STATUSES.has(String(after.status)) : false;
  if (wasCounted === isCounted) return;

  const order = (isCounted ? after : before) as Record<string, any>;
  const sign = isCounted ? 1 : -1;
  const week = orderWeek(order);
  const oldestKept = weekKey(new Date(Date.now() - 8 * 7 * 86_400_000));

  for (const [listingId, quantity] of portionsByListing(order)) {
    const ref = db.collection('listings').doc(listingId);
    const listing = (await ref.get()).data();
    if (!listing) continue;
    const update: unknown[] = [new FieldPath('weekSales', week), FieldValue.increment(sign * quantity)];
    for (const key of Object.keys(listing.weekSales ?? {})) {
      if (key < oldestKept) update.push(new FieldPath('weekSales', key), FieldValue.delete());
    }
    await (ref.update as (...args: unknown[]) => Promise<unknown>)(...update);
  }
}
