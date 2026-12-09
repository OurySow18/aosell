import { formatBasePrice } from '@aosell/core/product';

import { getI18nLocale } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils/format';
import type { Listing } from '@/types/domain';

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Unit price (PAngV § 4) for a product without variants, e.g. "9,00 € / kg". */
export function basePriceText(priceCents: number, product: Listing['product']) {
  return product && !product.variants.length ? formatBasePrice(priceCents, product.netQuantity, getI18nLocale()) : undefined;
}

/**
 * Price as buyers see it in lists: "from" for products with variants, plus
 * the unit price whenever the law requires it next to the price.
 */
export function listingPriceText(listing: Pick<Listing, 'price' | 'product'>, t: Translate) {
  const price = formatMoney(listing.price);
  const main = listing.product?.variants.length ? t('product.fromPrice', { price }) : price;
  const unit = basePriceText(listing.price.amountCents, listing.product);
  return unit ? `${main} · ${unit}` : main;
}
