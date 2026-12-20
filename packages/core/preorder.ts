import { WEEKDAYS, type CookProfile, type OrderingMode } from './culinary/cook';
import { isAvailableAt, type ListingAvailability } from './culinary/options';
import type { Inventory, Order, OrderSlot, SellerProfile } from './types';
import { weeklyRemaining } from './weekly-portions';

// ---------------------------------------------------------------------------
// Pre-orders. A seller with a kitchen profile (home cooks, restaurants) sets
// an ordering mode, a minimum lead time, a same-day cutoff, opening hours and
// closed days (SellerProfile.cook). From these the buyer gets 30-minute slots
// for the next 7 days and picks one at checkout:
//   - onDemand: no slot, the order is for now (as before pre-orders existed);
//   - preorder: a slot is required;
//   - both: "as soon as possible" while the kitchen is open, or a slot.
// Times are the device's local time, like isOpenAt: AoSell only runs in
// Germany for now. Slot capacity (maxOrdersPerSlot, maxOrdersPerDay) is
// enforced by the server when the payment starts (createPaymentIntent).
// ---------------------------------------------------------------------------

export const PREORDER_SLOT_MINUTES = 30;
export const PREORDER_HORIZON_DAYS = 7;
/**
 * How far ahead a dish can be pre-ordered: two weeks, so a dish served on
 * one day, or sold out this week, can always be booked for next week.
 */
export const DISH_PREORDER_HORIZON_DAYS = 14;
/** A whole-day slot (home cooks) runs from 00:00 to this time when the dish has no hours. */
export const DAY_SLOT_END = '23:59';

type OrderingSeller = (Pick<SellerProfile, 'cook'> & Partial<Pick<SellerProfile, 'type'>>) | undefined | null;
type OrderingFields = Pick<CookProfile, 'ordering' | 'schedule' | 'closedDates'>;

/** The seller's ordering mode; sellers without a kitchen profile take orders for now only. */
export function sellerOrderingMode(seller: OrderingSeller): OrderingMode {
  return seller?.cook?.ordering.mode ?? 'onDemand';
}

