import { COURIER_POSITION_MAX_AGE_MS, distanceMeters, shouldShareCourierPosition, visibleCourierPosition } from '@aosell/core/tracking';

const NOW = new Date('2026-12-16T12:00:00.000Z');
const position = (ageMs: number) => ({ lat: 53.08, lng: 8.8, at: new Date(NOW.getTime() - ageMs).toISOString() });

describe('shouldShareCourierPosition', () => {
  it('shares only while an AoSell courier has the order on the way', () => {
    expect(shouldShareCourierPosition({ status: 'out_for_delivery', deliveryMode: 'aosell' })).toBe(true);
    expect(shouldShareCourierPosition({ status: 'preparing', deliveryMode: 'aosell' })).toBe(false);
    expect(shouldShareCourierPosition({ status: 'out_for_delivery', deliveryMode: 'seller' })).toBe(false);
    expect(shouldShareCourierPosition({ status: 'out_for_delivery', deliveryMode: 'aosell', fulfilment: 'pickup' })).toBe(false);
  });
});

describe('visibleCourierPosition', () => {
  it('shows a recent position on the way, hides stale ones and finished orders', () => {
    expect(visibleCourierPosition({ status: 'out_for_delivery', courierPosition: position(30_000) }, NOW)).not.toBeNull();
    expect(visibleCourierPosition({ status: 'out_for_delivery', courierPosition: position(COURIER_POSITION_MAX_AGE_MS + 1) }, NOW)).toBeNull();
    expect(visibleCourierPosition({ status: 'delivered', courierPosition: position(0) }, NOW)).toBeNull();
    expect(visibleCourierPosition({ status: 'out_for_delivery' }, NOW)).toBeNull();
  });
});

describe('distanceMeters', () => {
  it('measures short distances', () => {
    // Bremen Hauptbahnhof → Marktplatz: about 1 km.
    const distance = distanceMeters({ lat: 53.0835, lng: 8.8136 }, { lat: 53.0758, lng: 8.8072 });
    expect(distance).toBeGreaterThan(900);
    expect(distance).toBeLessThan(1100);
  });
});
