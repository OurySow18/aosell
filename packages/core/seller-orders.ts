import { sortAllergens, type Allergen } from './culinary/allergens';
import { canPublishFood } from './culinary/food';
import { canPublishProduct } from './product';
import { listingNeedsFoodDetails } from './seller-types';
import { isPickupOrder } from './fulfilment';
import { weeklyRemaining } from './weekly-portions';
import type { Listing, Order, OrderStatus } from './types';

// ---------------------------------------------------------------------------
// Seller side of an order: the stages a seller sees, the actions they can
// take, what they earn, and their sales figures. Shared by the seller app and
// the seller center of the customer app.
// ---------------------------------------------------------------------------

/** AoSell's cut of the items subtotal (decided 2026-12-09). */
export const SELLER_COMMISSION_RATE = 0.15;

/** Preparation times offered when accepting an order, in minutes. */
export const PREP_TIME_CHOICES = [10, 15, 25, 40] as const;
export const DEFAULT_PREP_MINUTES = 15;

export type SellerOrderStage =
  | 'awaitingPayment'
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'onTheWay'
  | 'done'
  | 'canceled';

type StageFields = Pick<Order, 'status' | 'readyAt'>;

/** 'ready' has no status of its own: it is 'preparing' with readyAt set. */
export function sellerOrderStage(order: StageFields): SellerOrderStage {
  switch (order.status) {
    case 'created':
    case 'pending_payment':
      return 'awaitingPayment';
    case 'paid':
      return 'new';
    case 'confirmed':
      return 'accepted';
    case 'preparing':
      return order.readyAt ? 'ready' : 'preparing';
    case 'out_for_delivery':
      return 'onTheWay';
    case 'delivered':
      return 'done';
    default:
      return 'canceled';
  }
}

export type LiveColumn = 'new' | 'accepted' | 'preparing' | 'ready';
export const LIVE_COLUMNS: readonly LiveColumn[] = ['new', 'accepted', 'preparing', 'ready'];

/**
 * Column of the live board, or null once the order has left the seller's
 * hands. An order the seller delivers stays in "ready" while on the way,
 * because the seller still has to mark it delivered.
 */
export function liveColumn(order: StageFields & Pick<Order, 'deliveryMode' | 'fulfilment'>): LiveColumn | null {
  const stage = sellerOrderStage(order);
  if (stage === 'new' || stage === 'accepted' || stage === 'preparing' || stage === 'ready') return stage;
  if (stage === 'onTheWay' && order.deliveryMode === 'seller') return 'ready';
  return null;
}

export type SellerOrderAction =
  | 'accept'
  | 'refuse'
  | 'startPreparing'
  | 'markReady'
  | 'handOver'
  | 'markDelivered'
  | 'markPickedUp'
  | 'cancel';

type ActionFields = StageFields & Pick<Order, 'deliveryMode' | 'fulfilment'> & Partial<Pick<Order, 'scheduledSlot'>>;

/**
 * What the seller can do now, primary action last. Once ready, an AoSell
 * courier takes over; a seller who delivers hands over and confirms delivery;
 * a pickup order is marked collected when the buyer comes.
 */
export function sellerOrderActions(order: ActionFields): SellerOrderAction[] {
  switch (sellerOrderStage(order)) {
    case 'new':
      return ['refuse', 'accept'];
    case 'accepted':
      return ['cancel', 'startPreparing'];
    case 'preparing':
      return ['cancel', 'markReady'];
    case 'ready':
      if (isPickupOrder(order)) return ['markPickedUp'];
      return order.deliveryMode === 'seller' ? ['handOver'] : [];
    case 'onTheWay':
      return order.deliveryMode === 'seller' ? ['markDelivered'] : [];
    default:
      return [];
  }
}

export type SellerOrderChange = {
  status: OrderStatus;
  prepMinutes?: number;
  estimatedReadyAt?: string;
  readyAt?: string;
  /** Goes on the new timeline entry (refusal reason). */
  note?: string;
};

export class SellerActionError extends Error {}

