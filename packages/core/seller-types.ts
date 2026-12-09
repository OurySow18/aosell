import type { ListingType, SellerProfile, SellerType, VerificationStatus } from './types';

// Single source of truth for the three kinds of sellers, shared by the
// customer, admin and courier apps. firestore.rules mirrors the rules part
// (initialSellerStatus / sellerIsPublic / sellerAllowsListingType) — keep
// both in sync.

export type SellerCategory =
  // individual — meals and homemade products
  | 'homeMeals'
  | 'sauces'
  | 'homeDrinks'
  | 'pastries'
  // restaurant — menu sections
  | 'starters'
  | 'mains'
  | 'sides'
  | 'desserts'
  | 'drinks'
  // shop — grocery aisles…
  | 'spices'
  | 'flours'
  | 'driedFishMeat'
  | 'produce'
  | 'frozen'
  | 'preserves'
  // …and non-food aisles
  | 'cosmetics'
  | 'fabrics'
  | 'homeKitchen';

type SellerTypeRules = {
  /** Listing types this seller may publish. */
  listingTypes: readonly ListingType[];
  /** Categories offered when creating a listing. */
  categories: readonly SellerCategory[];
  /** Restaurants and shops are checked by an admin before going public. */
  requiresApproval: boolean;
};

export const SELLER_TYPE_RULES: Record<SellerType, SellerTypeRules> = {
  individual: {
    listingTypes: ['meal', 'product'],
    categories: ['homeMeals', 'sauces', 'homeDrinks', 'pastries'],
    requiresApproval: false,
  },
  restaurant: {
    listingTypes: ['meal'],
    categories: ['starters', 'mains', 'sides', 'desserts', 'drinks'],
    requiresApproval: true,
  },
  shop: {
    listingTypes: ['product'],
    categories: [
      'spices',
      'flours',
      'driedFishMeat',
      'produce',
      'drinks',
      'frozen',
      'preserves',
      'cosmetics',
      'fabrics',
      'homeKitchen',
    ],
    requiresApproval: true,
  },
};

/** Order in which the seller types are presented: the lightest path first. */
export const SELLER_TYPE_ORDER: readonly SellerType[] = ['individual', 'restaurant', 'shop'];

/** SymbolView names (SF Symbols / Material) for each seller type. */
export const SELLER_TYPE_ICONS = {
  individual: { ios: 'house', android: 'home', web: 'home' },
  restaurant: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  shop: { ios: 'storefront', android: 'storefront', web: 'storefront' },
} as const satisfies Record<SellerType, unknown>;

export function initialVerificationStatus(type: SellerType): VerificationStatus {
  return SELLER_TYPE_RULES[type].requiresApproval ? 'pending' : 'unverified';
}

type SellerStatusFields = Pick<SellerProfile, 'type' | 'verificationStatus'>;

/**
 * Whether buyers can see this seller and its listings. Individuals are
 * self-serve (live unless an admin rejected them); restaurants and shops
 * must have been verified.
 */
export function isSellerPublic(seller: SellerStatusFields) {
  if (seller.type === 'individual') {
    return seller.verificationStatus !== 'rejected';
  }
  return seller.verificationStatus === 'verified';
}

/** A restaurant or shop waiting for an admin's decision. */
export function isAwaitingReview(seller: SellerStatusFields) {
  return SELLER_TYPE_RULES[seller.type].requiresApproval && seller.verificationStatus === 'pending';
}

export type SellerReviewGroup = 'pending' | 'active' | 'rejected';

/** How the admin back-office files a seller. */
export function sellerReviewGroup(seller: SellerStatusFields): SellerReviewGroup {
  if (seller.verificationStatus === 'rejected') return 'rejected';
  return isAwaitingReview(seller) ? 'pending' : 'active';
}

export function allowedListingTypes(type: SellerType) {
  return SELLER_TYPE_RULES[type].listingTypes;
}

export function categoryOptions(type: SellerType): readonly string[] {
  return SELLER_TYPE_RULES[type].categories;
}

const NON_FOOD_CATEGORIES = new Set<string>(['cosmetics', 'fabrics', 'homeKitchen']);

