import {
  ALLERGENS,
  CUISINE_INFO,
  DISH_KEYS,
  INGREDIENTS,
  type IngredientKey,
  applyDerivedFacts,
  canPublishFood,
  checkCompliance,
  cuisineLabels,
  deriveFromIngredients,
  dishFacts,
  emptyCookProfile,
  emptyFoodDetails,
  foodDetailsFromDish,
  foodFit,
  isBriefingValidForStart,
  isCookCompliant,
  referenceDish,
  searchDishes,
  stripUndefined,
  validateCookProfile,
  validateFoodDetails,
} from '@aosell/core/culinary';
import { listingNeedsFoodDetails } from '@aosell/core/seller-types';
import { demoListings } from '@/services/mock-data';

describe('allergen catalog', () => {
  it('lists the 14 EU allergens of Regulation 1169/2011 Annex II', () => {
    expect(ALLERGENS).toHaveLength(14);
  });

  it('only references known ingredients in reference dishes', () => {
    for (const key of DISH_KEYS) {
      const dish = referenceDish(key);
      for (const ingredient of [...dish.ingredients, ...(dish.optionalIngredients ?? [])]) {
        expect(ingredient in INGREDIENTS).toBe(true);
      }
      for (const cuisine of dish.cuisines) {
        expect(cuisine in CUISINE_INFO).toBe(true);
      }
    }
  });
});

describe('deriveFromIngredients', () => {
  it('flags peanuts in mafé', () => {
    expect(dishFacts('mafe').allergens).toContain('peanuts');
  });

  it('flags fish and molluscs from guedj and yete in thiéboudienne', () => {
    expect(dishFacts('thieboudienne').allergens).toContain('fish');
    expect(dishFacts('thieboudienne', ['yete']).allergens).toContain('molluscs');
  });

  it('flags crustaceans from ground crayfish in egusi', () => {
    expect(dishFacts('egusiSoup').allergens).toContain('crustaceans');
  });

  it('turns bouillon cubes into "may contain" plus a flavour enhancer', () => {
    const facts = deriveFromIngredients(['bouillonCube']);
    expect(facts.mayContain).toEqual(expect.arrayContaining(['gluten', 'celery']));
    expect(facts.additives).toContain('flavourEnhancer');
  });

  it('derives diets from ingredients and never derives halal', () => {
    const vegan = deriveFromIngredients(['rice', 'onion', 'tomatoPaste']);
    expect(vegan.diets).toEqual(expect.arrayContaining(['vegan', 'vegetarian', 'noPork']));
    expect(vegan.diets).not.toContain('halal');

    const pork = deriveFromIngredients(['pork']);
    expect(pork.diets).not.toContain('noPork');
    expect(pork.diets).not.toContain('vegetarian');
  });

  it('ignores unknown ingredient keys', () => {
    expect(deriveFromIngredients(['not-a-real-ingredient']).allergens).toEqual([]);
  });
});

describe('validateFoodDetails', () => {
  const confirmed = '2026-12-01T10:00:00.000Z';

  it('blocks publishing until allergens are confirmed', () => {
    const food = applyDerivedFacts(emptyFoodDetails({ ingredientKeys: ['rice'] }));
    expect(canPublishFood(food)).toBe(false);
    expect(canPublishFood({ ...food, allergensConfirmedAt: confirmed })).toBe(true);
  });

  it('reports an allergen the ingredients contain but the cook removed', () => {
    const food = emptyFoodDetails({ ingredientKeys: ['peanutPaste'], allergensConfirmedAt: confirmed });
    const issues = validateFoodDetails(food);
    expect(issues).toContainEqual({ code: 'undeclaredAllergen', severity: 'error', allergen: 'peanuts' });
  });

  it('rejects a vegan claim on a dish with meat', () => {
    const food = applyDerivedFacts(
      emptyFoodDetails({ ingredientKeys: ['beef'] as IngredientKey[], allergensConfirmedAt: confirmed }),
    );
    const issues = validateFoodDetails({ ...food, diets: [...food.diets, 'vegan'] });
    expect(issues).toContainEqual({ code: 'dietConflict', severity: 'error', diet: 'vegan' });
  });

  it('starts a listing from a reference dish with its allergens filled in', () => {
    const food = foodDetailsFromDish('mafe');
    expect(food.allergens).toContain('peanuts');
    expect(food.cuisine).toBe('senegalese');
  });
});

