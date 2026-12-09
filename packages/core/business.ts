// Legal identity of a business seller (`SellerProfile.business`), shared by
// restaurants and shops (required before review) and optional for home
// cooks. In Germany every commercial online seller must publish an
// Impressum (§ 5 DDG, formerly § 5 TMG): name and legal form, a postal
// address (no PO box), who represents the company, a fast way to reach
// them, the commercial register entry and the VAT ID when there is one,
// and the supervisory authority when the activity needs a permit.
//
// Everything stored here is meant to be PUBLIC (it is the Impressum). Tax
// numbers, IDs and scans stay out of it — they go to the private
// compliance documents.

export type BusinessLocale = 'en' | 'fr' | 'de';
type Localized = Record<BusinessLocale, string>;

export type LegalForm = 'soleTrader' | 'eK' | 'gbr' | 'ohg' | 'kg' | 'ug' | 'gmbh' | 'ag' | 'ev' | 'other';

export const LEGAL_FORMS: readonly LegalForm[] = ['soleTrader', 'eK', 'gbr', 'ug', 'gmbh', 'ohg', 'kg', 'ag', 'ev', 'other'];

export const LEGAL_FORM_LABELS: Record<LegalForm, Localized> = {
  soleTrader: { en: 'Sole trader (Einzelunternehmen)', fr: 'Entreprise individuelle (Einzelunternehmen)', de: 'Einzelunternehmen' },
  eK: { en: 'Registered merchant (e.K.)', fr: 'Commerçant inscrit (e.K.)', de: 'Eingetragener Kaufmann (e.K.)' },
  gbr: { en: 'Civil-law partnership (GbR)', fr: 'Société civile (GbR)', de: 'GbR' },
  ohg: { en: 'General partnership (OHG)', fr: 'Société en nom collectif (OHG)', de: 'OHG' },
  kg: { en: 'Limited partnership (KG)', fr: 'Société en commandite (KG)', de: 'KG' },
  ug: { en: 'UG (haftungsbeschränkt)', fr: 'UG (haftungsbeschränkt)', de: 'UG (haftungsbeschränkt)' },
  gmbh: { en: 'GmbH', fr: 'GmbH (SARL)', de: 'GmbH' },
  ag: { en: 'AG', fr: 'AG (SA)', de: 'AG' },
  ev: { en: 'Registered association (e.V.)', fr: 'Association (e.V.)', de: 'Eingetragener Verein (e.V.)' },
  other: { en: 'Other', fr: 'Autre', de: 'Sonstige' },
};

export type RegisterType = 'HRA' | 'HRB' | 'VR' | 'GnR' | 'PR';

/** Register a legal form must be entered in, if any. */
export function registerTypeFor(form: LegalForm): RegisterType | undefined {
  switch (form) {
    case 'eK':
    case 'ohg':
    case 'kg':
      return 'HRA';
    case 'ug':
    case 'gmbh':
    case 'ag':
      return 'HRB';
    case 'ev':
      return 'VR';
    default:
      return undefined;
  }
}

/** Legal entities must name who represents them (Geschäftsführer, Vorstand…). */
export function needsRepresentative(form: LegalForm) {
  return form !== 'soleTrader' && form !== 'eK';
}

export interface BusinessAddress {
  street: string;
  postalCode: string;
  city: string;
  countryCode: string;
}

export interface BusinessInfo {
  legalForm: LegalForm;
  /** Full legal name including the form, e.g. "Teranga Küche UG (haftungsbeschränkt)". */
  legalName: string;
  /** Owner (sole trader) or representatives (managing directors…). */
  representatives: string[];
  address: BusinessAddress;
  email: string;
  phone?: string;
  registerType?: RegisterType;
  /** Registry court, e.g. "Amtsgericht Bremen". */
  registerCourt?: string;
  registerNumber?: string;
  /** USt-IdNr. (VAT ID), e.g. DE123456789. */
  vatId?: string;
  /** Kleinunternehmer under § 19 UStG — no VAT charged. */
  smallBusiness: boolean;
  /** Authority that issued a required permit (e.g. Gaststättenerlaubnis). */
  supervisoryAuthority?: string;
}

export function emptyBusinessInfo(overrides: Partial<BusinessInfo> = {}): BusinessInfo {
  return {
    legalForm: 'soleTrader',
    legalName: '',
    representatives: [],
    address: { street: '', postalCode: '', city: '', countryCode: 'DE' },
    email: '',
    smallBusiness: false,
    ...overrides,
  };
}

const VAT_PATTERNS: Record<string, RegExp> = {
  DE: /^DE\d{9}$/,
  AT: /^ATU\d{8}$/,
  FR: /^FR[0-9A-HJ-NP-Z]{2}\d{9}$/,
  BE: /^BE[01]\d{9}$/,
  NL: /^NL\d{9}B\d{2}$/,
};

/** Normalises and checks the shape of an EU VAT ID (no online VIES lookup). */
export function normalizeVatId(value: string) {
  return value.replace(/[\s.-]/g, '').toUpperCase();
}

