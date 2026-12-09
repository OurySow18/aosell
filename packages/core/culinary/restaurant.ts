import type { Localized } from './labels';

// The restaurant side of a seller profile (`SellerProfile.restaurant`):
// how guests are served, what the place offers, and how the menu is
// organised. Kitchen, hours, allergens and capacity live in the cook profile
// (`SellerProfile.cook`), which restaurants share with home cooks.

export type PriceRange = 1 | 2 | 3 | 4;

export const PRICE_RANGES: readonly PriceRange[] = [1, 2, 3, 4];

export const PRICE_RANGE_LABELS: Record<PriceRange, Localized> = {
  1: { en: '€ · under €10', fr: '€ · moins de 10 €', de: '€ · unter 10 €' },
  2: { en: '€€ · €10–20', fr: '€€ · 10–20 €', de: '€€ · 10–20 €' },
  3: { en: '€€€ · €20–35', fr: '€€€ · 20–35 €', de: '€€€ · 20–35 €' },
  4: { en: '€€€€ · over €35', fr: '€€€€ · plus de 35 €', de: '€€€€ · über 35 €' },
};

export type RestaurantFeature =
  | 'terrace'
  | 'wheelchairAccessible'
  | 'familyFriendly'
  | 'wifi'
  | 'parking'
  | 'privateRoom'
  | 'liveMusic'
  | 'sportsOnTv'
  | 'cardPayment'
  | 'prayerSpace';

export const RESTAURANT_FEATURES: readonly RestaurantFeature[] = [
  'terrace',
  'wheelchairAccessible',
  'familyFriendly',
  'cardPayment',
  'wifi',
  'parking',
  'privateRoom',
  'liveMusic',
  'sportsOnTv',
  'prayerSpace',
];

export const RESTAURANT_FEATURE_LABELS: Record<RestaurantFeature, Localized> = {
  terrace: { en: 'Terrace', fr: 'Terrasse', de: 'Terrasse' },
  wheelchairAccessible: { en: 'Wheelchair accessible', fr: 'Accessible en fauteuil', de: 'Rollstuhlgerecht' },
  familyFriendly: { en: 'Family friendly', fr: 'Adapté aux familles', de: 'Familienfreundlich' },
  wifi: { en: 'Wi-Fi', fr: 'Wi-Fi', de: 'WLAN' },
  parking: { en: 'Parking', fr: 'Parking', de: 'Parkplätze' },
  privateRoom: { en: 'Private room for events', fr: 'Salle privatisable', de: 'Raum für Feiern' },
  liveMusic: { en: 'Live music', fr: 'Musique live', de: 'Live-Musik' },
  sportsOnTv: { en: 'Football on TV', fr: 'Matchs à la télé', de: 'Fußball im TV' },
  cardPayment: { en: 'Card payment on site', fr: 'Carte bancaire sur place', de: 'Kartenzahlung vor Ort' },
  prayerSpace: { en: 'Prayer space', fr: 'Espace de prière', de: 'Gebetsraum' },
};

export interface RestaurantService {
  dineIn: boolean;
  seats?: number;
  takeaway: boolean;
  reservations: boolean;
  /** Phone for reservations, if different from the business phone. */
  reservationPhone?: string;
}

export interface RestaurantProfile {
  service: RestaurantService;
  priceRange?: PriceRange;
  /** Typical minutes from order to ready. */
  averagePrepMinutes?: number;
  features: RestaurantFeature[];
  /** Alcohol served on site — needs a Gaststättenerlaubnis in most German states. */
  servesAlcohol: boolean;
  /** Every dish on the menu is halal. */
  halalOnly: boolean;
  /** Menu sections in display order (category keys or custom names). */
  sectionOrder: string[];
}

export function emptyRestaurantProfile(overrides: Partial<RestaurantProfile> = {}): RestaurantProfile {
  return {
    service: { dineIn: true, takeaway: true, reservations: false },
    features: [],
    servesAlcohol: false,
    halalOnly: false,
    sectionOrder: [],
    ...overrides,
  };
}

export type RestaurantIssue = 'noServiceMode' | 'seatsForDineIn';

export function validateRestaurantProfile(profile: RestaurantProfile): RestaurantIssue[] {
  const issues: RestaurantIssue[] = [];
  if (!profile.service.dineIn && !profile.service.takeaway) issues.push('noServiceMode');
  if (profile.service.dineIn && profile.service.seats !== undefined && profile.service.seats <= 0) issues.push('seatsForDineIn');
  return issues;
}

/**
 * Groups listings into menu sections: the restaurant's own order first,
 * then the default category order, then anything uncategorised.
 */
export function groupIntoSections<T extends { categories: readonly string[] }>(
  items: readonly T[],
  sectionOrder: readonly string[],
  defaultOrder: readonly string[],
  fallbackKey = 'other'
): { key: string; items: T[] }[] {
  const order = [...sectionOrder, ...defaultOrder.filter((key) => !sectionOrder.includes(key))];
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = item.categories[0] ?? fallbackKey;
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  const known = order.filter((key) => buckets.has(key));
  const unknown = [...buckets.keys()].filter((key) => !order.includes(key));
  return [...known, ...unknown].map((key) => ({ key, items: buckets.get(key)! }));
}
