// The shop side of a seller profile (`SellerProfile.shop`): how buyers get
// their goods, opening hours, what the shop specialises in and the order of
// its aisles. Legal identity is in `SellerProfile.business`.

import { WEEKDAYS, isValidTime, type OpeningSlot } from './culinary/cook';

type Localized = Record<'en' | 'fr' | 'de', string>;

export type ShopSpecialty =
  | 'westAfrican'
  | 'centralAfrican'
  | 'eastAfrican'
  | 'northAfrican'
  | 'caribbean'
  | 'halalMeat'
  | 'freshProduce'
  | 'frozenFish'
  | 'beauty'
  | 'hair'
  | 'wax';

export const SHOP_SPECIALTIES: readonly ShopSpecialty[] = [
  'westAfrican',
  'centralAfrican',
  'eastAfrican',
  'northAfrican',
  'caribbean',
  'freshProduce',
  'frozenFish',
  'halalMeat',
  'beauty',
  'hair',
  'wax',
];

export const SHOP_SPECIALTY_LABELS: Record<ShopSpecialty, Localized> = {
  westAfrican: { en: 'West African groceries', fr: 'Épicerie d’Afrique de l’Ouest', de: 'Westafrikanische Lebensmittel' },
  centralAfrican: { en: 'Central African groceries', fr: 'Épicerie d’Afrique centrale', de: 'Zentralafrikanische Lebensmittel' },
  eastAfrican: { en: 'East African groceries', fr: 'Épicerie d’Afrique de l’Est', de: 'Ostafrikanische Lebensmittel' },
  northAfrican: { en: 'North African groceries', fr: 'Épicerie du Maghreb', de: 'Nordafrikanische Lebensmittel' },
  caribbean: { en: 'Caribbean products', fr: 'Produits des Antilles', de: 'Karibische Produkte' },
  halalMeat: { en: 'Halal meat', fr: 'Viande halal', de: 'Halal-Fleisch' },
  freshProduce: { en: 'Fresh produce (plantain, yam, cassava…)', fr: 'Produits frais (banane plantain, igname, manioc…)', de: 'Frische Ware (Kochbanane, Yams, Maniok…)' },
  frozenFish: { en: 'Frozen fish', fr: 'Poisson surgelé', de: 'Tiefkühlfisch' },
  beauty: { en: 'Beauty & skin care', fr: 'Beauté & soins', de: 'Beauty & Hautpflege' },
  hair: { en: 'Hair, wigs & braids', fr: 'Cheveux, perruques & mèches', de: 'Haare, Perücken & Braids' },
  wax: { en: 'Wax & fabrics', fr: 'Wax & tissus', de: 'Wax & Stoffe' },
};

export interface ShopServices {
  /** Order online, pick up in store. */
  clickAndCollect: boolean;
  /** The shop delivers itself around the store. */
  localDelivery: boolean;
  deliveryRadiusKm?: number;
  /** Ships parcels across Germany. */
  shipping: boolean;
  shippingFeeCents?: number;
  freeShippingFromCents?: number;
}

export interface ShopProfile {
  services: ShopServices;
  minOrderCents?: number;
  schedule: OpeningSlot[];
  specialties: ShopSpecialty[];
  /** ISO codes of the countries most products come from. */
  productOrigins: string[];
  /** Aisles in display order (category keys). */
  sectionOrder: string[];
}

export function emptyShopProfile(overrides: Partial<ShopProfile> = {}): ShopProfile {
  return {
    services: { clickAndCollect: true, localDelivery: false, shipping: false },
    schedule: [],
    specialties: [],
    productOrigins: [],
    sectionOrder: [],
    ...overrides,
  };
}

export type ShopIssue = 'noFulfilment' | 'radiusRequired' | 'invalidSlot' | 'noSchedule';

export function validateShopProfile(shop: ShopProfile): ShopIssue[] {
  const issues: ShopIssue[] = [];
  const { services } = shop;
  if (!services.clickAndCollect && !services.localDelivery && !services.shipping) issues.push('noFulfilment');
  if (services.localDelivery && !(services.deliveryRadiusKm && services.deliveryRadiusKm > 0)) issues.push('radiusRequired');
  if (shop.schedule.some((slot) => !isValidTime(slot.opensAt) || !isValidTime(slot.closesAt) || slot.opensAt >= slot.closesAt)) issues.push('invalidSlot');
  if (services.clickAndCollect && !shop.schedule.length) issues.push('noSchedule');
  return issues;
}

export function isShopOpenAt(shop: Pick<ShopProfile, 'schedule'>, date: Date = new Date()) {
  const day = WEEKDAYS[(date.getDay() + 6) % 7];
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return shop.schedule.some((slot) => slot.day === day && slot.opensAt <= time && time < slot.closesAt);
}

