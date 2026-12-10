// Products sold by shops (`Listing.product`): what EU and German law require
// on a product page before purchase, by kind of product.
//
// - Packaged food (LMIV, Reg. 1169/2011 Art. 9 + 14): name, ingredients and
//   allergens (kept in `Listing.food`), net quantity, storage, the food
//   business operator in the EU (importer for African products), country of
//   origin when relevant, nutrition table unless exempt (Annex V), alcohol
//   by volume above 1.2 %. The best-before date changes per batch and is
//   not required before purchase (Art. 14(1)). Labels must be in German
//   (Art. 15): imported goods need a German sticker.
// - Unit price (PAngV § 4): goods sold by weight, volume or length show the
//   price per 1 kg, 1 l or 1 m next to the price.
// - Cosmetics (Reg. 1223/2009 Art. 19): INCI list, EU responsible person,
//   CPNP notification, period after opening. Some substances are banned —
//   notably skin-lightening agents (hydroquinone, mercury, corticosteroids),
//   still found in imported creams.
// - Textiles (Reg. 1007/2011): fibre composition in percent.
// - Alcohol (JuSchG § 9): 16+ for beer and wine, 18+ for spirits.

import type { IngredientKey } from './culinary/ingredients';
import type { SelectedOption } from './culinary/options';

export type ProductLocale = 'en' | 'fr' | 'de';
type Localized = Record<ProductLocale, string>;

export type ProductKind = 'food' | 'cosmetic' | 'textile' | 'household';

export const PRODUCT_KIND_LABELS: Record<ProductKind, Localized> = {
  food: { en: 'Food & drinks', fr: 'Alimentaire', de: 'Lebensmittel' },
  cosmetic: { en: 'Cosmetics', fr: 'Cosmétiques', de: 'Kosmetik' },
  textile: { en: 'Fabrics & clothing', fr: 'Tissus & vêtements', de: 'Stoffe & Kleidung' },
  household: { en: 'Household', fr: 'Maison', de: 'Haushalt' },
};

const KIND_BY_CATEGORY: Record<string, ProductKind> = { cosmetics: 'cosmetic', fabrics: 'textile', homeKitchen: 'household' };

/** Shop aisles map to a product kind; every other aisle is food. */
export function productKindForCategory(category: string | undefined): ProductKind {
  return (category && KIND_BY_CATEGORY[category]) || 'food';
}

// ── Net quantity and unit price ────────────────────────────────────────

export type QuantityUnit = 'g' | 'kg' | 'ml' | 'l' | 'm' | 'piece';

export const QUANTITY_UNITS: readonly QuantityUnit[] = ['g', 'kg', 'ml', 'l', 'm', 'piece'];

export const QUANTITY_UNIT_LABELS: Record<QuantityUnit, Localized> = {
  g: { en: 'g', fr: 'g', de: 'g' },
  kg: { en: 'kg', fr: 'kg', de: 'kg' },
  ml: { en: 'ml', fr: 'ml', de: 'ml' },
  l: { en: 'l', fr: 'l', de: 'l' },
  m: { en: 'm', fr: 'm', de: 'm' },
  piece: { en: 'pcs', fr: 'pièce(s)', de: 'Stück' },
};

export interface NetQuantity {
  amount: number;
  unit: QuantityUnit;
}

export function formatNetQuantity(quantity: NetQuantity, locale: ProductLocale) {
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quantity.amount);
  return `${amount} ${QUANTITY_UNIT_LABELS[quantity.unit][locale]}`;
}

export type BasePriceUnit = 'kg' | 'l' | 'm';

const TO_BASE: Partial<Record<QuantityUnit, { per: BasePriceUnit; factor: number }>> = {
  g: { per: 'kg', factor: 1000 },
  kg: { per: 'kg', factor: 1 },
  ml: { per: 'l', factor: 1000 },
  l: { per: 'l', factor: 1 },
  m: { per: 'm', factor: 1 },
};

