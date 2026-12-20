import type { Allergen } from './allergens';
import type { Cuisine } from './cuisines';
import type { DietTag, SpiceLevel } from './diets';
import type { Localized } from './labels';
import { registerTypeFor, type LegalForm } from '../business';

// The "cook" side of a seller profile (`SellerProfile.cook`): who cooks,
// what, when, how much, under which rules. Used by home cooks and
// restaurants alike; shops don't carry it.

export type KitchenType = 'home' | 'professional' | 'sharedKitchen' | 'foodTruck' | 'caterer';

export const KITCHEN_TYPE_LABELS: Record<KitchenType, Localized> = {
  home: { en: 'Home kitchen', fr: 'Cuisine à domicile', de: 'Heimküche' },
  professional: { en: 'Professional kitchen', fr: 'Cuisine professionnelle', de: 'Profiküche' },
  sharedKitchen: { en: 'Shared / rented kitchen', fr: 'Cuisine partagée / louée', de: 'Gemietete Gemeinschaftsküche' },
  foodTruck: { en: 'Food truck', fr: 'Food truck', de: 'Foodtruck' },
  caterer: { en: 'Caterer', fr: 'Traiteur', de: 'Caterer' },
};

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface OpeningSlot {
  day: Weekday;
  /** Local time "HH:mm". */
  opensAt: string;
  closesAt: string;
}

export type OrderingMode = 'onDemand' | 'preorder' | 'both';

export interface OrderingRules {
  mode: OrderingMode;
  /** Minimum hours between order and pickup for pre-orders. */
  minLeadTimeHours?: number;
  /** Same-day orders close at this local time ("HH:mm"). */
  dailyCutoff?: string;
  minOrderCents?: number;
}

export interface Capacity {
  maxOrdersPerDay?: number;
  maxPortionsPerDay?: number;
  maxOrdersPerSlot?: number;
}

export interface Fulfilment {
  pickup: boolean;
  deliveryRadiusKm?: number;
}

export interface CateringOffer {
  available: boolean;
  minGuests?: number;
  maxGuests?: number;
  noticeDays?: number;
}

export type PackagingType = 'standard' | 'reusable' | 'compostable' | 'bringYourOwn';

export const PACKAGING_LABELS: Record<PackagingType, Localized> = {
  standard: { en: 'Standard packaging', fr: 'Emballage standard', de: 'Standardverpackung' },
  reusable: { en: 'Reusable containers', fr: 'Contenants réutilisables', de: 'Mehrwegbehälter' },
  compostable: { en: 'Compostable packaging', fr: 'Emballage compostable', de: 'Kompostierbare Verpackung' },
  bringYourOwn: { en: 'Bring your own container', fr: 'Apportez votre contenant', de: 'Eigenen Behälter mitbringen' },
};

/**
 * How the kitchen deals with allergens — what buyers with allergies need
 * beyond the per-dish declaration.
 */
export interface AllergenHandling {
  /** Allergens present in the kitchen at all (cross-contact risk). */
  presentInKitchen: Allergen[];
  /** Allergens the cook can reliably exclude with separate prep on request. */
  canPrepareWithout: Allergen[];
  separateUtensils: boolean;
  /** Free text, shown on the cook's profile. */
  notice?: string;
}

// ── Compliance (Germany) ───────────────────────────────────────────────
// Anyone selling food commercially — home cooks included — must register
// the trade (Gewerbeanmeldung), register as a food business with the local
// food authority (Art. 6 Reg. (EC) 852/2004), hold an infection-protection
// briefing (§ 43 IfSG; not older than 3 months when starting, refreshed
// every 2 years), and run HACCP-based hygiene self-checks. Local offices
// may ask for more; the list is kept open for that.

export type ComplianceDocumentType =
  | 'tradeRegistration'
  | 'foodBusinessRegistration'
  | 'infectionProtectionBriefing'
  | 'hygieneTraining'
  | 'haccpConcept'
  | 'liabilityInsurance'
  | 'halalCertificate'
  | 'organicCertificate'
  | 'commercialRegisterExtract'
  | 'restaurantLicense';

