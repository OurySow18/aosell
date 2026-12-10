import type { Cuisine } from './culinary/cuisines';
import { findGermanCity, SUPPORTED_COUNTRY_CODE } from './places';
import { SELLER_TYPE_RULES, initialVerificationStatus } from './seller-types';
import type { DeliveryMode, SellerProfile, SellerType } from './types';

// Creating a shop: the same fields and limits as "Become a seller" in the
// customer app (apps/customer/src/lib/validations/seller-profile.ts), so both
// apps create the same profile.

export type ShopApplication = {
  type: SellerType;
  brandName: string;
  description: string;
  city: string;
  countryCode: string;
  deliveryModes: DeliveryMode[];
  cuisineSpecialties: Cuisine[];
};

export const BRAND_NAME_MIN = 2;
export const BRAND_NAME_MAX = 80;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 300;

export type ShopApplicationIssue =
  | 'brandTooShort'
  | 'brandTooLong'
  | 'descriptionTooShort'
  | 'descriptionTooLong'
  | 'cityTooShort'
  | 'cityUnknown'
  | 'countryCodeInvalid'
  | 'deliveryRequired';

export function emptyShopApplication(type: SellerType = 'restaurant'): ShopApplication {
  return { type, brandName: '', description: '', city: '', countryCode: SUPPORTED_COUNTRY_CODE, deliveryModes: ['aosell'], cuisineSpecialties: [] };
}

/** Cuisine origins only make sense for sellers who cook. */
export function sellerCooks(type: SellerType) {
  return SELLER_TYPE_RULES[type].listingTypes.includes('meal');
}

export function validateShopDetails(input: Pick<ShopApplication, 'brandName' | 'description' | 'city' | 'countryCode'>): ShopApplicationIssue[] {
  const issues: ShopApplicationIssue[] = [];
  const brand = input.brandName.trim();
  const description = input.description.trim();
  if (brand.length < BRAND_NAME_MIN) issues.push('brandTooShort');
  if (brand.length > BRAND_NAME_MAX) issues.push('brandTooLong');
  if (description.length < DESCRIPTION_MIN) issues.push('descriptionTooShort');
  if (description.length > DESCRIPTION_MAX) issues.push('descriptionTooLong');
  if (!input.city.trim()) issues.push('cityTooShort');
  else if (!findGermanCity(input.city)) issues.push('cityUnknown');
  if (!/^[A-Za-z]{2}$/.test(input.countryCode.trim())) issues.push('countryCodeInvalid');
  return issues;
}

export function validateShopApplication(input: ShopApplication): ShopApplicationIssue[] {
  const issues = validateShopDetails(input);
  if (!input.deliveryModes.length) issues.push('deliveryRequired');
  return issues;
}

/** The new profile; restaurants and shops wait for an admin, home cooks start right away. */
export function sellerProfileFromApplication(
  input: ShopApplication,
  owner: { id: string; email: string },
  id: string,
  now: Date = new Date()
): SellerProfile {
  // Always the official spelling from the list ("munich" → "München").
  const city = findGermanCity(input.city) ?? input.city.trim();
  return {
    id,
    ownerUserId: owner.id,
    type: input.type,
    brandName: input.brandName.trim(),
    description: input.description.trim(),
    email: owner.email,
    countryCode: input.countryCode.trim().toUpperCase(),
    city,
    deliveryModes: [...new Set(input.deliveryModes)],
    verificationStatus: initialVerificationStatus(input.type),
    tags: [input.type, city.toLowerCase()],
    cuisineSpecialties: sellerCooks(input.type) ? input.cuisineSpecialties : [],
    followerCount: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
