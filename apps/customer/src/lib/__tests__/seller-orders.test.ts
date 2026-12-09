import {
  SellerActionError,
  computeSalesStats,
  liveColumn,
  orderAllergens,
  salesPeriodRange,
  sellerOrderActions,
  sellerOrderChange,
  sellerOrderStage,
  sellerPayout,
} from '@aosell/core/seller-orders';
import { sortAllergens } from '@aosell/core/culinary';
import type { Order } from '@/types/domain';

const eur = (amountCents: number) => ({ amountCents, currency: 'EUR' as const });

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 'abcdef123',
    buyerUserId: 'buyer',
    sellerId: 'seller',
    status: 'paid',
    items: [
      { id: 'i1', listingId: 'thieb', titleSnapshot: 'Thiéboudienne', unitPriceSnapshot: eur(1300), quantity: 2, allergensSnapshot: ['fish', 'celery'] },
      { id: 'i2', listingId: 'bissap', titleSnapshot: 'Bissap', unitPriceSnapshot: eur(300), quantity: 1, allergensSnapshot: ['fish'] },
    ],
    subtotal: eur(2900),
    deliveryFee: eur(350),
    total: eur(3250),
    currency: 'EUR',
    deliveryMode: 'aosell',
    deliveryAddress: {
      id: 'a',
      fullName: 'Awa',
      phoneNumber: '+49',
      line1: 'Str. 1',
      postalCode: '28195',
      city: 'Bremen',
      countryCode: 'DE',
      createdAt: '',
      updatedAt: '',
    },
    timeline: [],
    createdAt: new Date(2026, 11, 9, 12, 0).toISOString(),
    updatedAt: new Date(2026, 11, 9, 12, 0).toISOString(),
    ...overrides,
  };
}

describe('seller order stages', () => {
  it('maps statuses to the board, with ready = preparing + readyAt', () => {
    expect(sellerOrderStage(order({ status: 'pending_payment' }))).toBe('awaitingPayment');
    expect(sellerOrderStage(order())).toBe('new');
    expect(sellerOrderStage(order({ status: 'preparing' }))).toBe('preparing');
    expect(sellerOrderStage(order({ status: 'preparing', readyAt: '2026-12-09T12:20:00Z' }))).toBe('ready');
    expect(sellerOrderStage(order({ status: 'refunded' }))).toBe('canceled');
  });

  it('keeps self-delivered orders on the board until delivered', () => {
    expect(liveColumn(order({ status: 'out_for_delivery', deliveryMode: 'seller' }))).toBe('ready');
    expect(liveColumn(order({ status: 'out_for_delivery', deliveryMode: 'aosell' }))).toBeNull();
    expect(liveColumn(order({ status: 'pending_payment' }))).toBeNull();
  });

  it('offers the right actions at each step', () => {
    expect(sellerOrderActions(order())).toEqual(['refuse', 'accept']);
    expect(sellerOrderActions(order({ status: 'preparing', readyAt: 'x', deliveryMode: 'aosell' }))).toEqual([]);
    expect(sellerOrderActions(order({ status: 'preparing', readyAt: 'x', deliveryMode: 'seller' }))).toEqual(['handOver']);
    expect(sellerOrderActions(order({ status: 'delivered' }))).toEqual([]);
  });
});

describe('seller order changes', () => {
  const now = new Date('2026-12-09T12:00:00Z');

  it('accepting sets the promised ready time', () => {
    expect(sellerOrderChange(order(), 'accept', { now, prepMinutes: 25 })).toEqual({
      status: 'confirmed',
      prepMinutes: 25,
      estimatedReadyAt: '2026-12-09T12:25:00.000Z',
    });
  });

  it('refusing cancels with the reason, marking ready keeps the status', () => {
    expect(sellerOrderChange(order(), 'refuse', { reason: '  Rupture de poisson ' })).toEqual({ status: 'canceled', note: 'Rupture de poisson' });
    expect(sellerOrderChange(order({ status: 'preparing' }), 'markReady', { now })).toEqual({ status: 'preparing', readyAt: now.toISOString() });
  });

  it('rejects actions that are not allowed now', () => {
    expect(() => sellerOrderChange(order({ status: 'delivered' }), 'cancel')).toThrow(SellerActionError);
    expect(() => sellerOrderChange(order(), 'markReady')).toThrow(SellerActionError);
  });
});

describe('seller money', () => {
  it('takes 15 % of the items, keeps the delivery fee only when self-delivering', () => {
    expect(sellerPayout(order())).toEqual({ itemsCents: 2900, deliveryCents: 0, commissionCents: 435, netCents: 2465, rate: 0.15 });
    expect(sellerPayout(order({ deliveryMode: 'seller' })).netCents).toBe(2465 + 350);
  });

  it('lists each allergen once, in the standard order', () => {
    expect(orderAllergens(order())).toEqual(sortAllergens(['fish', 'celery']));
  });
});

describe('sales figures', () => {
  const now = new Date(2026, 11, 9, 18, 0); // Wednesday
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0).toISOString();

  it('starts weeks on Monday', () => {
    expect(salesPeriodRange('week', now).start).toEqual(new Date(2026, 11, 7));
    expect(salesPeriodRange('month', now).previousStart).toEqual(new Date(2026, 10, 1));
  });

  it('counts paid orders only, compares with the previous period and ranks best sellers', () => {
    const orders = [
      order({ createdAt: at(9, 12) }),
      order({ createdAt: at(9, 19 - 1), status: 'delivered' }),
      order({ createdAt: at(9, 13), status: 'canceled' }),
      order({ createdAt: at(9, 11), status: 'pending_payment' }),
      order({ createdAt: at(8, 12) }),
    ];
    const day = computeSalesStats(orders, 'day', now);
    expect(day.orderCount).toBe(2);
    expect(day.totalCents).toBe(5800);
    expect(day.netCents).toBe(2 * 2465);
    expect(day.canceledCount).toBe(1);
    expect(day.previousTotalCents).toBe(2900);
    expect(day.deltaPct).toBe(100);
    expect(day.buckets).toHaveLength(24);
    expect(day.buckets[12]).toEqual({ index: 12, cents: 2900, count: 1 });
    expect(day.bestSellers[0]).toEqual({ listingId: 'thieb', title: 'Thiéboudienne', quantity: 4, cents: 5200 });

    const month = computeSalesStats(orders, 'month', now);
    expect(month.buckets).toHaveLength(31);
    expect(month.buckets[0].index).toBe(1);
    expect(month.orderCount).toBe(3);
    expect(month.deltaPct).toBeNull();
  });
});