describe('foodFit', () => {
  it('separates contains, may contain and safe', () => {
    const food = applyDerivedFacts(emptyFoodDetails({ ingredientKeys: ['peanutPaste', 'bouillonCube'] }));
    expect(foodFit(food, { avoidAllergens: ['peanuts'], requiredDiets: [] }).allergens).toBe('contains');
    expect(foodFit(food, { avoidAllergens: ['celery'], requiredDiets: [] }).allergens).toBe('mayContain');
    expect(foodFit(food, { avoidAllergens: ['sesame'], requiredDiets: [] }).allergens).toBe('safe');
  });

  it('does not call a dish too spicy when chili comes on the side', () => {
    const food = emptyFoodDetails({ spiceLevel: 4, chiliOnSide: true });
    expect(foodFit(food, { avoidAllergens: [], requiredDiets: [], maxSpiceLevel: 1 }).tooSpicy).toBe(false);
  });
});

describe('cook compliance', () => {
  const now = new Date('2026-12-09T12:00:00.000Z');
  const verified = (type: 'tradeRegistration' | 'foodBusinessRegistration') => ({ type, sellerId: 'seller-1', status: 'verified' as const });

  it('requires trade registration, food business registration and the IfSG briefing for home cooks', () => {
    const states = checkCompliance({ kitchenType: 'home', documents: [] }, now).map((check) => check.state);
    expect(states).toEqual(['missing', 'missing', 'missing']);
  });

  it('expires the IfSG briefing two years after the last refresher', () => {
    const compliance = [
      verified('tradeRegistration'),
      verified('foodBusinessRegistration'),
      { type: 'infectionProtectionBriefing' as const, sellerId: 'seller-1', status: 'verified' as const, issuedAt: '2024-11-01T00:00:00.000Z' },
    ];
    expect(isCookCompliant({ kitchenType: 'home', documents: compliance }, now)).toBe(false);

    const refreshed = [...compliance.slice(0, 2), { ...compliance[2], refreshedAt: '2026-06-01T00:00:00.000Z' }];
    expect(isCookCompliant({ kitchenType: 'home', documents: refreshed }, now)).toBe(true);
  });

  it('never counts a document under review as valid', () => {
    const pending = [verified('tradeRegistration'), verified('foodBusinessRegistration'), { type: 'infectionProtectionBriefing' as const, sellerId: 'seller-1', status: 'submitted' as const, issuedAt: '2026-11-01T00:00:00.000Z' }];
    expect(isCookCompliant({ kitchenType: 'home', documents: pending }, now)).toBe(false);
  });

  it('flags malformed opening hours', () => {
    const cook = emptyCookProfile({ schedule: [{ day: 'mon', opensAt: '18:00', closesAt: '12:00' }] });
    expect(validateCookProfile(cook)).toContain('invalidSlot');
    expect(validateCookProfile(emptyCookProfile({ schedule: [{ day: 'mon', opensAt: '11:30', closesAt: '21:00' }] }))).toEqual([]);
  });

  it('accepts a first briefing only if it is at most three months old', () => {
    expect(isBriefingValidForStart('2026-10-01T00:00:00.000Z', now)).toBe(true);
    expect(isBriefingValidForStart('2026-06-01T00:00:00.000Z', now)).toBe(false);
  });
});