/** The change one action makes. Throws if the action is not allowed now. */
export function sellerOrderChange(
  order: ActionFields,
  action: SellerOrderAction,
  options: { now?: Date; prepMinutes?: number; reason?: string } = {}
): SellerOrderChange {
  if (!sellerOrderActions(order).includes(action)) {
    throw new SellerActionError(`Action ${action} is not allowed for an order in ${order.status}`);
  }
  const now = options.now ?? new Date();
  switch (action) {
    case 'accept': {
      const prepMinutes = Math.max(1, Math.round(options.prepMinutes ?? DEFAULT_PREP_MINUTES));
      // A pre-order is due at the start of its slot, not prepMinutes from now.
      const readyBy = order.scheduledSlot
        ? new Date(order.scheduledSlot.startsAt)
        : new Date(now.getTime() + prepMinutes * 60_000);
      return { status: 'confirmed', prepMinutes, estimatedReadyAt: readyBy.toISOString() };
    }
    case 'refuse':
    case 'cancel': {
      const reason = options.reason?.trim();
      return { status: 'canceled', ...(reason ? { note: reason } : {}) };
    }
    case 'startPreparing':
      return { status: 'preparing' };
    case 'markReady':
      return { status: 'preparing', readyAt: now.toISOString() };
    case 'handOver':
      return { status: 'out_for_delivery' };
    case 'markDelivered':
    case 'markPickedUp':
      return { status: 'delivered' };
  }
}

export type SellerPayout = {
  itemsCents: number;
  /** Delivery fee the seller keeps (only when they deliver themselves). */
  deliveryCents: number;
  commissionCents: number;
  netCents: number;
  rate: number;
};

/** What the seller earns on one order: items minus 15 %, plus their own delivery fee. */
export function sellerPayout(order: Pick<Order, 'subtotal' | 'deliveryFee' | 'deliveryMode'>, rate = SELLER_COMMISSION_RATE): SellerPayout {
  const itemsCents = order.subtotal.amountCents;
  const deliveryCents = order.deliveryMode === 'seller' ? order.deliveryFee.amountCents : 0;
  const commissionCents = Math.round(itemsCents * rate);
  return { itemsCents, deliveryCents, commissionCents, netCents: itemsCents - commissionCents + deliveryCents, rate };
}

/** Every allergen declared on the order's items, for the kitchen banner. */
export function orderAllergens(order: Pick<Order, 'items'>): Allergen[] {
  const all = new Set<Allergen>();
  for (const item of order.items) {
    for (const allergen of item.allergensSnapshot ?? []) all.add(allergen);
  }
  return sortAllergens(all);
}