export const COMPLIANCE_DOCUMENT_LABELS: Record<ComplianceDocumentType, Localized> = {
  tradeRegistration: { en: 'Trade registration (Gewerbeanmeldung)', fr: 'Déclaration d’activité (Gewerbeanmeldung)', de: 'Gewerbeanmeldung' },
  foodBusinessRegistration: {
    en: 'Food business registration with the food authority',
    fr: 'Enregistrement auprès du service d’hygiène alimentaire',
    de: 'Registrierung bei der Lebensmittelüberwachung',
  },
  infectionProtectionBriefing: {
    en: 'Infection-protection briefing (§ 43 IfSG)',
    fr: 'Attestation sanitaire (§ 43 IfSG)',
    de: 'Belehrung nach § 43 IfSG',
  },
  hygieneTraining: { en: 'Food hygiene training', fr: 'Formation à l’hygiène alimentaire', de: 'Lebensmittelhygiene-Schulung' },
  haccpConcept: { en: 'HACCP self-check concept', fr: 'Plan d’autocontrôle HACCP', de: 'HACCP-Eigenkontrollkonzept' },
  liabilityInsurance: { en: 'Business liability insurance', fr: 'Assurance responsabilité civile pro', de: 'Betriebshaftpflichtversicherung' },
  halalCertificate: { en: 'Halal certificate', fr: 'Certificat halal', de: 'Halal-Zertifikat' },
  organicCertificate: { en: 'Organic certificate', fr: 'Certificat bio', de: 'Bio-Zertifikat' },
  commercialRegisterExtract: {
    en: 'Commercial register extract (Handelsregisterauszug)',
    fr: 'Extrait du registre du commerce (Handelsregisterauszug)',
    de: 'Handelsregisterauszug',
  },
  restaurantLicense: {
    en: 'Restaurant licence for alcohol (Gaststättenerlaubnis)',
    fr: 'Licence de débit de boissons (Gaststättenerlaubnis)',
    de: 'Gaststättenerlaubnis (Alkoholausschank)',
  },
};

export const COMPLIANCE_DOCUMENT_TYPES: readonly ComplianceDocumentType[] = [
  'tradeRegistration',
  'foodBusinessRegistration',
  'infectionProtectionBriefing',
  'haccpConcept',
  'hygieneTraining',
  'liabilityInsurance',
  'halalCertificate',
  'organicCertificate',
  'commercialRegisterExtract',
  'restaurantLicense',
];

/** Documents whose validity ends on a date the seller must give. */
export const COMPLIANCE_EXPIRING_TYPES: readonly ComplianceDocumentType[] = ['liabilityInsurance', 'halalCertificate', 'organicCertificate'];

export type ComplianceStatus = 'missing' | 'submitted' | 'verified' | 'expired' | 'rejected';

/**
 * One proof document, stored at seller_profiles/{sellerId}/compliance/{type}
 * — readable by the owner and admins only, never on the public seller
 * profile. The owner can only ever write status 'submitted'; verifying and
 * rejecting are admin-only (firestore.rules).
 */
export interface ComplianceDocument {
  type: ComplianceDocumentType;
  sellerId: string;
  status: ComplianceStatus;
  /** ISO date the document was issued (briefing date for § 43 IfSG). */
  issuedAt?: string;
  /** ISO date of the last refresher (§ 43 IfSG). */
  refreshedAt?: string;
  expiresAt?: string;
  /** Storage path of the uploaded scan: compliance/{sellerId}/{type}/… */
  filePath?: string;
  fileName?: string;
  reference?: string;
  submittedAt?: string;
  verifiedAt?: string;
  verifiedByUserId?: string;
  rejectionReason?: string;
}

export interface CookProfile {
  kitchenType: KitchenType;
  cuisines: Cuisine[];
  /** Keys of AFRICAN_DISHES the cook is known for. */
  signatureDishKeys: string[];
  bio?: string;
  yearsOfExperience?: number;
  /** ISO 639-1 codes ("fr", "wo", "en", "de"…). */
  spokenLanguages: string[];
  /** Diets the cook can serve on request. */
  dietsOffered: DietTag[];
  defaultSpiceLevel: SpiceLevel;
  chiliOnSideAvailable: boolean;
  allergenHandling: AllergenHandling;
  ordering: OrderingRules;
  capacity: Capacity;
  schedule: OpeningSlot[];
  /** ISO dates the kitchen is closed (holidays, Ramadan evenings off…). */
  closedDates: string[];
  fulfilment: Fulfilment;
  catering?: CateringOffer;
  packaging?: PackagingType;
}

export function emptyCookProfile(overrides: Partial<CookProfile> = {}): CookProfile {
  return {
    kitchenType: 'home',
    cuisines: [],
    signatureDishKeys: [],
    spokenLanguages: [],
    dietsOffered: [],
    defaultSpiceLevel: 2,
    chiliOnSideAvailable: true,
    allergenHandling: { presentInKitchen: [], canPrepareWithout: [], separateUtensils: false },
    ordering: { mode: 'both', minLeadTimeHours: 2 },
    capacity: {},
    schedule: [],
    closedDates: [],
    // Off until the cook turns it on and gives a pickup address (fulfilment.ts).
    fulfilment: { pickup: false },
    ...overrides,
  };
}

