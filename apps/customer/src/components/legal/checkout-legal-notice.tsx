import { StyleSheet, Text, View } from 'react-native';

import { listingHasWithdrawalRight, sellerTraderStatus, sellerVatNote, VAT_NOTE_LABELS } from '@aosell/core/legal';
import { LegalLinks } from '@/components/legal/legal-links';
import { TraderBadge } from '@/components/legal/trader-badge';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import type { Listing, SellerProfile } from '@/types/domain';

/**
 * What the buyer must see right before the order button (§ 312j BGB, Art. 246a
 * EGBGB): who they buy from and whether that is a business, the price basis,
 * whether a right of withdrawal applies, and the terms they accept.
 */
export function CheckoutLegalNotice({ seller, listings }: { seller: SellerProfile | undefined; listings: (Listing | undefined)[] }) {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  if (!seller) return null;

  const status = sellerTraderStatus(seller);
  const withdrawable = listings.some((listing) => listingHasWithdrawalRight(listing));
  const withdrawalText = status === 'private' ? t('legalUi.withdrawalPrivate') : withdrawable ? t('legalUi.withdrawalSome') : t('legalUi.withdrawalNone');

  return (
    <View style={[styles.box, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}>
      <View style={styles.sellerRow}>
        <Text style={[styles.seller, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={1}>
          {seller.business?.legalName || seller.brandName}
        </Text>
        <TraderBadge seller={seller} />
      </View>
      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{VAT_NOTE_LABELS[sellerVatNote(seller)][locale]}</Text>
      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{withdrawalText}</Text>
      <Text style={[styles.small, { color: theme.colors.text }]}>{t('legalUi.checkoutNotice', { seller: seller.business?.legalName || seller.brandName })}</Text>
      <LegalLinks only={['/terms', '/privacy', '/withdrawal-policy']} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, padding: 12, gap: 6 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  seller: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  small: { fontSize: 12, lineHeight: 17 },
});
