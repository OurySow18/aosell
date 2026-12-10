import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { orderWithdrawalState } from '@aosell/core/legal';
import { LegalLinks } from '@/components/legal/legal-links';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/utils/format';
import type { Order } from '@/types/domain';

/**
 * The buyer's side of the right of withdrawal on an order: the "Withdraw from
 * contract" button while the right runs (§ 356a BGB), the deadline, or the
 * declared withdrawal. Nothing for orders without the right.
 */
export function OrderWithdrawalCard({ order }: { order: Order }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const state = orderWithdrawalState(order);
  if (state.kind === 'none') return null;

  let text: string;
  if (state.kind === 'declared') text = t('legalUi.withdrawDeclared', { date: formatDate(state.declaredAt), email: order.withdrawal?.email ?? '' });
  else if (state.kind === 'expired') text = t('legalUi.withdrawExpired', { date: formatDate(state.deadline) });
  else text = state.deadline ? t('legalUi.withdrawDeadline', { date: formatDate(state.deadline) }) : t('legalUi.withdrawBeforeDelivery');

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
      <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('legalUi.withdrawalPolicy')}</Text>
      <Text style={[styles.body, { color: theme.colors.textMuted }]}>{text}</Text>
      {state.kind === 'open' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/orders/withdraw/${order.id}` as never)}
          style={[styles.button, { borderColor: theme.colors.text, borderRadius: theme.radii.md }]}>
          <Text style={[styles.buttonText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('legalUi.withdrawButton')}</Text>
        </Pressable>
      ) : null}
      <LegalLinks only={['/withdrawal-policy']} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, gap: 10 },
  title: { fontSize: 16, lineHeight: 22 },
  body: { fontSize: 13, lineHeight: 19 },
  button: { borderWidth: 1.5, paddingVertical: 12, alignItems: 'center' },
  buttonText: { fontSize: 14 },
});
