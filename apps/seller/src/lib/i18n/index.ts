import { createI18n } from '@aosell/core';

import { translations } from './translations';

export const { LocaleProvider, useLocale } = createI18n(translations, 'aosell-seller.locale');
export type { Locale } from '@aosell/core';
