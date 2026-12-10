import {
  basePrice,
  emptyProductDetails,
  findBannedSubstances,
  formatBasePrice,
  fromPriceCents,
  productFactLines,
  productKindForCategory,
  textileComposition,
  validateProductDetails,
  validateVariants,
  variantAsSelectedOption,
  type ProductDetails,
  type ProductVariant,
} from '@aosell/core/product';
import { emptyShopProfile, isShopOpenAt, validateShopProfile } from '@aosell/core/shop';
import { addOrIncrementItem, cartLineKey } from '@/lib/cart';
import { demoListings } from '@/services/mock-data';

const variant = (overrides: Partial<ProductVariant> = {}): ProductVariant => ({
  id: 'v1',
  label: '500 g',
  priceCents: 450,
  available: true,
  netQuantity: { amount: 500, unit: 'g' },
  ...overrides,
});

const completeFood = (): ProductDetails =>
  emptyProductDetails('food', {
    netQuantity: { amount: 1, unit: 'kg' },
    packagedFood: { responsibleOperator: 'Afro Import GmbH, Hafenstr. 1, 28217 Bremen', germanLabel: true, nutrition: 'exempt' },
  });

describe('unit price (PAngV)', () => {
  it('converts to price per kg, litre or metre', () => {
    expect(basePrice(450, { amount: 500, unit: 'g' })).toEqual({ cents: 900, per: 'kg' });
    expect(basePrice(299, { amount: 330, unit: 'ml' })).toEqual({ cents: 906, per: 'l' });
    expect(basePrice(2400, { amount: 5.5, unit: 'm' })).toEqual({ cents: 436, per: 'm' });
  });

  it('has no unit price for pieces or missing quantities', () => {
    expect(basePrice(500, { amount: 6, unit: 'piece' })).toBeUndefined();
    expect(basePrice(500, undefined)).toBeUndefined();
    expect(basePrice(500, { amount: 0, unit: 'g' })).toBeUndefined();
  });

  it('formats it for display', () => {
    expect(formatBasePrice(450, { amount: 500, unit: 'g' }, 'de')).toMatch(/9,00\s€ \/ kg/);
  });
});

describe('variants', () => {
  it('flags empty, duplicate and unpriced variants', () => {
    expect(validateVariants([variant(), variant({ id: 'v2' })])).toEqual(['duplicateLabel']);
    expect(validateVariants([variant({ label: ' ', priceCents: 0 })])).toEqual(expect.arrayContaining(['emptyLabel', 'invalidPrice']));
  });

  it('shows the cheapest available variant as the "from" price', () => {
    const variants = [variant({ priceCents: 800, id: 'a' }), variant({ priceCents: 450, id: 'b', available: false }), variant({ priceCents: 600, id: 'c' })];
    expect(fromPriceCents(999, variants)).toBe(600);
    expect(fromPriceCents(999, [])).toBe(999);
  });

  it('goes through the cart as an option, one line per variant, at the variant price', () => {
    const listing = { ...demoListings[0], price: { amountCents: 450, currency: 'EUR' as const } };
    const small = variantAsSelectedOption(variant(), 450, 'Weight');
    const big = variantAsSelectedOption(variant({ id: 'v2', label: '1 kg', priceCents: 800 }), 450, 'Weight');
    const items = addOrIncrementItem(addOrIncrementItem([], listing, [small]), listing, [big]);
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.unitPriceSnapshot.amountCents)).toEqual([450, 800]);
    expect(cartLineKey(items[0])).not.toBe(cartLineKey(items[1]));
  });
});