/** PAngV unit price: price per 1 kg / 1 l / 1 m. Undefined for pieces. */
export function basePrice(priceCents: number, quantity: NetQuantity | undefined): { cents: number; per: BasePriceUnit } | undefined {
  if (!quantity || !(quantity.amount > 0)) return undefined;
  const base = TO_BASE[quantity.unit];
  if (!base) return undefined;
  return { cents: Math.round((priceCents * base.factor) / quantity.amount), per: base.per };
}

export function formatBasePrice(priceCents: number, quantity: NetQuantity | undefined, locale: ProductLocale, currency = 'EUR') {
  const price = basePrice(priceCents, quantity);
  if (!price) return undefined;
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency }).format(price.cents / 100);
  return `${money} / ${price.per}`;
}

// ── Variants ───────────────────────────────────────────────────────────

/** One sellable version of a product (500 g / 1 kg, 6 yards / 12 yards…). */
export interface ProductVariant {
  id: string;
  label: string;
  priceCents: number;
  netQuantity?: NetQuantity;
  available: boolean;
  sku?: string;
}

export const MAX_VARIANTS = 12;
/** Variants travel through cart and orders as a selected option of this group. */
export const VARIANT_GROUP_ID = 'variant';

export function newVariantId() {
  return `v_${Math.random().toString(36).slice(2, 10)}`;
}

export type VariantIssue = 'emptyLabel' | 'duplicateLabel' | 'invalidPrice' | 'invalidQuantity' | 'tooMany';

export function validateVariants(variants: readonly ProductVariant[]): VariantIssue[] {
  const issues = new Set<VariantIssue>();
  if (variants.length > MAX_VARIANTS) issues.add('tooMany');
  const labels = new Set<string>();
  for (const variant of variants) {
    const label = variant.label.trim().toLowerCase();
    if (!label) issues.add('emptyLabel');
    else if (labels.has(label)) issues.add('duplicateLabel');
    labels.add(label);
    if (!Number.isInteger(variant.priceCents) || variant.priceCents <= 0) issues.add('invalidPrice');
    if (variant.netQuantity && !(variant.netQuantity.amount > 0)) issues.add('invalidQuantity');
  }
  return [...issues];
}

/** Lowest price among available variants (the "from" price), else the listing price. */
export function fromPriceCents(listingPriceCents: number, variants: readonly ProductVariant[] | undefined) {
  const prices = (variants ?? []).filter((variant) => variant.available).map((variant) => variant.priceCents);
  return prices.length ? Math.min(...prices) : listingPriceCents;
}

/**
 * A chosen variant as a cart/order option: the listing price plus a delta
 * gives the variant price, so cart keys, labels and totals work unchanged.
 */
export function variantAsSelectedOption(variant: ProductVariant, listingPriceCents: number, groupLabel: string): SelectedOption {
  return {
    groupId: VARIANT_GROUP_ID,
    groupLabel,
    choiceId: variant.id,
    choiceLabel: variant.label,
    priceDeltaCents: variant.priceCents - listingPriceCents,
  };
}

// ── Packaged food (LMIV) ───────────────────────────────────────────────

export interface NutritionPer100 {
  energyKj: number;
  energyKcal: number;
  fat: number;
  saturates: number;
  carbohydrates: number;
  sugars: number;
  protein: number;
  salt: number;
}

export const NUTRITION_KEYS: readonly (keyof NutritionPer100)[] = ['energyKj', 'energyKcal', 'fat', 'saturates', 'carbohydrates', 'sugars', 'protein', 'salt'];

export const NUTRITION_LABELS: Record<keyof NutritionPer100, Localized> = {
  energyKj: { en: 'Energy (kJ)', fr: 'Énergie (kJ)', de: 'Brennwert (kJ)' },
  energyKcal: { en: 'Energy (kcal)', fr: 'Énergie (kcal)', de: 'Brennwert (kcal)' },
  fat: { en: 'Fat (g)', fr: 'Matières grasses (g)', de: 'Fett (g)' },
  saturates: { en: 'of which saturates (g)', fr: 'dont acides gras saturés (g)', de: 'davon gesättigte Fettsäuren (g)' },
  carbohydrates: { en: 'Carbohydrate (g)', fr: 'Glucides (g)', de: 'Kohlenhydrate (g)' },
  sugars: { en: 'of which sugars (g)', fr: 'dont sucres (g)', de: 'davon Zucker (g)' },
  protein: { en: 'Protein (g)', fr: 'Protéines (g)', de: 'Eiweiß (g)' },
  salt: { en: 'Salt (g)', fr: 'Sel (g)', de: 'Salz (g)' },
};

