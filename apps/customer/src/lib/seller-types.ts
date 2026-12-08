import { translate } from '@/lib/i18n';
import type { ListingType, SellerProfile, SellerType, VerificationStatus } from '@/types/domain';

// Single source of truth for what each kind of seller may do. Mirrored by
// firestore.rules (sellerCanList / sellerCanPublish) — keep both in sync.

type SellerTypeRules = {
  /** Listing types this seller may publish. */
  listingTypes: readonly ListingType[];
  /** Category keys offered in the listing editor (labels: domain.category.*). */
  categories: readonly string[];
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

/** SymbolView names (SF Symbols / Material) for each seller type. */
export const SELLER_TYPE_ICONS = {
  individual: { ios: 'house', android: 'home', web: 'home' },
  restaurant: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  shop: { ios: 'storefront', android: 'storefront', web: 'storefront' },
} as const satisfies Record<SellerType, unknown>;

/** Order the onboarding presents the choices in: the lightest path first. */
export const SELLER_TYPE_ORDER: readonly SellerType[] = ['individual', 'restaurant', 'shop'];

export function initialVerificationStatus(type: SellerType): VerificationStatus {
  return SELLER_TYPE_RULES[type].requiresApproval ? 'pending' : 'unverified';
}

/**
 * Whether buyers can see this seller and its listings. Individuals are
 * self-serve (live unless an admin rejected them); restaurants and shops
 * must have been verified.
 */
export function isSellerPublic(seller: Pick<SellerProfile, 'type' | 'verificationStatus'>) {
  if (seller.type === 'individual') {
    return seller.verificationStatus !== 'rejected';
  }
  return seller.verificationStatus === 'verified';
}

export function allowedListingTypes(type: SellerType) {
  return SELLER_TYPE_RULES[type].listingTypes;
}

export function categoryOptions(type: SellerType) {
  return SELLER_TYPE_RULES[type].categories;
}

const NON_FOOD_CATEGORIES = new Set(['cosmetics', 'fabrics', 'homeKitchen']);

/** Shops mix grocery aisles and non-food ones; the editor marks the difference. */
export function isNonFoodCategory(category: string) {
  return NON_FOOD_CATEGORIES.has(category);
}

const ALL_CATEGORY_KEYS = new Set(Object.values(SELLER_TYPE_RULES).flatMap((rules) => rules.categories));

/** Known keys get a translated label; legacy free-text categories show as typed. */
export function getCategoryLabel(category: string) {
  return ALL_CATEGORY_KEYS.has(category) ? translate(`domain.category.${category}`) : category;
}