/** Shops mix grocery aisles and non-food ones; UIs mark the difference. */
export function isNonFoodCategory(category: string) {
  return NON_FOOD_CATEGORIES.has(category);
}

/**
 * Food sold online in the EU must show its allergens before purchase
 * (Reg. 1169/2011 Art. 14), so every meal and every product outside a
 * non-food aisle carries `Listing.food`.
 */
export function listingNeedsFoodDetails(type: ListingType, categories: readonly string[]) {
  return type === 'meal' || !categories.some(isNonFoodCategory);
}

const KNOWN_CATEGORIES = new Set<string>(Object.values(SELLER_TYPE_RULES).flatMap((rules) => rules.categories));

export function isKnownCategory(category: string): category is SellerCategory {
  return KNOWN_CATEGORIES.has(category);
}

// ---------------------------------------------------------------------------
// Labels — every app spreads these into its own translations
// (domain.sellerType.* and domain.category.*) so the wording never drifts.
// ---------------------------------------------------------------------------

type LabelLocale = 'en' | 'fr' | 'de';

export const SELLER_TYPE_LABELS: Record<LabelLocale, Record<SellerType, string>> = {
  en: { individual: 'Home cook', restaurant: 'Restaurant', shop: 'Shop' },
  fr: { individual: 'Fait maison', restaurant: 'Restaurant', shop: 'Boutique' },
  de: { individual: 'Hausgemacht', restaurant: 'Restaurant', shop: 'Shop' },
};

export const SELLER_CATEGORY_LABELS: Record<LabelLocale, Record<SellerCategory, string>> = {
  en: {
    homeMeals: 'Home-cooked meals',
    sauces: 'Sauces & condiments',
    homeDrinks: 'Homemade drinks',
    pastries: 'Pastries & snacks',
    starters: 'Starters',
    mains: 'Mains',
    sides: 'Sides',
    desserts: 'Desserts',
    drinks: 'Drinks',
    spices: 'Spices & seasonings',
    flours: 'Flours & grains',
    driedFishMeat: 'Dried fish & meat',
    produce: 'Fruit & vegetables',
    frozen: 'Frozen',
    preserves: 'Canned goods & sauces',
    cosmetics: 'Cosmetics & care',
    fabrics: 'Fashion & fabrics',
    homeKitchen: 'Home & kitchen',
  },
  fr: {
    homeMeals: 'Plats maison',
    sauces: 'Sauces & condiments',
    homeDrinks: 'Boissons maison',
    pastries: 'Pâtisseries & snacks',
    starters: 'Entrées',
    mains: 'Plats',
    sides: 'Accompagnements',
    desserts: 'Desserts',
    drinks: 'Boissons',
    spices: 'Épices & assaisonnements',
    flours: 'Farines & céréales',
    driedFishMeat: 'Poissons & viandes séchés',
    produce: 'Fruits & légumes',
    frozen: 'Surgelés',
    preserves: 'Conserves & sauces',
    cosmetics: 'Cosmétiques & soins',
    fabrics: 'Mode & tissus',
    homeKitchen: 'Maison & cuisine',
  },
  de: {
    homeMeals: 'Hausgemachte Gerichte',
    sauces: 'Saucen & Würzmittel',
    homeDrinks: 'Hausgemachte Getränke',
    pastries: 'Gebäck & Snacks',
    starters: 'Vorspeisen',
    mains: 'Hauptgerichte',
    sides: 'Beilagen',
    desserts: 'Desserts',
    drinks: 'Getränke',
    spices: 'Gewürze',
    flours: 'Mehl & Getreide',
    driedFishMeat: 'Getrockneter Fisch & Fleisch',
    produce: 'Obst & Gemüse',
    frozen: 'Tiefkühlware',
    preserves: 'Konserven & Saucen',
    cosmetics: 'Kosmetik & Pflege',
    fabrics: 'Mode & Stoffe',
    homeKitchen: 'Haushalt & Küche',
  },
};

/** Known keys get the shared label; legacy free-text categories show as typed. */
export function sellerCategoryLabel(category: string, locale: LabelLocale) {
  return isKnownCategory(category) ? SELLER_CATEGORY_LABELS[locale][category] : category;
}