export interface PackagedFoodInfo {
  /** Legal name (Bezeichnung), if the title is a brand or trade name. */
  legalName?: string;
  /** ISO country code of origin. */
  countryOfOrigin?: string;
  /** Name and EU address of the producer or importer (Art. 8). */
  responsibleOperator: string;
  /** Per 100 g / 100 ml; 'exempt' for Annex V products (spices, single-ingredient…). */
  nutrition?: NutritionPer100 | 'exempt';
  preparationInstructions?: string;
  /** % vol, required above 1.2 %. */
  alcoholPercent?: number;
  /** The product carries a German label (or sticker). */
  germanLabel: boolean;
}

// ── Cosmetics (Reg. 1223/2009) ─────────────────────────────────────────

export interface CosmeticInfo {
  /** Ingredients in INCI names, as on the pack. */
  inci: string;
  /** EU responsible person: name and address (manufacturer or importer). */
  responsiblePerson: string;
  /** Notified on the EU CPNP portal before sale. */
  cpnpNotified: boolean;
  /** Period after opening, in months (the open-jar symbol). */
  periodAfterOpeningMonths?: number;
  precautions?: string;
}

/**
 * Substances banned in EU cosmetics (Annex II) that turn up in imported
 * skin-lightening products. Matched on the INCI list, case-insensitive.
 */
export const BANNED_COSMETIC_SUBSTANCES: readonly { name: string; pattern: RegExp }[] = [
  { name: 'Hydroquinone', pattern: /hydroquinone/i },
  { name: 'Mercury', pattern: /mercur|hydrargyr|calomel/i },
  { name: 'Clobetasol propionate', pattern: /clobetasol/i },
  { name: 'Betamethasone', pattern: /betamethasone/i },
  { name: 'Dexamethasone', pattern: /dexamethasone/i },
  { name: 'Hydrocortisone', pattern: /hydrocortisone/i },
  { name: 'Fluocinolone', pattern: /fluocino/i },
  { name: 'Tretinoin', pattern: /tretinoin|retinoic acid/i },
  { name: 'Lead acetate', pattern: /lead acetate/i },
];

export function findBannedSubstances(inci: string): string[] {
  return BANNED_COSMETIC_SUBSTANCES.filter((substance) => substance.pattern.test(inci)).map((substance) => substance.name);
}

// ── Textiles (Reg. 1007/2011) ──────────────────────────────────────────

export type Fibre = 'cotton' | 'polyester' | 'viscose' | 'silk' | 'wool' | 'linen' | 'polyamide' | 'elastane' | 'acrylic' | 'other';

export const FIBRES: readonly Fibre[] = ['cotton', 'polyester', 'viscose', 'silk', 'wool', 'linen', 'polyamide', 'elastane', 'acrylic', 'other'];

export const FIBRE_LABELS: Record<Fibre, Localized> = {
  cotton: { en: 'Cotton', fr: 'Coton', de: 'Baumwolle' },
  polyester: { en: 'Polyester', fr: 'Polyester', de: 'Polyester' },
  viscose: { en: 'Viscose', fr: 'Viscose', de: 'Viskose' },
  silk: { en: 'Silk', fr: 'Soie', de: 'Seide' },
  wool: { en: 'Wool', fr: 'Laine', de: 'Wolle' },
  linen: { en: 'Linen', fr: 'Lin', de: 'Leinen' },
  polyamide: { en: 'Polyamide', fr: 'Polyamide', de: 'Polyamid' },
  elastane: { en: 'Elastane', fr: 'Élasthanne', de: 'Elasthan' },
  acrylic: { en: 'Acrylic', fr: 'Acrylique', de: 'Polyacryl' },
  other: { en: 'Other fibres', fr: 'Autres fibres', de: 'Sonstige Fasern' },
};

export interface FibreShare {
  fibre: Fibre;
  percent: number;
}

