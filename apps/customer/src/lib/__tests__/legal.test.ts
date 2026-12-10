import { emptyBusinessInfo } from '@aosell/core/business';
import {
  listingHasWithdrawalRight,
  orderWithdrawalState,
  sellerTraderStatus,
  sellerVatNote,
  validateReport,
  validateWithdrawal,
  withdrawalDeadline,
} from '@aosell/core/legal';
import { emptyProductDetails } from '@aosell/core/product';
import type { Order } from '@aosell/core/types';

function order(overrides: Partial<Order> = {}): Order {
  const money = { amountCents: 1000, currency: 'EUR' as const };
  return {
    id: 'o1',
    buyerUserId: 'b1',
    sellerId: 's1',
    status: 'paid',
    items: [
      { id: 'i1', listingId: 'l1', titleSnapshot: 'Gari 1 kg', unitPriceSnapshot: money, quantity: 1, withdrawalRight: true },
      { id: 'i2', listingId: 'l2', titleSnapshot: 'Mafé', unitPriceSnapshot: money, quantity: 1, withdrawalRight: false },
    ],
    subtotal: money,
    deliveryFee: money,
    total: money,
    currency: 'EUR',
    deliveryMode: 'aosell',
    deliveryAddress: { id: 'a', fullName: 'A', phoneNumber: '1', line1: 'x', postalCode: '28195', city: 'Bremen', countryCode: 'DE', createdAt: '', updatedAt: '' },
    timeline: [{ status: 'paid', at: '2026-12-01T10:00:00.000Z' }],
    sellerTraderStatus: 'trader',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('trader status', () => {
  it('treats restaurants and shops as businesses, home cooks only with an Impressum', () => {
    expect(sellerTraderStatus({ type: 'restaurant' })).toBe('trader');
    expect(sellerTraderStatus({ type: 'shop' })).toBe('trader');
    expect(sellerTraderStatus({ type: 'individual' })).toBe('private');
    expect(sellerTraderStatus({ type: 'individual', business: emptyBusinessInfo() })).toBe('trader');
  });

  it('picks the right VAT note', () => {
    expect(sellerVatNote({ type: 'shop', business: emptyBusinessInfo() })).toBe('vatIncluded');
    expect(sellerVatNote({ type: 'shop', business: emptyBusinessInfo({ smallBusiness: true }) })).toBe('smallBusiness');
    expect(sellerVatNote({ type: 'individual' })).toBe('privateSeller');
  });
});

describe('right of withdrawal', () => {
  it('excludes meals and perishable food, keeps other shop products', () => {
    expect(listingHasWithdrawalRight({ type: 'meal' })).toBe(false);
    expect(listingHasWithdrawalRight({ type: 'product', product: emptyProductDetails('food') })).toBe(true);
    expect(listingHasWithdrawalRight({ type: 'product', product: emptyProductDetails('food', { perishable: true }) })).toBe(false);
    expect(listingHasWithdrawalRight({ type: 'product', product: emptyProductDetails('cosmetic') })).toBe(true);
    expect(listingHasWithdrawalRight(undefined)).toBe(false);
  });

  it('runs until the end of the 14th day after delivery', () => {
    const deadline = new Date(withdrawalDeadline('2026-12-01T10:00:00.000Z'));
    const expected = new Date('2026-12-01T10:00:00.000Z');
    expected.setDate(expected.getDate() + 14);
    expect(deadline.getDate()).toBe(expected.getDate());
    expect(deadline.getHours()).toBe(23);
  });

  it('is open before delivery and lists only the lines with the right', () => {
    const state = orderWithdrawalState(order());
    expect(state.kind).toBe('open');
    expect(state.kind === 'open' && state.items.map((item) => item.id)).toEqual(['i1']);
  });

  it('expires 14 days after delivery', () => {
    const delivered = order({ status: 'delivered', timeline: [{ status: 'delivered', at: '2026-12-01T10:00:00.000Z' }] });
    expect(orderWithdrawalState(delivered, new Date('2026-12-10T10:00:00.000Z')).kind).toBe('open');
    expect(orderWithdrawalState(delivered, new Date('2026-12-20T10:00:00.000Z')).kind).toBe('expired');
  });

  it('does not apply to private sellers, meals only, cancelled or unpaid orders', () => {
    expect(orderWithdrawalState(order({ sellerTraderStatus: 'private' }))).toEqual({ kind: 'none', reason: 'privateSeller' });
    expect(orderWithdrawalState(order({ sellerTraderStatus: undefined })).kind).toBe('none');
    expect(orderWithdrawalState(order({ items: [order().items[1]] }))).toEqual({ kind: 'none', reason: 'excludedItems' });
    expect(orderWithdrawalState(order({ status: 'canceled' }))).toEqual({ kind: 'none', reason: 'status' });
    expect(orderWithdrawalState(order({ status: 'pending_payment' }))).toEqual({ kind: 'none', reason: 'status' });
  });

  it('shows a declared withdrawal', () => {
    const declared = order({ withdrawal: { declaredAt: '2026-12-02T10:00:00.000Z', itemIds: ['i1'], name: 'A', email: 'a@b.de' } });
    expect(orderWithdrawalState(declared)).toEqual({ kind: 'declared', declaredAt: '2026-12-02T10:00:00.000Z' });
  });

  it('validates the withdrawal form', () => {
    expect(validateWithdrawal({ name: 'A', email: 'a@b.de', itemIds: ['i1'] })).toEqual([]);
    expect(validateWithdrawal({ name: ' ', email: 'nope', itemIds: [] })).toEqual(['nameMissing', 'emailInvalid', 'noItems']);
  });
});

describe('reports', () => {
  it('needs an explanation, good faith, and an e-mail when signed out', () => {
    expect(validateReport({ explanation: 'Vente de produit périmé', signedIn: true, goodFaith: true })).toEqual([]);
    expect(validateReport({ explanation: 'Vente de produit périmé', signedIn: false, goodFaith: true })).toEqual(['emailInvalid']);
    expect(validateReport({ explanation: 'Vente de produit périmé', email: 'a@b.de', signedIn: false, goodFaith: true })).toEqual([]);
    expect(validateReport({ explanation: 'court', signedIn: true, goodFaith: false })).toEqual(['explanationTooShort', 'goodFaithMissing']);
  });
});
