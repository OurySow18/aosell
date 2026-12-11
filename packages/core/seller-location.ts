import { sellerTraderStatus } from './legal';
import { isSellerPublic } from './seller-types';
import type { GeoPoint, SellerProfile } from './types';

// ---------------------------------------------------------------------------
// Where a seller appears on the map (SellerProfile.location, public). The
// seller places it by tapping the map or with their device position. A
// business shows its exact spot (its address is public in the Impressum
// anyway); a private home cook is snapped to a grid of about 500 m so their
// home cannot be found from the map. Couriers are offered orders from this
// point too (onOrderReadyForDelivery); the exact pickup address stays private
// (fulfilment.ts).
// ---------------------------------------------------------------------------

/** About 550 m north–south, 330 m east–west in Germany. */
export const PRIVATE_LOCATION_GRID_DEGREES = 0.005;

/** Germany's bounding box, with a small margin: shops are Germany-only (places.ts). */
const GERMANY = { minLat: 47.2, maxLat: 55.1, minLng: 5.8, maxLng: 15.1 };

/** Centre and zoom showing the whole country, for an empty map. */
export const GERMANY_VIEW = { lat: 51.16, lng: 10.45, zoom: 6 };

export function isValidGeoPoint(point: GeoPoint | undefined | null): point is GeoPoint {
  return Boolean(point) && Number.isFinite(point!.lat) && Number.isFinite(point!.lng) && Math.abs(point!.lat) <= 90 && Math.abs(point!.lng) <= 180;
}

export function isInGermany(point: GeoPoint) {
  return point.lat >= GERMANY.minLat && point.lat <= GERMANY.maxLat && point.lng >= GERMANY.minLng && point.lng <= GERMANY.maxLng;
}

function snap(value: number, step: number) {
  return Math.round(Math.round(value / step) * step * 1e6) / 1e6;
}

/** The point stored on the public profile: exact for businesses, ~500 m grid for private cooks. */
export function publicSellerLocation(point: GeoPoint, seller: Pick<SellerProfile, 'type' | 'business'>): GeoPoint {
  if (sellerTraderStatus(seller) === 'trader') {
    return { lat: Math.round(point.lat * 1e5) / 1e5, lng: Math.round(point.lng * 1e5) / 1e5 };
  }
  return { lat: snap(point.lat, PRIVATE_LOCATION_GRID_DEGREES), lng: snap(point.lng, PRIVATE_LOCATION_GRID_DEGREES) };
}

/** Sellers buyers can find on the map: public, placed, and in the city when one is given. */
export function sellersOnMap<T extends Pick<SellerProfile, 'location' | 'city' | 'type' | 'verificationStatus'>>(sellers: readonly T[], city?: string): T[] {
  return sellers.filter((seller) => isValidGeoPoint(seller.location) && isSellerPublic(seller) && (!city || seller.city === city));
}