export interface TextileInfo {
  fibres: FibreShare[];
  /** Length in metres (a 6-yard wax pagne is about 5.5 m). */
  lengthM?: number;
  widthCm?: number;
  care?: string;
}

export function textileComposition(fibres: readonly FibreShare[], locale: ProductLocale) {
  return [...fibres]
    .sort((a, b) => b.percent - a.percent)
    .map((share) => `${share.percent} % ${FIBRE_LABELS[share.fibre][locale]}`)
    .join(', ');
}

// ── Household ──────────────────────────────────────────────────────────

export interface HouseholdInfo {
  material?: string;
  /** Suitable for contact with food (the glass-and-fork symbol). */
  foodContactSafe?: boolean;
}

// ── The product block ──────────────────────────────────────────────────

export type MinimumAge = 16 | 18;

export interface ProductDetails {
  kind: ProductKind;
  brand?: string;
  /** Recipe ingredients this product supplies (palm oil, gari…), for "buy the ingredients of a dish". */
  ingredientKeys?: IngredientKey[];
  /** Net quantity of the product, when it has no variants. */
  netQuantity?: NetQuantity;
  /** Name of the variant choice shown to buyers ("Weight", "Size"…). */
  variantLabel?: string;
  variants: ProductVariant[];
  packagedFood?: PackagedFoodInfo;
  cosmetic?: CosmeticInfo;
  textile?: TextileInfo;
  household?: HouseholdInfo;
  minimumAge?: MinimumAge;
  /** Food that spoils quickly (fresh fish, meat, vegetables…): no right of withdrawal (§ 312g (2) no. 2 BGB). */
  perishable?: boolean;
}

export function emptyProductDetails(kind: ProductKind, overrides: Partial<ProductDetails> = {}): ProductDetails {
  return {
    kind,
    variants: [],
    ...(kind === 'food' ? { packagedFood: { responsibleOperator: '', germanLabel: false } } : {}),
    ...(kind === 'cosmetic' ? { cosmetic: { inci: '', responsiblePerson: '', cpnpNotified: false } } : {}),
    ...(kind === 'textile' ? { textile: { fibres: [] } } : {}),
    ...(kind === 'household' ? { household: {} } : {}),
    ...overrides,
  };
}

export type ProductIssue =
  | 'netQuantityMissing'
  | 'responsibleOperatorMissing'
  | 'nutritionMissing'
  | 'germanLabelMissing'
  | 'ageRequired'
  | 'ageRestrictedUnavailable'
  | 'inciMissing'
  | 'responsiblePersonMissing'
  | 'cpnpMissing'
  | 'bannedSubstance'
  | 'compositionInvalid'
  | `variant.${VariantIssue}`;

/** What still blocks publishing; drafts may be incomplete. */
export function validateProductDetails(details: ProductDetails): ProductIssue[] {
  const issues: ProductIssue[] = validateVariants(details.variants).map((issue) => `variant.${issue}` as const);
  const hasAmount = (quantity?: NetQuantity) => Boolean(quantity && quantity.amount > 0);
  const hasQuantity = details.variants.length ? details.variants.every((variant) => hasAmount(variant.netQuantity)) : hasAmount(details.netQuantity);

  if (details.kind === 'food') {
    const food = details.packagedFood;
    if (!hasQuantity) issues.push('netQuantityMissing');
    if (!food?.responsibleOperator.trim()) issues.push('responsibleOperatorMissing');
    if (!food?.nutrition) issues.push('nutritionMissing');
    if (!food?.germanLabel) issues.push('germanLabelMissing');
    if ((food?.alcoholPercent ?? 0) > 1.2 && !details.minimumAge) issues.push('ageRequired');
  }
  // Selling alcohol or other age-restricted goods by delivery needs an age
  // check at handover (JuSchG § 9, distance selling). AoSell has none yet, so
  // these products cannot be published.
  if (details.minimumAge || (details.packagedFood?.alcoholPercent ?? 0) > 1.2) issues.push('ageRestrictedUnavailable');
  if (details.kind === 'cosmetic') {
    const cosmetic = details.cosmetic;
    if (!hasQuantity) issues.push('netQuantityMissing');
    if (!cosmetic?.inci.trim()) issues.push('inciMissing');
    else if (findBannedSubstances(cosmetic.inci).length) issues.push('bannedSubstance');
    if (!cosmetic?.responsiblePerson.trim()) issues.push('responsiblePersonMissing');
    if (!cosmetic?.cpnpNotified) issues.push('cpnpMissing');
  }
  if (details.kind === 'textile') {
    const fibres = details.textile?.fibres ?? [];
    const total = fibres.reduce((sum, share) => sum + share.percent, 0);
    if (!fibres.length || total !== 100 || fibres.some((share) => !(share.percent > 0))) issues.push('compositionInvalid');
  }
  return issues;
}

