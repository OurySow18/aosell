export type LegalSection = { heading: string; body: string[] };

/** One legal page in one language. */
export type LegalDocument = {
  eyebrow: string;
  title: string;
  updatedLabel: string;
  sections: LegalSection[];
};

export const LEGAL_CONTACT_EMAIL = 'amadourys15@gmail.com';
export const LEGAL_OPERATOR = 'Amadou Oury Sow';
