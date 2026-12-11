import {
  fulfilmentTotals,
  isPickupOrder,
  orderFulfilment,
  resolvePickupAddress,
  sellerOffersPickup,
  validatePickupAddress,
} from '@aosell/core/fulfilment';
import { emptyBusinessInfo } from '@aosell/core/business';
import { emptyCookProfile } from '@aosell/core/culinary';
import { emptyShopProfile } from '@aosell/core/shop';
import { sellerOrderActions, sellerOrderChange } from '@aosell/core/seller-orders';

const eur = (amountCents: number) => ({ amountCents, currency: 'EUR' as const });

describe('sellerOffersPickup', () => {
  it('follows the pickup switch of each seller kind', () => {
    expect(sellerOffersPickup(undefined)).toBe(false);
    expect(sellerOffersPickup({ cook: emptyCookProfile() })).toBe(false);
    expect(sellerOffersPickup({ cook: emptyCookProfile({ fulfilment: { pickup: true } }) })).toBe(true);
    const shop = emptyShopProfile();
    expect(sellerOffersPickup({ shop: { ...shop, services: { ...shop.services, clickAndCollect: true } } })).toBe(true);
    expect(sellerOffersPickup({ shop: { ...shop, services: { ...shop.services, clickAndCollect: false } } })).toBe(false);
  });
});

describe('fulfilmentTotals', () => {
  const cart = { deliveryFee: eur(450), total: eur(2450) };

  it('keeps the delivery fee for a delivery', () => {
    expect(fulfilmentTotals(cart, 'delivery')).toEqual({ deliveryFee: eur(450), total: eur(2450) });
  });

  it('drops the delivery fee for a pickup', () => {
    expect(fulfilmentTotals(cart, 'pickup')).toEqual({ deliveryFee: eur(0), total: eur(2000) });
  });
});

describe('orderFulfilment', () => {
  it('treats older orders without the field as deliveries', () => {
    expect(orderFulfilment({})).toBe('delivery');
    expect(isPickupOrder({ fulfilment: 'pickup' })).toBe(true);
  });
});

describe('pickup address', () => {
  const valid = { street: 'Am Wall 1', postalCode: '28195', city: 'Bremen' };

  it('needs a street, a 5-digit postal code and a city', () => {
    expect(validatePickupAddress(valid)).toEqual([]);
    expect(validatePickupAddress({ street: ' ', postalCode: '2819', city: '' })).toEqual(['streetMissing', 'postalCodeInvalid', 'cityMissing']);
    expect(validatePickupAddress({ ...valid, instructions: 'x'.repeat(301) })).toEqual(['instructionsTooLong']);
  });

  it('prefers the private address, then the Impressum address', () => {
    const business = emptyBusinessInfo({ address: { street: 'Obernstraße 5', postalCode: '28195', city: 'Bremen', countryCode: 'DE' } });
    expect(resolvePickupAddress(valid, { business })).toEqual(valid);
    expect(resolvePickupAddress(null, { business })).toEqual({ street: 'Obernstraße 5', postalCode: '28195', city: 'Bremen' });
    expect(resolvePickupAddress(null, {})).toBeUndefined();
  });
});

describe('seller actions on a pickup order', () => {
  const ready = { status: 'preparing' as const, readyAt: '2026-12-11T12:00:00.000Z', deliveryMode: 'aosell' as const, fulfilment: 'pickup' as const };

  it('marks a ready pickup order collected, never hands it to a courier', () => {
    expect(sellerOrderActions(ready)).toEqual(['markPickedUp']);
    expect(sellerOrderChange(ready, 'markPickedUp')).toEqual({ status: 'delivered' });
    expect(sellerOrderActions({ ...ready, fulfilment: 'delivery' })).toEqual([]);
  });
});