export function canPublishProduct(details: ProductDetails | undefined) {
  return Boolean(details) && validateProductDetails(details!).length === 0;
}

const FACT_LABELS = {
  brand: { en: 'Brand', fr: 'Marque', de: 'Marke' },
  legalName: { en: 'Product name', fr: 'Dénomination', de: 'Bezeichnung' },
  netQuantity: { en: 'Net quantity', fr: 'Quantité nette', de: 'Nettofüllmenge' },
  origin: { en: 'Origin', fr: 'Origine', de: 'Herkunft' },
  operator: { en: 'Producer / importer', fr: 'Producteur / importateur', de: 'Hersteller / Importeur' },
  alcohol: { en: 'Alcohol', fr: 'Alcool', de: 'Alkoholgehalt' },
  preparation: { en: 'Preparation', fr: 'Préparation', de: 'Zubereitung' },
  nutritionExempt: {
    en: 'Nutrition declaration not required (Annex V LMIV).',
    fr: 'Déclaration nutritionnelle non obligatoire (annexe V INCO).',
    de: 'Nährwertdeklaration nicht erforderlich (Anhang V LMIV).',
  },
  inci: { en: 'Ingredients (INCI)', fr: 'Ingrédients (INCI)', de: 'Inhaltsstoffe (INCI)' },
  responsiblePerson: { en: 'Responsible person (EU)', fr: 'Personne responsable (UE)', de: 'Verantwortliche Person (EU)' },
  pao: { en: 'Use within {months} months of opening', fr: 'À utiliser dans les {months} mois après ouverture', de: 'Nach dem Öffnen {months} Monate haltbar' },
  precautions: { en: 'Precautions', fr: 'Précautions', de: 'Warnhinweise' },
  composition: { en: 'Composition', fr: 'Composition', de: 'Materialzusammensetzung' },
  size: { en: 'Size', fr: 'Dimensions', de: 'Maße' },
  care: { en: 'Care', fr: 'Entretien', de: 'Pflege' },
  material: { en: 'Material', fr: 'Matière', de: 'Material' },
  foodContact: { en: 'Safe for food contact', fr: 'Convient au contact alimentaire', de: 'Lebensmittelecht' },
  age: { en: 'Sold to buyers aged {age}+ only', fr: 'Vente réservée aux {age} ans et plus', de: 'Abgabe nur ab {age} Jahren' },
} satisfies Record<string, Localized>;

