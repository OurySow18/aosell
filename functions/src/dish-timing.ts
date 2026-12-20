import type { Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

// Mirrors isAvailableAt (packages/core/culinary/options.ts): a dish served on
// some days or hours only (listing.availability) must be ordered for such a
// moment: its pre-order slot, or now when there is none. German time.

const TIME_ZONE = 'Europe/Berlin';
const WEEKDAY_BY_SHORT: Record<string, string> = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };

function berlinMoment(date: Date) {
  const weekday = WEEKDAY_BY_SHORT[date.toLocaleDateString('en-US', { timeZone: TIME_ZONE, weekday: 'short' })];
  const time = date.toLocaleTimeString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });
  return { weekday, time };
}

export function isServedAt(availability: Record<string, any> | undefined, date: Date): boolean {
  if (!availability) return true;
  const { weekday, time } = berlinMoment(date);
  const days = Array.isArray(availability.days) ? availability.days : [];
  if (days.length && !days.includes(weekday)) return false;
  if (typeof availability.from === 'string' && time < availability.from) return false;
  if (typeof availability.until === 'string' && time >= availability.until) return false;
  return true;
}

/** Before taking the money: every dish is served at the order's moment. */
export async function assertDishTiming(db: Firestore, order: Record<string, any>) {
  const at = (order.scheduledSlot?.startsAt?.toDate?.() as Date | undefined) ?? new Date();
  const listingIds = new Set<string>((order.items ?? []).map((item: Record<string, any>) => String(item.listingId ?? '')).filter(Boolean));
  for (const listingId of listingIds) {
    const listing = (await db.collection('listings').doc(listingId).get()).data();
    if (!isServedAt(listing?.availability, at)) throw new HttpsError('failed-precondition', 'dishNotServed');
  }
}