/** Documents required before a cook's listings may go live. */
export const REQUIRED_COMPLIANCE: Record<KitchenType, readonly ComplianceDocumentType[]> = {
  home: ['tradeRegistration', 'foodBusinessRegistration', 'infectionProtectionBriefing'],
  sharedKitchen: ['tradeRegistration', 'foodBusinessRegistration', 'infectionProtectionBriefing'],
  foodTruck: ['tradeRegistration', 'foodBusinessRegistration', 'infectionProtectionBriefing', 'haccpConcept'],
  professional: ['tradeRegistration', 'foodBusinessRegistration', 'infectionProtectionBriefing', 'haccpConcept'],
  caterer: ['tradeRegistration', 'foodBusinessRegistration', 'infectionProtectionBriefing', 'haccpConcept'],
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** § 43 IfSG: the first briefing may not be older than 3 months when starting. */
export const IFSG_BRIEFING_MAX_AGE_DAYS = 90;
/** § 43 (4) IfSG: refresher every 2 years. */
export const IFSG_REFRESHER_INTERVAL_DAYS = 730;
/** Warn this many days before something expires. */
export const COMPLIANCE_WARNING_DAYS = 30;

export type ComplianceCheck = {
  type: ComplianceDocumentType;
  state: 'ok' | 'missing' | 'pendingReview' | 'expired' | 'expiringSoon' | 'rejected';
  /** ISO date it lapses, when known. */
  dueAt?: string;
};

function addDays(iso: string, days: number) {
  return new Date(new Date(iso).getTime() + days * DAY_MS).toISOString();
}

/** When a document stops being valid, if it can lapse. */
export function complianceDueDate(document: ComplianceDocument): string | undefined {
  if (document.type === 'infectionProtectionBriefing') {
    const base = document.refreshedAt ?? document.issuedAt;
    return base ? addDays(base, IFSG_REFRESHER_INTERVAL_DAYS) : undefined;
  }
  return document.expiresAt;
}

export type ComplianceInput = {
  kitchenType: KitchenType;
  documents: readonly ComplianceDocument[];
  /** Business context — adds the register extract and alcohol licence when they apply. */
  sellerType?: 'individual' | 'restaurant' | 'shop';
  /** Legal form needs a commercial register entry (see registerTypeFor in business.ts). */
  isRegistered?: boolean;
  servesAlcohol?: boolean;
};

/** Required documents for a seller in context. Shops sell packaged food: no IfSG/HACCP by default. */
export function requiredComplianceFor(input: Omit<ComplianceInput, 'documents'>): ComplianceDocumentType[] {
  const base: ComplianceDocumentType[] =
    input.sellerType === 'shop' ? ['tradeRegistration', 'foodBusinessRegistration'] : [...REQUIRED_COMPLIANCE[input.kitchenType]];
  if (input.isRegistered && input.sellerType !== 'individual') base.push('commercialRegisterExtract');
  if (input.servesAlcohol && input.sellerType === 'restaurant') base.push('restaurantLicense');
  return base;
}

/** The parts of a seller profile that decide which documents are required. */
export interface ComplianceSellerContext {
  type: 'individual' | 'restaurant' | 'shop';
  cook?: { kitchenType: KitchenType };
  business?: { legalForm: LegalForm };
  restaurant?: { servesAlcohol: boolean };
}

/** Compliance context for a seller profile; restaurants default to a professional kitchen. */
export function complianceContextFor(seller: ComplianceSellerContext): Omit<ComplianceInput, 'documents'> {
  return {
    kitchenType: seller.cook?.kitchenType ?? (seller.type === 'individual' ? 'home' : 'professional'),
    sellerType: seller.type,
    isRegistered: Boolean(seller.business && registerTypeFor(seller.business.legalForm)),
    servesAlcohol: Boolean(seller.restaurant?.servesAlcohol),
  };
}

/** State of one document (required or not), at `now`. */
export function complianceState(document: ComplianceDocument | undefined, now: Date = new Date()): ComplianceCheck['state'] {
  if (!document || document.status === 'missing') return 'missing';
  if (document.status === 'rejected') return 'rejected';
  const dueAt = complianceDueDate(document);
  if (document.status === 'expired' || (dueAt && new Date(dueAt).getTime() < now.getTime())) return 'expired';
  if (document.status === 'submitted') return 'pendingReview';
  if (dueAt && new Date(dueAt).getTime() - now.getTime() < COMPLIANCE_WARNING_DAYS * DAY_MS) return 'expiringSoon';
  return 'ok';
}

/** State of each required document for this kitchen, at `now`. */
export function checkCompliance(input: ComplianceInput, now: Date = new Date()): ComplianceCheck[] {
  const { documents } = input;
  return requiredComplianceFor(input).map((type) => {
    const document = documents.find((entry) => entry.type === type);
    return { type, state: complianceState(document, now), dueAt: document ? complianceDueDate(document) : undefined };
  });
}

export function isCookCompliant(input: ComplianceInput, now: Date = new Date()) {
  return checkCompliance(input, now).every((check) => check.state === 'ok' || check.state === 'expiringSoon');
}

/** § 43 IfSG: is this briefing recent enough to *start* selling on `startDate`? */
export function isBriefingValidForStart(issuedAt: string, startDate: Date = new Date()) {
  const age = startDate.getTime() - new Date(issuedAt).getTime();
  return age >= 0 && age <= IFSG_BRIEFING_MAX_AGE_DAYS * DAY_MS;
}

/** Whether the kitchen takes orders at `date` (local time of the device). */
export function isOpenAt(cook: Pick<CookProfile, 'schedule' | 'closedDates'>, date: Date = new Date()) {
  const isoDay = date.toISOString().slice(0, 10);
  if (cook.closedDates.includes(isoDay)) return false;
  const day = WEEKDAYS[(date.getDay() + 6) % 7];
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return cook.schedule.some((slot) => slot.day === day && slot.opensAt <= time && time < slot.closesAt);
}

export const COMPLIANCE_STATE_LABELS: Record<ComplianceCheck['state'], Localized> = {
  ok: { en: 'Verified', fr: 'Vérifié', de: 'Geprüft' },
  missing: { en: 'Missing', fr: 'Manquant', de: 'Fehlt' },
  pendingReview: { en: 'Under review', fr: 'En vérification', de: 'In Prüfung' },
  expired: { en: 'Expired', fr: 'Expiré', de: 'Abgelaufen' },
  expiringSoon: { en: 'Expires soon', fr: 'Expire bientôt', de: 'Läuft bald ab' },
  rejected: { en: 'Rejected', fr: 'Refusé', de: 'Abgelehnt' },
};

export const WEEKDAY_LABELS: Record<Weekday, Localized> = {
  mon: { en: 'Mon', fr: 'Lun', de: 'Mo' },
  tue: { en: 'Tue', fr: 'Mar', de: 'Di' },
  wed: { en: 'Wed', fr: 'Mer', de: 'Mi' },
  thu: { en: 'Thu', fr: 'Jeu', de: 'Do' },
  fri: { en: 'Fri', fr: 'Ven', de: 'Fr' },
  sat: { en: 'Sat', fr: 'Sam', de: 'Sa' },
  sun: { en: 'Sun', fr: 'Dim', de: 'So' },
};

export const ORDERING_MODE_LABELS: Record<OrderingMode, Localized> = {
  onDemand: { en: 'Order now', fr: 'Commande immédiate', de: 'Sofort bestellen' },
  preorder: { en: 'Pre-order only', fr: 'Sur précommande', de: 'Nur Vorbestellung' },
  both: { en: 'Both', fr: 'Les deux', de: 'Beides' },
};

/** Languages cooks commonly speak, ISO 639-1/-3, with their own names. */
export const COOK_LANGUAGES: readonly { code: string; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'ar', label: 'العربية' },
  { code: 'wo', label: 'Wolof' },
  { code: 'ff', label: 'Pulaar / Fula' },
  { code: 'bm', label: 'Bambara' },
  { code: 'ln', label: 'Lingala' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'ha', label: 'Hausa' },
  { code: 'yo', label: 'Yorùbá' },
  { code: 'ig', label: 'Igbo' },
  { code: 'tw', label: 'Twi' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'so', label: 'Soomaali' },
];

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: string) {
  return TIME_PATTERN.test(value);
}

export type CookProfileIssue = 'invalidSlot' | 'noSchedule' | 'cateringRange';

/** Consistency checks before saving a cook profile. */
/** Opening hours are asked of restaurants only: a home cook ('individual') sells by day. */
export function validateCookProfile(cook: CookProfile, sellerType?: 'shop' | 'restaurant' | 'individual'): CookProfileIssue[] {
  const issues: CookProfileIssue[] = [];
  if (cook.schedule.some((slot) => !isValidTime(slot.opensAt) || !isValidTime(slot.closesAt) || slot.opensAt >= slot.closesAt)) {
    issues.push('invalidSlot');
  }
  if (sellerType !== 'individual' && !cook.schedule.length && cook.ordering.mode !== 'preorder') issues.push('noSchedule');
  const { catering } = cook;
  if (catering?.available && catering.minGuests && catering.maxGuests && catering.minGuests > catering.maxGuests) {
    issues.push('cateringRange');
  }
  return issues;
}
