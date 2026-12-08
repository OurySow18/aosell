// Every culinary reference entry carries its own wording in the three app
// languages, so the customer, admin and courier apps can never drift apart.

export type CulinaryLocale = 'en' | 'fr' | 'de';

export type Localized = Record<CulinaryLocale, string>;

export function localize(label: Localized, locale: CulinaryLocale): string {
  return label[locale] ?? label.en;
}
