import { WEEKDAYS, type CookProfile, type OrderingMode } from './culinary/cook';
import type { Order, OrderSlot, SellerProfile } from './types';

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

type OrderingSeller = Pick<SellerProfile, 'cook'> | undefined | null;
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
  const day = start.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day}, ${localTime(start)}–${localTime(new Date(slot.endsAt))}`;
}

export function isPreorder(order: Pick<Order, 'scheduledSlot'>) {
  return Boolean(order.scheduledSlot);
}