/** Product facts as display lines, in the buyer's language (ingredients and allergens come from `food`). */
export function productFactLines(
  details: ProductDetails,
  locale: ProductLocale,
  countryName: (code: string) => string = (code) => code
): { label?: string; value: string }[] {
  const lines: { label?: string; value: string }[] = [];
  const add = (label: keyof typeof FACT_LABELS | undefined, value: string | undefined) => {
    if (value && value.trim()) lines.push({ label: label ? FACT_LABELS[label][locale] : undefined, value });
  };
  add('brand', details.brand);
  if (details.kind === 'food' && details.packagedFood) {
    const food = details.packagedFood;
    add('legalName', food.legalName);
    if (details.netQuantity?.amount) add('netQuantity', formatNetQuantity(details.netQuantity, locale));
    if (food.countryOfOrigin) add('origin', countryName(food.countryOfOrigin));
    add('operator', food.responsibleOperator);
    if (food.alcoholPercent) add('alcohol', `${food.alcoholPercent} % vol`);
    add('preparation', food.preparationInstructions);
    if (food.nutrition === 'exempt') add(undefined, FACT_LABELS.nutritionExempt[locale]);
  }
  if (details.kind === 'cosmetic' && details.cosmetic) {
    const cosmetic = details.cosmetic;
    if (details.netQuantity?.amount) add('netQuantity', formatNetQuantity(details.netQuantity, locale));
    add('inci', cosmetic.inci);
    add('responsiblePerson', cosmetic.responsiblePerson);
    if (cosmetic.periodAfterOpeningMonths) add(undefined, FACT_LABELS.pao[locale].replace('{months}', String(cosmetic.periodAfterOpeningMonths)));
    add('precautions', cosmetic.precautions);
  }
  if (details.kind === 'textile' && details.textile) {
    const textile = details.textile;
    add('composition', textileComposition(textile.fibres, locale));
    const size = [textile.lengthM ? `${textile.lengthM} m` : '', textile.widthCm ? `${textile.widthCm} cm` : ''].filter(Boolean).join(' × ');
    add('size', size);
    add('care', textile.care);
  }
  if (details.kind === 'household' && details.household) {
    add('material', details.household.material);
    if (details.household.foodContactSafe) add(undefined, FACT_LABELS.foodContact[locale]);
  }
  if (details.minimumAge) add(undefined, FACT_LABELS.age[locale].replace('{age}', String(details.minimumAge)));
  return lines;
}

// ── Countries of origin ────────────────────────────────────────────────

/** Countries African shops in Germany import from most, plus a few neighbours. */
export const ORIGIN_COUNTRIES: Record<string, Localized> = {
  SN: { en: 'Senegal', fr: 'Sénégal', de: 'Senegal' },
  CI: { en: 'Côte d’Ivoire', fr: 'Côte d’Ivoire', de: 'Elfenbeinküste' },
  ML: { en: 'Mali', fr: 'Mali', de: 'Mali' },
  GN: { en: 'Guinea', fr: 'Guinée', de: 'Guinea' },
  BF: { en: 'Burkina Faso', fr: 'Burkina Faso', de: 'Burkina Faso' },
  GH: { en: 'Ghana', fr: 'Ghana', de: 'Ghana' },
  TG: { en: 'Togo', fr: 'Togo', de: 'Togo' },
  BJ: { en: 'Benin', fr: 'Bénin', de: 'Benin' },
  NG: { en: 'Nigeria', fr: 'Nigeria', de: 'Nigeria' },
  CM: { en: 'Cameroon', fr: 'Cameroun', de: 'Kamerun' },
  CD: { en: 'DR Congo', fr: 'RD Congo', de: 'DR Kongo' },
  CG: { en: 'Congo', fr: 'Congo', de: 'Kongo' },
  GA: { en: 'Gabon', fr: 'Gabon', de: 'Gabun' },
  ET: { en: 'Ethiopia', fr: 'Éthiopie', de: 'Äthiopien' },
  ER: { en: 'Eritrea', fr: 'Érythrée', de: 'Eritrea' },
  KE: { en: 'Kenya', fr: 'Kenya', de: 'Kenia' },
  TZ: { en: 'Tanzania', fr: 'Tanzanie', de: 'Tansania' },
  UG: { en: 'Uganda', fr: 'Ouganda', de: 'Uganda' },
  MA: { en: 'Morocco', fr: 'Maroc', de: 'Marokko' },
  TN: { en: 'Tunisia', fr: 'Tunisie', de: 'Tunesien' },
  EG: { en: 'Egypt', fr: 'Égypte', de: 'Ägypten' },
  MG: { en: 'Madagascar', fr: 'Madagascar', de: 'Madagaskar' },
  ZA: { en: 'South Africa', fr: 'Afrique du Sud', de: 'Südafrika' },
  DE: { en: 'Germany', fr: 'Allemagne', de: 'Deutschland' },
  NL: { en: 'Netherlands', fr: 'Pays-Bas', de: 'Niederlande' },
  FR: { en: 'France', fr: 'France', de: 'Frankreich' },
};

export function originCountryName(code: string, locale: ProductLocale) {
  return ORIGIN_COUNTRIES[code.toUpperCase()]?.[locale] ?? code.toUpperCase();
}
