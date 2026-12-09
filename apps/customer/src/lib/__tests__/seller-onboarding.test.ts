import {
  emptyShopApplication,
  sellerCooks,
  sellerProfileFromApplication,
  validateShopApplication,
  validateShopDetails,
  type ShopApplication,
} from '@aosell/core/seller-onboarding';

function application(overrides: Partial<ShopApplication> = {}): ShopApplication {
  return {
    ...emptyShopApplication('restaurant'),
    brandName: '  Chez Awa  ',
    description: 'Thiéboudienne et yassa faits maison.',
    city: ' Bremen ',
    countryCode: 'de',
    cuisineSpecialties: ['senegalese'],
    ...overrides,
  };
}

const owner = { id: 'user-1', email: 'seller@example.com' };
const now = new Date('2026-12-09T10:00:00Z');

describe('shop application', () => {
  it('accepts a complete application', () => {
    expect(validateShopApplication(application())).toEqual([]);
  });

  it('reports each invalid field', () => {
    expect(validateShopDetails(application({ brandName: 'A', description: 'court', city: ' ', countryCode: 'DEU' }))).toEqual([
      'brandTooShort',
      'descriptionTooShort',
      'cityTooShort',
      'countryCodeInvalid',
    ]);
    expect(validateShopApplication(application({ deliveryModes: [] }))).toEqual(['deliveryRequired']);
  });

  it('only cooks pick cuisines', () => {
    expect(sellerCooks('individual')).toBe(true);
    expect(sellerCooks('restaurant')).toBe(true);
    expect(sellerCooks('shop')).toBe(false);
  });
});

describe('sellerProfileFromApplication', () => {
  it('builds a pending restaurant profile with trimmed fields', () => {
    const profile = sellerProfileFromApplication(application({ deliveryModes: ['aosell', 'aosell', 'seller'] }), owner, 'seller-1', now);
    expect(profile).toMatchObject({
      id: 'seller-1',
      ownerUserId: 'user-1',
      type: 'restaurant',
      brandName: 'Chez Awa',
      city: 'Bremen',
      countryCode: 'DE',
      deliveryModes: ['aosell', 'seller'],
      verificationStatus: 'pending',
      tags: ['restaurant', 'bremen'],
      cuisineSpecialties: ['senegalese'],
      createdAt: now.toISOString(),
    });
  });

  it('lets a home cook start unverified and drops cuisines for shops', () => {
    expect(sellerProfileFromApplication(application({ type: 'individual' }), owner, 's', now).verificationStatus).toBe('unverified');
    const shop = sellerProfileFromApplication(application({ type: 'shop' }), owner, 's', now);
    expect(shop.verificationStatus).toBe('pending');
    expect(shop.cuisineSpecialties).toEqual([]);
  });
});
