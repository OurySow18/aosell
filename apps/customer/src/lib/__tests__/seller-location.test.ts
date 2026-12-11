import { isInGermany, isValidGeoPoint, publicSellerLocation, sellersOnMap } from '@aosell/core/seller-location';
import type { BusinessInfo } from '@aosell/core/types';

const bremen = { lat: 53.075812, lng: 8.807234 };

describe('isValidGeoPoint / isInGermany', () => {
  it('rejects missing or impossible points', () => {
    expect(isValidGeoPoint(undefined)).toBe(false);
    expect(isValidGeoPoint({ lat: Number.NaN, lng: 8 })).toBe(false);
    expect(isValidGeoPoint({ lat: 91, lng: 8 })).toBe(false);
    expect(isValidGeoPoint(bremen)).toBe(true);
  });

  it('keeps shops inside Germany', () => {
    expect(isInGermany(bremen)).toBe(true);
    expect(isInGermany({ lat: 48.8566, lng: 2.3522 })).toBe(false); // Paris
  });
});

describe('publicSellerLocation', () => {
  it('keeps a business at its exact spot', () => {
    expect(publicSellerLocation(bremen, { type: 'shop' })).toEqual({ lat: 53.07581, lng: 8.80723 });
  });

  it('snaps a private cook to a ~500 m grid', () => {
    const point = publicSellerLocation(bremen, { type: 'individual' });
    expect(point).toEqual({ lat: 53.075, lng: 8.805 });
    // Two homes in the same cell give the same public point.
    expect(publicSellerLocation({ lat: 53.0762, lng: 8.8041 }, { type: 'individual' })).toEqual(point);
  });

  it('treats a cook with business details as a business', () => {
    const business = { name: 'Küche' } as BusinessInfo;
    expect(publicSellerLocation(bremen, { type: 'individual', business })).toEqual({ lat: 53.07581, lng: 8.80723 });
  });
});

describe('sellersOnMap', () => {
  const sellers = [
    { id: 'cook', type: 'individual' as const, verificationStatus: 'pending' as const, city: 'Bremen', location: bremen },
    { id: 'unplaced', type: 'individual' as const, verificationStatus: 'pending' as const, city: 'Bremen' },
    { id: 'unverified-shop', type: 'shop' as const, verificationStatus: 'pending' as const, city: 'Bremen', location: bremen },
    { id: 'berlin-shop', type: 'shop' as const, verificationStatus: 'verified' as const, city: 'Berlin', location: { lat: 52.52, lng: 13.405 } },
  ];

  it('shows only public, placed sellers', () => {
    expect(sellersOnMap(sellers).map((seller) => seller.id)).toEqual(['cook', 'berlin-shop']);
  });

  it('filters by city', () => {
    expect(sellersOnMap(sellers, 'Berlin').map((seller) => seller.id)).toEqual(['berlin-shop']);
  });
});
