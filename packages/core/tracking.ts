import type { CourierPosition, Order } from './types';

// ---------------------------------------------------------------------------
// Live courier position. While an AoSell courier has the order on the way
// ('out_for_delivery'), the courier app writes its position into the order
// (orders.courierPosition) every few seconds; the buyer, who can read the
// order, sees it move on the map. Nothing is shared before pickup or after
// delivery: the server deletes the position once the order leaves
// 'out_for_delivery' (clearCourierPosition). The courier profile's own
// position stays private (owner and admins only).
// ---------------------------------------------------------------------------

/** How often the courier app writes its position, at most. */
export const COURIER_POSITION_INTERVAL_MS = 15_000;
/** Minimum move before a new write, in metres. */
export const COURIER_POSITION_MIN_DISTANCE_M = 25;
/** A position older than this is not shown (app closed, no network). */
export const COURIER_POSITION_MAX_AGE_MS = 2 * 60_000;

/** Whether the courier app should share its position for this order. */
export function shouldShareCourierPosition(order: Pick<Order, 'status' | 'deliveryMode' | 'fulfilment'>) {
  return order.status === 'out_for_delivery' && order.deliveryMode === 'aosell' && order.fulfilment !== 'pickup';
}

/** The position to show the buyer, or null if there is none or it is stale. */
export function visibleCourierPosition(order: Pick<Order, 'status' | 'courierPosition'>, now: Date = new Date()): CourierPosition | null {
  const position = order.courierPosition;
  if (order.status !== 'out_for_delivery' || !position) return null;
  return now.getTime() - new Date(position.at).getTime() <= COURIER_POSITION_MAX_AGE_MS ? position : null;
}

/** Great-circle distance in metres. */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
