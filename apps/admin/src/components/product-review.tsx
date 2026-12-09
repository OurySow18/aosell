import {
  PRODUCT_KIND_LABELS,
  ProductAdminRepository,
  findBannedSubstances,
  productKindForCategory,
  validateProductDetails,
} from '@aosell/core';
import type { AdminProductListing, ProductIssue, SellerProfile } from '@aosell/core';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';

type Reviewed = { listing: AdminProductListing; issues: ProductIssue[] | 'missing'; banned: string[] };

/**
 * Shop products with labelling gaps (LMIV, cosmetics, textiles), banned
 * cosmetic substances first. Published products can be taken offline.
 */
export function ProductReview({ products, sellers, problemsOnly }: { products: AdminProductListing[]; sellers: SellerProfile[]; problemsOnly: boolean }) {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const sellerName = (id: string) => sellers.find((seller) => seller.id === id)?.brandName ?? id;

  const reviewed: Reviewed[] = products
    .filter((listing) => listing.status !== 'archived')
    .map((listing) => ({
      listing,
      issues: listing.product ? validateProductDetails(listing.product) : ('missing' as const),
      banned: listing.product?.cosmetic ? findBannedSubstances(listing.product.cosmetic.inci) : [],
    }))
    .filter((entry) => !problemsOnly || entry.issues === 'missing' || entry.issues.length > 0)
    .sort(
      (a, b) =>
        b.banned.length - a.banned.length ||
        Number(b.listing.status === 'active') - Number(a.listing.status === 'active') ||
        a.listing.title.localeCompare(b.listing.title)
    );

  if (!reviewed.length) {
    return <Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('products.empty')}</Text>;
  }

  return (
    <View style={[styles.table, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
      {reviewed.map(({ listing, issues, banned }, index) => {
        const kind = listing.product?.kind ?? productKindForCategory(listing.categories[0]);
        return (
          <View key={listing.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
            <View style={styles.info}>
              <Text style={[styles.name, { color: theme.colors.text }]}>{listing.title}</Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                {sellerName(listing.sellerId)} · {PRODUCT_KIND_LABELS[kind][locale]} · {t(`products.status.${listing.status}`)}
              </Text>
              {banned.length ? (
                <Text style={[styles.meta, { color: theme.colors.error, fontWeight: '700' }]}>{t('products.banned', { substances: banned.join(', ') })}</Text>
              ) : null}
              {issues === 'missing' ? (
                <Text style={[styles.meta, { color: theme.colors.error }]}>{t('products.noDetails')}</Text>
              ) : (
                issues
                  .filter((issue) => issue !== 'bannedSubstance')
                  .map((issue) => (
                    <Text key={issue} style={[styles.meta, { color: theme.colors.warning }]}>
                      • {t(`products.issue.${issue}`)}
                    </Text>
                  ))
              )}
              {issues !== 'missing' && !issues.length ? <Text style={[styles.meta, { color: theme.colors.success }]}>{t('products.complete')}</Text> : null}
            </View>
            {listing.status === 'active' && (issues === 'missing' || issues.length) ? (
              <Text
                accessibilityRole="button"
                onPress={() => void ProductAdminRepository.hide(listing.id)}
                style={[styles.action, { color: theme.colors.error, borderColor: theme.colors.error, borderRadius: theme.radii.md }]}>
                {t('products.hide')}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, textAlign: 'center' },
  table: { borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 14 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, lineHeight: 17 },
  action: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, fontSize: 13, fontWeight: '700', overflow: 'hidden' },
});
