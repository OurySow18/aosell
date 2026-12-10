import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TraderBadge } from '@/components/legal/trader-badge';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import type { SellerProfile } from '@/types/domain';

/** Under a shop's menu: business or private seller (§ 312l BGB) and "Report" (DSA Art. 16). */
export function SellerLegalFooter({ seller }: { seller: SellerProfile }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  return (
    <View style={styles.wrap}>
      <TraderBadge seller={seller} withHint />
      <Pressable
        accessibilityRole="link"
        hitSlop={6}
        onPress={() => router.push({ pathname: '/report', params: { type: 'seller', id: seller.id, sellerId: seller.id } } as never)}>
        <Text style={[styles.report, { color: theme.colors.textMuted }]}>{t('legalUi.report')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingVertical: 12 },
  report: { fontSize: 13, textDecorationLine: 'underline' },
});
