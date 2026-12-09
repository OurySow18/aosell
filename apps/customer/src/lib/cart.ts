import { optionsKey, optionsPriceCents, type SelectedOption } from '@aosell/core/culinary';
import type { Cart, CartItem, Listing } from '@/types/domain';
import { getPrimaryListingImage } from '@/lib/utils/listing-media';

export const CART_DELIVERY_FEE_CENTS = 450;

export type PromoCode = {
  code: string;
  labelKey: string;
  rate: number;
};

const PROMO_CODES: Record<string, PromoCode> = {
  BREMEN10: { code: 'BREMEN10', labelKey: 'cart.promo.bremen10', rate: 0.1 },
};

export function resolvePromoCode(input: string): PromoCode | null {
  const normalized = input.trim().toUpperCase();
  return PROMO_CODES[normalized] ?? null;
}

export function computeCartTotals(
  items: CartItem[],
  sellerId: string,
  context: { buyerUserId: string; createdAt: string; updatedAt: string; promoCode?: string },
): Cart {
  const subtotalAmount = items.reduce(
    (total, item) => total + item.unitPriceSnapshot.amountCents * item.quantity,
    0,
  );
  const deliveryFeeAmount = items.length ? CART_DELIVERY_FEE_CENTS : 0;
  const promo = context.promoCode ? resolvePromoCode(context.promoCode) : null;
  const discountAmount = promo ? Math.round(subtotalAmount * promo.rate) : 0;

  return {
    id: context.buyerUserId,
    buyerUserId: context.buyerUserId,
    sellerId,
    items,
    subtotal: { amountCents: subtotalAmount, currency: 'EUR' },
    deliveryFee: { amountCents: deliveryFeeAmount, currency: 'EUR' },
    discount: { amountCents: discountAmount, currency: 'EUR' },
    promoCode: promo?.code,
    total: { amountCents: subtotalAmount + deliveryFeeAmount - discountAmount, currency: 'EUR' },
    createdAt: context.createdAt,
    updatedAt: context.updatedAt,
  };
}

/** Identifies a cart line: same listing + same options = same line. */
export function cartLineKey(item: Pick<CartItem, 'listingId' | 'selectedOptions'>) {
  const options = optionsKey(item.selectedOptions);
  return options ? `${item.listingId}#${options}` : item.listingId;
}

export function addOrIncrementItem(items: CartItem[], listing: Listing, selectedOptions: SelectedOption[] = []): CartItem[] {
  const key = cartLineKey({ listingId: listing.id, selectedOptions });
  const existingIndex = items.findIndex((item) => cartLineKey(item) === key);

  if (existingIndex === -1) {
    return [
      ...items,
      {
        listingId: listing.id,
        titleSnapshot: listing.title,
        // Options are priced into the unit price, so totals stay a simple sum.
        unitPriceSnapshot: { ...listing.price, amountCents: listing.price.amountCents + optionsPriceCents(selectedOptions) },
        quantity: 1,
        imageUrl: getPrimaryListingImage(listing)?.url,
        ...(selectedOptions.length ? { selectedOptions } : {}),
      },
    ];
  }

  return items.map((item, index) =>
    index === existingIndex ? { ...item, quantity: item.quantity + 1 } : item,
  );
}

export type AddToCartDecision =
  | { kind: 'not-found' }
  | { kind: 'requires-replace' }
  | { kind: 'add'; items: CartItem[]; sellerId: string };

export function resolveAddToCart(params: {
  cart: Cart | null;
  listing: Listing | undefined;
  forceReplace: boolean;
  selectedOptions?: SelectedOption[];
}): AddToCartDecision {
  const { cart, listing, forceReplace, selectedOptions = [] } = params;

  if (!listing) {
    return { kind: 'not-found' };
  }

  const sameSeller = cart?.sellerId === listing.sellerId;

  if (cart && !sameSeller && !forceReplace) {
    return { kind: 'requires-replace' };
  }

  // forceReplace swaps to a fresh single-seller cart rather than merging in
  // the previous seller's items, matching the "one store per order" rule.
  const baseItems = cart && sameSeller ? cart.items : [];

  return {
    kind: 'add',
    items: addOrIncrementItem(baseItems, listing, selectedOptions),
    sellerId: listing.sellerId,
  };
}

/**
 * Adds several lines from one shop at once (e.g. the ingredients of a dish).
 * Same "one shop per order" rule as resolveAddToCart.
 */
export function resolveAddManyToCart(params: {
  cart: Cart | null;
  entries: { listing: Listing; selectedOptions?: SelectedOption[] }[];
  forceReplace: boolean;
}): AddToCartDecision {
  const { cart, entries, forceReplace } = params;
  const sellerId = entries[0]?.listing.sellerId;
  if (!sellerId || entries.some((entry) => entry.listing.sellerId !== sellerId)) {
    return { kind: 'not-found' };
  }
  const sameSeller = cart?.sellerId === sellerId;
  if (cart && !sameSeller && !forceReplace) {
    return { kind: 'requires-replace' };
  }
  const items = entries.reduce(
    (current, entry) => addOrIncrementItem(current, entry.listing, entry.selectedOptions ?? []),
    cart && sameSeller ? cart.items : []
  );
  return { kind: 'add', items, sellerId };
}