describe('product labelling', () => {
  it('maps shop aisles to a product kind', () => {
    expect(productKindForCategory('cosmetics')).toBe('cosmetic');
    expect(productKindForCategory('fabrics')).toBe('textile');
    expect(productKindForCategory('spices')).toBe('food');
    expect(productKindForCategory(undefined)).toBe('food');
  });

  it('requires the LMIV basics for packaged food', () => {
    expect(validateProductDetails(emptyProductDetails('food'))).toEqual(
      expect.arrayContaining(['netQuantityMissing', 'responsibleOperatorMissing', 'nutritionMissing', 'germanLabelMissing'])
    );
    expect(validateProductDetails(completeFood())).toEqual([]);
  });

  it('needs an age limit for alcoholic drinks, and blocks age-restricted products for now', () => {
    const palmWine = completeFood();
    palmWine.packagedFood!.alcoholPercent = 5;
    expect(validateProductDetails(palmWine)).toEqual(['ageRequired', 'ageRestrictedUnavailable']);
    expect(validateProductDetails({ ...palmWine, minimumAge: 16 })).toEqual(['ageRestrictedUnavailable']);
    expect(validateProductDetails({ ...completeFood(), minimumAge: 18 })).toEqual(['ageRestrictedUnavailable']);
  });

  it('needs a quantity on every variant', () => {
    const rice = { ...completeFood(), netQuantity: undefined, variants: [variant(), variant({ id: 'v2', label: '5 kg', netQuantity: undefined })] };
    expect(validateProductDetails(rice)).toEqual(['netQuantityMissing']);
  });

  it('blocks cosmetics with banned skin-lightening substances', () => {
    expect(findBannedSubstances('Aqua, Glycerin, HYDROQUINONE, Parfum')).toEqual(['Hydroquinone']);
    expect(findBannedSubstances('Aqua, Clobetasol Propionate')).toEqual(['Clobetasol propionate']);
    expect(findBannedSubstances('Butyrospermum Parkii Butter, Cocos Nucifera Oil')).toEqual([]);

    const cream = emptyProductDetails('cosmetic', {
      netQuantity: { amount: 250, unit: 'ml' },
      cosmetic: { inci: 'Aqua, Hydroquinone', responsiblePerson: 'Beauty Import GmbH, Bremen', cpnpNotified: true },
    });
    expect(validateProductDetails(cream)).toEqual(['bannedSubstance']);
  });

  it('checks the textile composition adds up to 100 %', () => {
    const wax = emptyProductDetails('textile', { textile: { fibres: [{ fibre: 'cotton', percent: 100 }], lengthM: 5.5 } });
    expect(validateProductDetails(wax)).toEqual([]);
    expect(validateProductDetails({ ...wax, textile: { fibres: [{ fibre: 'cotton', percent: 60 }] } })).toEqual(['compositionInvalid']);
    expect(textileComposition([{ fibre: 'polyester', percent: 35 }, { fibre: 'cotton', percent: 65 }], 'de')).toBe('65 % Baumwolle, 35 % Polyester');
  });

  it('lists the facts in the buyer’s language', () => {
    const food = completeFood();
    food.packagedFood!.countryOfOrigin = 'SN';
    const lines = productFactLines(food, 'fr', (code) => (code === 'SN' ? 'Sénégal' : code));
    expect(lines).toEqual(
      expect.arrayContaining([
        { label: 'Quantité nette', value: '1 kg' },
        { label: 'Origine', value: 'Sénégal' },
        { label: 'Producteur / importateur', value: 'Afro Import GmbH, Hafenstr. 1, 28217 Bremen' },
      ])
    );
  });
});

describe('shop profile', () => {
  it('needs a way to get the goods, a radius for delivery and hours for click & collect', () => {
    const none = emptyShopProfile({ services: { clickAndCollect: false, localDelivery: false, shipping: false } });
    expect(validateShopProfile(none)).toEqual(['noFulfilment']);
    const delivery = emptyShopProfile({ services: { clickAndCollect: false, localDelivery: true, shipping: false } });
    expect(validateShopProfile(delivery)).toEqual(['radiusRequired']);
    expect(validateShopProfile(emptyShopProfile())).toEqual(['noSchedule']);
  });

  it('knows when the shop is open', () => {
    const shop = emptyShopProfile({ schedule: [{ day: 'sat', opensAt: '09:00', closesAt: '19:00' }] });
    expect(isShopOpenAt(shop, new Date(2026, 11, 12, 10, 0))).toBe(true); // Saturday
    expect(isShopOpenAt(shop, new Date(2026, 11, 13, 10, 0))).toBe(false); // Sunday
  });
});