export function isValidVatId(value: string) {
  const vat = normalizeVatId(value);
  const pattern = VAT_PATTERNS[vat.slice(0, 2)];
  return pattern ? pattern.test(vat) : /^[A-Z]{2}[0-9A-Z]{8,12}$/.test(vat);
}

const POSTAL_PATTERNS: Record<string, RegExp> = { DE: /^\d{5}$/, AT: /^\d{4}$/, FR: /^\d{5}$/, BE: /^\d{4}$/, NL: /^\d{4}\s?[A-Z]{2}$/i };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PO_BOX_PATTERN = /\b(postfach|po box|p\.o\. box|boîte postale|bp\s?\d)/i;

export type BusinessIssue =
  | 'legalNameMissing'
  | 'representativeMissing'
  | 'streetMissing'
  | 'poBoxNotAllowed'
  | 'postalCodeInvalid'
  | 'cityMissing'
  | 'emailInvalid'
  | 'registerMissing'
  | 'vatIdInvalid'
  | 'vatOrSmallBusiness';

/** What is missing for a valid Impressum. */
export function validateBusinessInfo(info: BusinessInfo): BusinessIssue[] {
  const issues: BusinessIssue[] = [];
  if (!info.legalName.trim()) issues.push('legalNameMissing');
  if (!info.representatives.some((name) => name.trim())) issues.push('representativeMissing');
  if (!info.address.street.trim()) issues.push('streetMissing');
  else if (PO_BOX_PATTERN.test(info.address.street)) issues.push('poBoxNotAllowed');
  const postal = POSTAL_PATTERNS[info.address.countryCode.toUpperCase()];
  if (!info.address.postalCode.trim() || (postal && !postal.test(info.address.postalCode.trim()))) issues.push('postalCodeInvalid');
  if (!info.address.city.trim()) issues.push('cityMissing');
  if (!EMAIL_PATTERN.test(info.email.trim())) issues.push('emailInvalid');
  if (registerTypeFor(info.legalForm) && (!info.registerCourt?.trim() || !info.registerNumber?.trim())) issues.push('registerMissing');
  if (info.vatId && !isValidVatId(info.vatId)) issues.push('vatIdInvalid');
  // Companies (UG, GmbH, AG…) are never Kleinunternehmer in practice; for
  // everyone else, either a VAT ID or the § 19 UStG statement.
  if (!info.vatId && !info.smallBusiness) issues.push('vatOrSmallBusiness');
  return issues;
}

export function isBusinessInfoComplete(info: BusinessInfo | undefined) {
  return Boolean(info) && validateBusinessInfo(info!).length === 0;
}

const IMPRESSUM_LABELS = {
  representedBy: { en: 'Represented by', fr: 'Représenté par', de: 'Vertreten durch' },
  owner: { en: 'Owner', fr: 'Exploitant', de: 'Inhaber' },
  contact: { en: 'Contact', fr: 'Contact', de: 'Kontakt' },
  register: { en: 'Register entry', fr: 'Registre', de: 'Registereintrag' },
  vat: { en: 'VAT ID (§ 27a UStG)', fr: 'N° de TVA (§ 27a UStG)', de: 'USt-IdNr. gem. § 27a UStG' },
  smallBusiness: {
    en: 'Small business under § 19 UStG — no VAT shown.',
    fr: 'Petite entreprise au sens du § 19 UStG — TVA non applicable.',
    de: 'Kleinunternehmer gem. § 19 UStG — keine Umsatzsteuer ausgewiesen.',
  },
  authority: { en: 'Supervisory authority', fr: 'Autorité de contrôle', de: 'Aufsichtsbehörde' },
} satisfies Record<string, Localized>;

/** Impressum as display lines, in the buyer's language. */
export function impressumLines(info: BusinessInfo, locale: BusinessLocale): { label?: string; value: string }[] {
  const people = info.representatives.filter((name) => name.trim()).join(', ');
  const lines: { label?: string; value: string }[] = [
    { value: info.legalName },
    { value: `${info.address.street}, ${info.address.postalCode} ${info.address.city}, ${info.address.countryCode}` },
  ];
  if (people) lines.push({ label: needsRepresentative(info.legalForm) ? IMPRESSUM_LABELS.representedBy[locale] : IMPRESSUM_LABELS.owner[locale], value: people });
  lines.push({ label: IMPRESSUM_LABELS.contact[locale], value: [info.email, info.phone].filter(Boolean).join(' · ') });
  if (info.registerType && info.registerNumber) {
    lines.push({ label: IMPRESSUM_LABELS.register[locale], value: `${info.registerCourt ?? ''}, ${info.registerType} ${info.registerNumber}`.replace(/^, /, '') });
  }
  if (info.vatId) lines.push({ label: IMPRESSUM_LABELS.vat[locale], value: normalizeVatId(info.vatId) });
  else if (info.smallBusiness) lines.push({ value: IMPRESSUM_LABELS.smallBusiness[locale] });
  if (info.supervisoryAuthority) lines.push({ label: IMPRESSUM_LABELS.authority[locale], value: info.supervisoryAuthority });
  return lines;
}
