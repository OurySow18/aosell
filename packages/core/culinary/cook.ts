import type { Allergen } from './allergens';
import type { Cuisine } from './cuisines';
import type { DietTag, SpiceLevel } from './diets';
import type { Localized } from './labels';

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
  /** Shown to buyers and couriers once an order is confirmed — never public. */
  pickupInstructions?: string;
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
  | 'organicCertificate';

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
};

export type ComplianceStatus = 'missing' | 'submitted' | 'verified' | 'expired' | 'rejected';

export interface ComplianceDocument {
  type: ComplianceDocumentType;
  status: ComplianceStatus;
  /** ISO date the document was issued (briefing date for § 43 IfSG). */
  issuedAt?: string;
  /** ISO date of the last refresher (§ 43 IfSG). */
  refreshedAt?: string;
  expiresAt?: string;
  /** Storage path of the uploaded scan — admin-only. */
  fileUrl?: string;
  reference?: string;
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
  compliance: ComplianceDocument[];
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
    fulfilment: { pickup: true },
    compliance: [],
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

/** State of each required document for this kitchen, at `now`. */
export function checkCompliance(cook: Pick<CookProfile, 'kitchenType' | 'compliance'>, now: Date = new Date()): ComplianceCheck[] {
  return REQUIRED_COMPLIANCE[cook.kitchenType].map((type) => {
    const document = cook.compliance.find((entry) => entry.type === type);
    if (!document || document.status === 'missing') return { type, state: 'missing' };
    if (document.status === 'rejected') return { type, state: 'rejected' };
    const dueAt = complianceDueDate(document);
    if (document.status === 'expired' || (dueAt && new Date(dueAt).getTime() < now.getTime())) {
      return { type, state: 'expired', dueAt };
    }
    if (document.status === 'submitted') return { type, state: 'pendingReview', dueAt };
    if (dueAt && new Date(dueAt).getTime() - now.getTime() < COMPLIANCE_WARNING_DAYS * DAY_MS) {
      return { type, state: 'expiringSoon', dueAt };
    }
    return { type, state: 'ok', dueAt };
  });
}

export function isCookCompliant(cook: Pick<CookProfile, 'kitchenType' | 'compliance'>, now: Date = new Date()) {
  return checkCompliance(cook, now).every((check) => check.state === 'ok' || check.state === 'expiringSoon');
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