describe('helpers', () => {
  it('finds dishes by alias without accents', () => {
    expect(searchDishes('ceebu jen')).toContain('thieboudienne');
  });

  it('exposes one label per cuisine and locale', () => {
    expect(cuisineLabels('fr').senegalese).toBe('Sénégalaise');
    expect(Object.keys(cuisineLabels('de'))).toHaveLength(Object.keys(CUISINE_INFO).length);
  });

  it('removes nested undefined values before Firestore writes', () => {
    expect(stripUndefined({ a: 1, b: undefined, c: { d: undefined, e: [1, undefined] } })).toEqual({ a: 1, c: { e: [1] } });
  });
});

describe('demo listings', () => {
  it('ship valid, publishable allergen declarations', () => {
    const declared = demoListings.filter((listing) => listing.food);
    expect(declared.length).toBeGreaterThan(0);
    for (const listing of declared) {
      expect(canPublishFood(listing.food!)).toBe(true);
    }
  });
});

describe('listingNeedsFoodDetails', () => {
  it('requires a declaration for meals and food aisles, not for fabrics', () => {
    expect(listingNeedsFoodDetails('meal', [])).toBe(true);
    expect(listingNeedsFoodDetails('product', ['sauces'])).toBe(true);
    expect(listingNeedsFoodDetails('product', ['fabrics'])).toBe(false);
  });
});

describe('allergens: "I don\'t know"', () => {
  const { emptyFoodDetails, canPublishFood, validateFoodDetails } = jest.requireActual('@aosell/core/culinary');
  const { allergenMatch } = jest.requireActual('@aosell/core/culinary/allergens');
  const base = emptyFoodDetails({ extraIngredients: ['riz'] });

  it('lets an unconfirmed dish be published when the cook does not know', () => {
    expect(canPublishFood(base)).toBe(false);
    expect(canPublishFood({ ...base, allergensUnknown: true })).toBe(true);
    expect(validateFoodDetails({ ...base, allergensUnknown: true }).some((issue: { code: string }) => issue.code === 'allergensNotConfirmed')).toBe(false);
  });

  it('is never "safe" for a buyer avoiding allergens', () => {
    const unknown = { allergens: [], mayContain: [], allergensUnknown: true };
    expect(allergenMatch(unknown, ['peanuts'])).toBe('unknown');
    expect(allergenMatch(unknown, [])).toBe('safe');
    expect(allergenMatch({ ...unknown, allergens: ['peanuts'] }, ['peanuts'])).toBe('contains');
  });
});

describe('allergens: "yes, I know them" is confirmed when publishing', () => {
  const { emptyFoodDetails, canPublishFood, foodWithConfirmation } = jest.requireActual('@aosell/core/culinary');
  const base = emptyFoodDetails({ extraIngredients: ['riz'] });

  it('needs no separate confirmation tick', () => {
    expect(canPublishFood({ ...base, allergensUnknown: false })).toBe(true);
  });

  it('stamps the confirmation on save, and never for "I don\'t know"', () => {
    const now = new Date('2026-12-18T22:00:00Z');
    expect(foodWithConfirmation({ ...base, allergensUnknown: false }, now).allergensConfirmedAt).toBe(now.toISOString());
    expect(foodWithConfirmation({ ...base, allergensUnknown: true, allergensConfirmedAt: 'x' }, now).allergensConfirmedAt).toBeUndefined();
    // Confirmed before the question existed: still a "yes".
    expect(foodWithConfirmation({ ...base, allergensConfirmedAt: '2026-01-01' }, now).allergensUnknown).toBe(false);
  });
});

describe('handover time (when the courier may come / delivery starts)', () => {
  const { parseClockTime } = jest.requireActual('@aosell/core/culinary');
  it('reads the usual ways of writing a time', () => {
    expect(['12', '12h', '12h30', '12:30', '12.30', '9:5', ' 7 h 15 '].map(parseClockTime)).toEqual(['12:00', '12:00', '12:30', '12:30', '12:30', '09:05', '07:15']);
  });
  it('refuses what is not a time', () => {
    expect(['', 'midi', '24:00', '12:60', '1230'].map(parseClockTime)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
});
