import { getI18nLocale } from '@/lib/i18n';
import { sellerCategoryLabel } from '@aosell/core/seller-types';

// The seller-type rules live in @aosell/core so every app shares them; this
// file only adds the customer app's locale to the label helper.
export * from '@aosell/core/seller-types';

export function getCategoryLabel(category: string) {
  return sellerCategoryLabel(category, getI18nLocale());
}
