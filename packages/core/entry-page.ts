import { isSellerPublic } from './seller-types';
import type { Listing, SellerProfile } from './types';

// ---------------------------------------------------------------------------
// Where a signed-out web visitor lands on aosell.app. While the catalogue is
// thin, the marketing page explains AoSell (an almost empty feed would look
// dead). Once enough sellers are really active, visitors go straight to the
// feed, like on the big delivery apps; the marketing page stays at
// /decouvrir for search engines and ads. Signed-in users and the mobile apps
// are not affected.
// ---------------------------------------------------------------------------

/** Active sellers needed before signed-out web visitors land on the feed. */
export const FEED_FIRST_MIN_ACTIVE_SELLERS = 15;

/**
 * Sellers buyers can see that have at least one active listing with a photo:
 * a seller with nothing to order, or only text, does not make the feed look alive.
 */
export function countActiveSellers(
  sellers: readonly Pick<SellerProfile, 'id' | 'type' | 'verificationStatus'>[],
  listings: readonly Pick<Listing, 'sellerId' | 'status' | 'media'>[],
): number {
  const withPhoto = new Set(
    listings
      .filter((listing) => listing.status === 'active' && listing.media.some((item) => item.type === 'image' && Boolean(item.url)))
      .map((listing) => listing.sellerId),
  );
  return sellers.filter((seller) => isSellerPublic(seller) && withPhoto.has(seller.id)).length;
}

export function shouldOpenFeedFirst(activeSellers: number, minimum = FEED_FIRST_MIN_ACTIVE_SELLERS): boolean {
  return activeSellers >= minimum;
}
