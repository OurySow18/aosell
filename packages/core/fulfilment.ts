import type { Money, Order, OrderFulfilment, PickupAddress, SellerProfile } from './types';

// ---------------------------------------------------------------------------
// Delivery or pickup. The seller turns pickup on in their kitchen, restaurant
// or shop settings; the buyer then chooses at checkout. A pickup order has no
// delivery fee and no courier, and the seller marks it collected.
//
// Where to collect: a home cook's address is private. It lives in
// seller_profiles/{id}/private/pickup (owner and admins only) and is copied
// into the order by the server once the order is paid, so the buyer sees it
// only after paying. Businesses fall back to the address of their Impressum.
// ---------------------------------------------------------------------------

type PickupFlags = Pick<SellerProfile, 'cook' | 'restaurant' | 'shop'>;

/** Pickup switch of each seller kind: cook "pickup", restaurant "takeaway", shop "click & collect". */
export function sellerOffersPickup(seller: PickupFlags | undefined | null): boolean {
  if (!seller) return false;
  return Boolean(seller.cook?.fulfilment.pickup || seller.restaurant?.service.takeaway || seller.shop?.services.clickAndCollect);
}

/** Orders placed before pickup existed have no fulfilment field: they are deliveries. */
export function orderFulfilment(order: Pick<Order, 'fulfilment'>): OrderFulfilment {
  return order.fulfilment ?? 'delivery';
}

export function isPickupOrder(order: Pick<Order, 'fulfilment'>): boolean {
  return orderFulfilment(order) === 'pickup';
}

/** Fee and total for the chosen fulfilment: pickup drops the delivery fee. */
export function fulfilmentTotals(
  cart: { deliveryFee: Money; total: Money },
  fulfilment: OrderFulfilment
): { deliveryFee: Money; total: Money } {
  if (fulfilment === 'delivery') return { deliveryFee: cart.deliveryFee, total: cart.total };
  return {
    deliveryFee: { amountCents: 0, currency: cart.deliveryFee.currency },
    total: { amountCents: cart.total.amountCents - cart.deliveryFee.amountCents, currency: cart.total.currency },
  };
}

export type PickupAddressIssue = 'streetMissing' | 'postalCodeInvalid' | 'cityMissing' | 'instructionsTooLong';

export const PICKUP_INSTRUCTIONS_MAX = 300;

/** Germany only for now (see places.ts): five-digit postal codes. */
export function validatePickupAddress(address: PickupAddress): PickupAddressIssue[] {
  const issues: PickupAddressIssue[] = [];
  if (!address.street.trim()) issues.push('streetMissing');
  if (!/^\d{5}$/.test(address.postalCode.trim())) issues.push('postalCodeInvalid');
  if (!address.city.trim()) issues.push('cityMissing');
  if ((address.instructions ?? '').length > PICKUP_INSTRUCTIONS_MAX) issues.push('instructionsTooLong');
  return issues;
}

/** The private pickup address if the seller set one, else their Impressum address. */
export function resolvePickupAddress(
  privateAddress: PickupAddress | undefined | null,
  seller: Pick<SellerProfile, 'business'> | undefined | null
): PickupAddress | undefined {
  if (privateAddress && !validatePickupAddress(privateAddress).length) return privateAddress;
  const business = seller?.business?.address;
  if (business?.street.trim() && business.city.trim()) {
    return { street: business.street, postalCode: business.postalCode, city: business.city };
  }
  return undefined;
}

export function formatPickupAddress(address: PickupAddress): string {
  return `${address.street}, ${address.postalCode} ${address.city}`;
}