export function orderItemCount(order: Pick<Order, 'items'>) {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Short reference shown to sellers and buyers. */
export function orderReference(order: Pick<Order, 'id'>) {
  return `#${order.id.slice(0, 6).toUpperCase()}`;
}

/** Whole minutes from now until `iso` (negative when late). */
export function minutesUntil(iso: string, now: Date = new Date()) {
  return Math.round((new Date(iso).getTime() - now.getTime()) / 60_000);
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

type CatalogueFields = Pick<Listing, 'type' | 'categories' | 'food' | 'product' | 'inventory' | 'status'>;

/** A listing can go online only with a valid allergen declaration / product label. */
export function canListingGoLive(listing: CatalogueFields) {
  if (listingNeedsFoodDetails(listing.type, listing.categories) && !(listing.food && canPublishFood(listing.food))) return false;
  if (listing.type === 'product' && !canPublishProduct(listing.product)) return false;
  return true;
}

/** No units left, or (dishes) every portion of this week already sold. */
export function isOutOfStock(listing: Pick<Listing, 'inventory' | 'weekSales'>) {
  if (weeklyRemaining(listing) === 0) return true;
  return !listing.inventory.isUnlimited && (listing.inventory.quantity ?? 0) <= 0;
}

/** Below this many units a product shows as low stock. */
export const LOW_STOCK_THRESHOLD = 10;

export function isLowStock(listing: Pick<Listing, 'inventory'>) {
  const quantity = listing.inventory.quantity ?? 0;
  return !listing.inventory.isUnlimited && quantity > 0 && quantity < LOW_STOCK_THRESHOLD;
}

// ---------------------------------------------------------------------------
// Sales figures (device local time)
// ---------------------------------------------------------------------------

export type SalesPeriod = 'day' | 'week' | 'month';
export const SALES_PERIODS: readonly SalesPeriod[] = ['day', 'week', 'month'];

const SALE_STATUSES: readonly OrderStatus[] = ['paid', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

/** Paid and not cancelled. */
export function countsAsSale(order: Pick<Order, 'status'>) {
  return SALE_STATUSES.includes(order.status);
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Start of the period containing `now`, the next one, and the previous one. Weeks start on Monday. */
export function salesPeriodRange(period: SalesPeriod, now: Date) {
  if (period === 'day') {
    const start = startOfDay(now);
    return { start, end: addDays(start, 1), previousStart: addDays(start, -1) };
  }
  if (period === 'week') {
    const start = addDays(startOfDay(now), -((now.getDay() + 6) % 7));
    return { start, end: addDays(start, 7), previousStart: addDays(start, -7) };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { start, end: new Date(now.getFullYear(), now.getMonth() + 1, 1), previousStart: new Date(now.getFullYear(), now.getMonth() - 1, 1) };
}

export type SalesBucket = {
  /** Hour (0–23) for a day, day of week (0 = Monday) for a week, day of month (1–31) for a month. */
  index: number;
  cents: number;
  count: number;
};

export type BestSeller = { listingId: string; title: string; quantity: number; cents: number };

export type SalesStats = {
  period: SalesPeriod;
  totalCents: number;
  netCents: number;
  orderCount: number;
  avgBasketCents: number;
  canceledCount: number;
  previousTotalCents: number;
  /** Change against the previous period, null when it had no sales. */
  deltaPct: number | null;
  buckets: SalesBucket[];
  bestSellers: BestSeller[];
};

type StatsOrder = Pick<Order, 'status' | 'createdAt' | 'items' | 'subtotal' | 'deliveryFee' | 'deliveryMode'>;

function bucketIndex(period: SalesPeriod, date: Date) {
  if (period === 'day') return date.getHours();
  if (period === 'week') return (date.getDay() + 6) % 7;
  return date.getDate();
}

/** Sales of the period containing `now`. Amounts are item subtotals (what the shop sold). */
export function computeSalesStats(orders: readonly StatsOrder[], period: SalesPeriod, now: Date = new Date(), bestSellerCount = 5): SalesStats {
  const { start, end, previousStart } = salesPeriodRange(period, now);
  const inRange = (order: StatsOrder, from: Date, to: Date) => {
    const at = new Date(order.createdAt).getTime();
    return at >= from.getTime() && at < to.getTime();
  };

  const current = orders.filter((order) => inRange(order, start, end));
  const sales = current.filter(countsAsSale);
  const previousTotalCents = orders
    .filter((order) => countsAsSale(order) && inRange(order, previousStart, start))
    .reduce((sum, order) => sum + order.subtotal.amountCents, 0);

  const bucketCount = period === 'day' ? 24 : period === 'week' ? 7 : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const firstIndex = period === 'month' ? 1 : 0;
  const buckets: SalesBucket[] = Array.from({ length: bucketCount }, (_, offset) => ({ index: firstIndex + offset, cents: 0, count: 0 }));

  const best = new Map<string, BestSeller>();
  let totalCents = 0;
  let netCents = 0;
  for (const order of sales) {
    totalCents += order.subtotal.amountCents;
    netCents += sellerPayout(order).netCents;
    const bucket = buckets[bucketIndex(period, new Date(order.createdAt)) - firstIndex];
    if (bucket) {
      bucket.cents += order.subtotal.amountCents;
      bucket.count += 1;
    }
    for (const item of order.items) {
      const entry = best.get(item.listingId) ?? { listingId: item.listingId, title: item.titleSnapshot, quantity: 0, cents: 0 };
      entry.quantity += item.quantity;
      entry.cents += item.quantity * item.unitPriceSnapshot.amountCents;
      best.set(item.listingId, entry);
    }
  }

  return {
    period,
    totalCents,
    netCents,
    orderCount: sales.length,
    avgBasketCents: sales.length ? Math.round(totalCents / sales.length) : 0,
    canceledCount: current.filter((order) => order.status === 'canceled' || order.status === 'refunded').length,
    previousTotalCents,
    deltaPct: previousTotalCents ? Math.round(((totalCents - previousTotalCents) / previousTotalCents) * 100) : null,
    buckets,
    bestSellers: [...best.values()].sort((a, b) => b.quantity - a.quantity || b.cents - a.cents).slice(0, bestSellerCount),
  };
}