/** Local calendar date "YYYY-MM-DD" (closedDates are local days, not UTC). */
export function localIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function localTime(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function atLocalTime(day: Date, time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const result = new Date(day);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

function isPastCutoff(cook: OrderingFields, now: Date) {
  const cutoff = cook.ordering.dailyCutoff;
  return Boolean(cutoff && localTime(now) >= cutoff);
}

function isKitchenOpenAt(cook: OrderingFields, date: Date) {
  if (cook.closedDates.includes(localIsoDate(date))) return false;
  const day = WEEKDAYS[(date.getDay() + 6) % 7];
  const time = localTime(date);
  return cook.schedule.some((slot) => slot.day === day && slot.opensAt <= time && time < slot.closesAt);
}

/** Whether the buyer may order "as soon as possible" now. */
export function canOrderNow(seller: OrderingSeller, now: Date = new Date()): boolean {
  const mode = sellerOrderingMode(seller);
  if (mode === 'onDemand') return true;
  if (mode === 'preorder' || !seller?.cook) return false;
  // Opening hours are for restaurants and shops: a home cook takes orders whenever, until the daily cutoff.
  if (usesDaySlots(seller)) return !isPastCutoff(seller.cook, now);
  return isKitchenOpenAt(seller.cook, now) && !isPastCutoff(seller.cook, now);
}

/** Whether the buyer can (or must) pick a slot. */
export function offersSlots(seller: OrderingSeller): boolean {
  return sellerOrderingMode(seller) !== 'onDemand';
}

/** Free-to-choose slots from now on, earliest first. Capacity is checked by the server. */
export function availableSlots(seller: OrderingSeller, now: Date = new Date(), horizonDays = PREORDER_HORIZON_DAYS): OrderSlot[] {
  const cook = seller?.cook;
  if (!cook || !offersSlots(seller)) return [];
  return slotsFromSchedule(cook, now, horizonDays);
}

function slotsFromSchedule(cook: OrderingFields, now: Date, horizonDays: number): OrderSlot[] {
  const leadMs = Math.max(cook.ordering.minLeadTimeHours ?? 0, 0) * 3_600_000;
  const earliest = now.getTime() + Math.max(leadMs, PREORDER_SLOT_MINUTES * 60_000);
  const slots: OrderSlot[] = [];

  for (let offset = 0; offset < horizonDays; offset += 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + offset);
    if (cook.closedDates.includes(localIsoDate(day))) continue;
    if (offset === 0 && isPastCutoff(cook, now)) continue;
    const weekday = WEEKDAYS[(day.getDay() + 6) % 7];

    for (const opening of cook.schedule.filter((slot) => slot.day === weekday)) {
      const closes = atLocalTime(day, opening.closesAt).getTime();
      for (let start = atLocalTime(day, opening.opensAt).getTime(); start + PREORDER_SLOT_MINUTES * 60_000 <= closes; start += PREORDER_SLOT_MINUTES * 60_000) {
        if (start < earliest) continue;
        slots.push({ startsAt: new Date(start).toISOString(), endsAt: new Date(start + PREORDER_SLOT_MINUTES * 60_000).toISOString() });
      }
    }
  }
  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export type SlotIssue = 'slotRequired' | 'slotUnavailable';

/** Checks the buyer's choice: undefined = "as soon as possible". */
export function validateSlotChoice(seller: OrderingSeller, slot: OrderSlot | undefined, now: Date = new Date()): SlotIssue | null {
  if (!slot) return canOrderNow(seller, now) ? null : 'slotRequired';
  return availableSlots(seller, now).some((entry) => entry.startsAt === slot.startsAt) ? null : 'slotUnavailable';
}

/** Slots grouped by local day, for the day / time picker. */
export function slotsByDay(slots: readonly OrderSlot[]): { day: string; slots: OrderSlot[] }[] {
  const groups = new Map<string, OrderSlot[]>();
  for (const slot of slots) {
    const day = localIsoDate(new Date(slot.startsAt));
    groups.set(day, [...(groups.get(day) ?? []), slot]);
  }
  return [...groups.entries()].map(([day, entries]) => ({ day, slots: entries }));
}

/** "Tue 12 Dec, 12:00–12:30" in the given BCP 47 locale. */
export function formatSlot(slot: OrderSlot, locale: string) {
  const start = new Date(slot.startsAt);
  if (isWholeDaySlot(slot)) return start.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const day = start.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day}, ${localTime(start)}–${localTime(new Date(slot.endsAt))}`;
}

export function isPreorder(order: Pick<Order, 'scheduledSlot'>) {
  return Boolean(order.scheduledSlot);
}

// ---------------------------------------------------------------------------
// Dishes served on some days only, or sold out for the week, can be
// pre-ordered at any time: the buyer picks a slot on a day the dish is
// served, in a week with portions left, up to two weeks ahead. Restaurants and
// shops offer 30-minute slots in their opening hours; home cooks have no
// opening hours, so the buyer picks a day (within the dish's hours, if any).
// ---------------------------------------------------------------------------

type TimedListing = {
  id: string;
  availability?: ListingAvailability;
  inventory: Pick<Inventory, 'weeklyPortions'>;
  weekSales?: Record<string, number>;
};
export type TimedCartItem = { listing: TimedListing; quantity: number };

/**
 * Home cooks have no opening hours: they get one slot per day (the dish's
 * hours if it has some, else the whole day). Restaurants and shops get
 * 30-minute slots from their opening hours.
 */
export function usesDaySlots(seller: OrderingSeller): boolean {
  return seller?.type === 'individual' || !seller?.cook?.schedule.length;
}

/** A slot covering a whole day ("in the course of the day"), as home cooks get when the dish has no hours. */
export function isWholeDaySlot(slot: OrderSlot): boolean {
  return localTime(new Date(slot.startsAt)) === '00:00' && localTime(new Date(slot.endsAt)) === DAY_SLOT_END;
}

/** One slot per day: the hours shared by every dish, or the whole day. */
function daySlots(seller: OrderingSeller, items: readonly TimedCartItem[], now: Date, horizonDays: number): OrderSlot[] {
  const leadMs = Math.max(seller?.cook?.ordering.minLeadTimeHours ?? 0, 0) * 3_600_000;
  const earliest = now.getTime() + Math.max(leadMs, PREORDER_SLOT_MINUTES * 60_000);
  const from = items.map((item) => item.listing.availability?.from).filter((time): time is string => Boolean(time)).sort().reverse()[0] ?? '00:00';
  const until = items.map((item) => item.listing.availability?.until).filter((time): time is string => Boolean(time)).sort()[0] ?? DAY_SLOT_END;
  if (from >= until) return [];
  const slots: OrderSlot[] = [];
  for (let offset = 0; offset < horizonDays; offset += 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + offset);
    if (seller?.cook?.closedDates.includes(localIsoDate(day))) continue;
    if (offset === 0 && seller?.cook && isPastCutoff(seller.cook, now)) continue;
    const startsAt = atLocalTime(day, from);
    const endsAt = atLocalTime(day, until);
    if (endsAt.getTime() < earliest) continue;
    slots.push({ startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
  }
  return slots;
}

/** Every item can be served from `at` (to `endsAt`): its days and hours, and portions left that week. */
export function itemsServableAt(items: readonly TimedCartItem[], at: Date, endsAt?: Date): boolean {
  const byListing = new Map<string, TimedCartItem>();
  for (const item of items) {
    const known = byListing.get(item.listing.id);
    byListing.set(item.listing.id, { listing: item.listing, quantity: (known?.quantity ?? 0) + item.quantity });
  }
  for (const { listing, quantity } of byListing.values()) {
    if (!isAvailableAt(listing.availability, at)) return false;
    if (endsAt && !isAvailableAt(listing.availability, new Date(endsAt.getTime() - 60_000))) return false;
    const left = weeklyRemaining(listing, at);
    if (left !== undefined && left < quantity) return false;
  }
  return true;
}

export type CartTiming = {
  /** "As soon as possible" is allowed. */
  asapAllowed: boolean;
  /** The buyer sees the "when" choice (the seller offers slots, or a dish needs a pre-order). */
  showWhen: boolean;
  /** One slot per day (home cooks): the buyer picks a day, not a time. */
  byDay: boolean;
  /** Slots that suit every item, earliest first. */
  slots: OrderSlot[];
};

export function cartTiming(seller: OrderingSeller, items: readonly TimedCartItem[], now: Date = new Date()): CartTiming {
  const asapAllowed = canOrderNow(seller, now) && itemsServableAt(items, now);
  const showWhen = offersSlots(seller) || !asapAllowed;
  const byDay = usesDaySlots(seller);
  const candidates = !showWhen
    ? []
    : byDay
      ? daySlots(seller, items, now, DISH_PREORDER_HORIZON_DAYS)
      : slotsFromSchedule(seller!.cook!, now, DISH_PREORDER_HORIZON_DAYS);
  const slots = candidates.filter((slot) => itemsServableAt(items, new Date(slot.startsAt), new Date(slot.endsAt)));
  return { asapAllowed, showWhen, byDay, slots };
}

/** Checks the buyer's choice for a whole cart: undefined = "as soon as possible". */
export function validateCartSlot(
  seller: OrderingSeller,
  items: readonly TimedCartItem[],
  slot: OrderSlot | undefined,
  now: Date = new Date(),
): SlotIssue | null {
  const timing = cartTiming(seller, items, now);
  if (!slot) return timing.asapAllowed ? null : 'slotRequired';
  return timing.slots.some((entry) => entry.startsAt === slot.startsAt) ? null : 'slotUnavailable';
}

export type ListingOrdering = { kind: 'now' } | { kind: 'preorder'; firstSlot: OrderSlot } | { kind: 'unavailable' };

/** How one portion of a dish can be ordered: now, as a pre-order (from its first slot), or not at all. */
export function listingOrdering(seller: OrderingSeller, listing: TimedListing, now: Date = new Date()): ListingOrdering {
  const timing = cartTiming(seller, [{ listing, quantity: 1 }], now);
  if (timing.asapAllowed) return { kind: 'now' };
  return timing.slots[0] ? { kind: 'preorder', firstSlot: timing.slots[0] } : { kind: 'unavailable' };
}
