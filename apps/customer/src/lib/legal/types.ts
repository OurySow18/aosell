export type LegalSection = { heading: string; body: string[] };

/** One legal page in one language. */
export type LegalDocument = {
  eyebrow: string;
  title: string;
  updatedLabel: string;
  sections: LegalSection[];
};

// Operator of the platform, used in the Impressum, privacy policy and terms.
// Mirrors PLATFORM_* in functions/src/mail.ts (e-mails): change both together.
export const LEGAL_CONTACT_EMAIL = 'amadourys15@gmail.com';
export const LEGAL_OPERATOR = 'Amadou Oury Sow';

// TODO(operator): postal address required by § 5 DDG (Impressum) and Art. 13
// GDPR (privacy policy): street and number, postal code, city. No PO box.
// Fill these before publishing the site or the apps.
export const LEGAL_STREET = '';
export const LEGAL_POSTAL_CODE_CITY = '';
// Second fast contact channel besides e-mail (§ 5 (1) no. 2 DDG), usually a
// phone number. Leave empty only if a contact form answers within 60 minutes.
export const LEGAL_PHONE = '';
// USt-IdNr. once the operator has one (§ 5 (1) no. 6 DDG). Empty: not shown.
export const LEGAL_VAT_ID = '';

export const LEGAL_COUNTRY: Record<'en' | 'fr' | 'de', string> = { en: 'Germany', fr: 'Allemagne', de: 'Deutschland' };

/** Address lines, empty until the operator fills them in. */
export function legalAddressLines(locale: 'en' | 'fr' | 'de'): string[] {
  return [LEGAL_STREET, LEGAL_POSTAL_CODE_CITY, LEGAL_STREET || LEGAL_POSTAL_CODE_CITY ? LEGAL_COUNTRY[locale] : ''].filter(Boolean);
}

export function isLegalAddressComplete() {
  return Boolean(LEGAL_STREET.trim() && LEGAL_POSTAL_CODE_CITY.trim());
}

/** Supervisory authority for data protection in Bremen (Art. 77 GDPR). */
export const DATA_PROTECTION_AUTHORITY =
  'Die Landesbeauftragte für Datenschutz und Informationsfreiheit der Freien Hansestadt Bremen, Arndtstraße 1, 27570 Bremerhaven';
