import { buildShopBaskets, dishIngredients, ingredientMatchScore, type ShoppableListing } from '@aosell/core/ingredient-basket';
import { emptyProductDetails } from '@aosell/core/product';
import { resolveAddManyToCart } from '@/lib/cart';
import { demoListings } from '@/services/mock-data';

const product = (overrides: Partial<ShoppableListing> & Pick<ShoppableListing, 'id' | 'sellerId' | 'title'>): ShoppableListing => ({
  type: 'product',
  price: { amountCents: 300, currency: 'EUR' },
  status: 'active',
  inventory: { isUnlimited: true },
  ...overrides,
});

const mafe = dishIngredients({ ingredientKeys: ['peanutPaste', 'rice', 'palmOil'], extraIngredients: ['Maggi'] });

describe('ingredients of a dish', () => {
  it('lists catalog ingredients first, then free-text ones, without duplicates', () => {
    expect(dishIngredients({ ingredientKeys: ['rice', 'rice', 'notAKey'], extraIngredients: [' Maggi ', 'Maggi', ''] })).toEqual([
      { key: 'rice' },
      { label: 'Maggi' },
    ]);
    expect(dishIngredients(undefined)).toEqual([]);
  });

  it('matches products linked by the seller, else by title in any language', () => {
    const linked = { title: 'Dinor rouge 1 l', product: emptyProductDetails('food', { ingredientKeys: ['palmOil'] }) };
    expect(ingredientMatchScore(linked, { key: 'palmOil' })).toBe(2);
    expect(ingredientMatchScore({ title: 'Pâte d’arachide 500 g' }, { key: 'peanutPaste' })).toBe(1);
    expect(ingredientMatchScore({ title: 'Brisures de riz parfumé' }, { key: 'rice' })).toBe(1);
    expect(ingredientMatchScore({ title: 'Cube Maggi x100' }, { label: 'Maggi' })).toBe(1);
    expect(ingredientMatchScore({ title: 'Farine de manioc' }, { key: 'rice' })).toBe(0);
  });
});

describe('shop baskets', () => {
  const listings: ShoppableListing[] = [
    product({ id: 'a1', sellerId: 'shopA', title: 'Pâte d’arachide', price: { amountCents: 450, currency: 'EUR' } }),
    product({ id: 'a2', sellerId: 'shopA', title: 'Riz brisé 5 kg', inventory: { isUnlimited: false, quantity: 0 } }),
    product({ id: 'b1', sellerId: 'shopB', title: 'Peanut paste' }),
    product({ id: 'b2', sellerId: 'shopB', title: 'Rice 1 kg' }),
    product({ id: 'b3', sellerId: 'shopB', title: 'Palm oil 1 l' }),
    product({ id: 'b4', sellerId: 'shopB', title: 'Palm oil (draft)', status: 'draft' }),
  ];

  it('ranks shops by how many ingredients they can supply', () => {
    const baskets = buildShopBaskets(mafe, ['shopA', 'shopB'], listings);
    expect(baskets.map((basket) => [basket.sellerId, basket.availableCount])).toEqual([
      ['shopB', 3],
      ['shopA', 1],
    ]);
  });

  it('shows sold-out and missing ingredients as unavailable', () => {
    const shopA = buildShopBaskets(mafe, ['shopA'], listings)[0];
    expect(shopA.lines.map((line) => line.state)).toEqual(['available', 'soldOut', 'notStocked', 'notStocked']);
    expect(shopA.lines[1].listing?.id).toBe('a2');
    expect(shopA.totalCents).toBe(450);
  });

  it('prefers an in-stock product and picks its cheapest variant', () => {
    const withVariants = product({
      id: 'c1',
      sellerId: 'shopC',
      title: 'Riz parfumé',
      product: emptyProductDetails('food', {
        variants: [
          { id: 'big', label: '5 kg', priceCents: 1200, available: true },
          { id: 'small', label: '1 kg', priceCents: 350, available: true },
          { id: 'tiny', label: '500 g', priceCents: 200, available: false },
        ],
      }),
    });
    const soldOut = product({ id: 'c2', sellerId: 'shopC', title: 'Riz', inventory: { isUnlimited: false, quantity: 0 } });
    const line = buildShopBaskets([{ key: 'rice' }], ['shopC'], [soldOut, withVariants])[0].lines[0];
    expect(line).toMatchObject({ state: 'available', variant: { id: 'small' }, unitPriceCents: 350 });
    expect(line.listing?.id).toBe('c1');
  });
});

describe('adding several products at once', () => {
  const [first, second] = demoListings.filter((listing) => listing.sellerId === demoListings[0].sellerId).concat(demoListings[0]);
  const other = demoListings.find((listing) => listing.sellerId !== demoListings[0].sellerId)!;

  it('adds every line from one shop', () => {
    const decision = resolveAddManyToCart({ cart: null, entries: [{ listing: first }, { listing: second }], forceReplace: false });
    expect(decision.kind).toBe('add');
  });

  it('refuses to mix shops and asks before replacing another shop’s cart', () => {
    expect(resolveAddManyToCart({ cart: null, entries: [{ listing: first }, { listing: other }], forceReplace: false }).kind).toBe('not-found');
    const cart = { id: 'c', buyerUserId: 'u', sellerId: other.sellerId, items: [], subtotal: first.price, deliveryFee: first.price, discount: first.price, total: first.price, createdAt: '', updatedAt: '' };
    expect(resolveAddManyToCart({ cart, entries: [{ listing: first }], forceReplace: false }).kind).toBe('requires-replace');
    expect(resolveAddManyToCart({ cart, entries: [{ listing: first }], forceReplace: true }).kind).toBe('add');
  });
});
