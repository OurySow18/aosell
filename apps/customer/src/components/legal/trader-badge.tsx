import { StyleSheet, Text, View } from 'react-native';

import { sellerTraderStatus, TRADER_STATUS_HINTS, TRADER_STATUS_LABELS } from '@aosell/core/legal';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import type { SellerProfile } from '@/types/domain';

/** "Business seller" / "Private seller" (§ 312l BGB), with what it means for the buyer. */
export function TraderBadge({ seller, withHint = false }: { seller: SellerProfile; withHint?: boolean }) {
  const theme = useAppTheme();
  const { locale } = useLocale();
  const status = sellerTraderStatus(seller);

  return (
    <View style={styles.wrap}>
      <View style={[styles.pill, { backgroundColor: status === 'trader' ? theme.colors.surfaceMuted : theme.colors.errorTint, borderRadius: theme.radii.pill }]}>
        <Text style={[styles.pillText, { color: status === 'trader' ? theme.colors.text : theme.colors.error, fontFamily: theme.typography.label.fontFamily }]}>
          {TRADER_STATUS_LABELS[status][locale]}
        </Text>
      </View>
      {withHint ? <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{TRADER_STATUS_HINTS[status][locale]}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, alignItems: 'flex-start' },
  pill: { paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 12, lineHeight: 16 },
  hint: { fontSize: 12, lineHeight: 17 },
});
