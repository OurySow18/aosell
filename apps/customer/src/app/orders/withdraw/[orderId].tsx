import { orderLineLabel } from '@aosell/core/culinary';
import { orderWithdrawalState, validateWithdrawal, type WithdrawalIssue } from '@aosell/core/legal';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LegalLinks } from '@/components/legal/legal-links';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppScreen } from '@/components/ui/app-screen';
import { SectionTitle } from '@/components/ui/section-title';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';

// Second step of the withdrawal button (§ 356a BGB): the buyer names
// themself, picks the items and confirms. The receipt goes out by e-mail
// (Cloud Function onOrderWithdrawn).
export default function WithdrawScreen() {
  const params = useLocalSearchParams<{ orderId?: string | string[] }>();
  const orderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId ?? '';
  const theme = useAppTheme();
  const { t } = useLocale();
  const { getOrderById, getSellerById, currentUser, userProfile, withdrawFromOrder } = useAosell();
  const order = getOrderById(orderId);
  const state = order ? orderWithdrawalState(order) : undefined;
  const items = state?.kind === 'open' ? state.items : [];

  const [selected, setSelected] = useState<string[]>(() => items.map((item) => item.id));
  const [name, setName] = useState(userProfile?.displayName ?? order?.deliveryAddress.fullName ?? '');
  const [email, setEmail] = useState(currentUser?.email?.endsWith('@anonymous.aosell.app') ? '' : currentUser?.email ?? '');
  const [message, setMessage] = useState('');
  const [issues, setIssues] = useState<WithdrawalIssue[]>([]);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!order || order.buyerUserId !== currentUser?.id || state?.kind !== 'open') {
    return (
      <AppScreen>
        <SectionTitle eyebrow={t('legalUi.withdrawalPolicy')} title={t('legalUi.withdrawTitle')} />
        <Text style={{ color: theme.colors.textMuted }}>{t('orderDetail.notFoundDescription')}</Text>
      </AppScreen>
    );
  }

  const seller = getSellerById(order.sellerId);
  const sellerName = seller?.business?.legalName || seller?.brandName || '';

  function toggle(itemId: string) {
    setSelected((current) => (current.includes(itemId) ? current.filter((id) => id !== itemId) : [...current, itemId]));
  }

  async function handleConfirm() {
    const nextIssues = validateWithdrawal({ name, email, itemIds: selected });
    setIssues(nextIssues);
    setSubmitError('');
    if (nextIssues.length || !order) return;
    setIsSubmitting(true);
    try {
      await withdrawFromOrder(order.id, { itemIds: selected, name, email, message });
      router.replace(`/orders/${order.id}`);
    } catch {
      setSubmitError(t('legalUi.withdrawSubmitError'));
    } finally {
      setIsSubmitting(false);
    }
  }

  const issueText = (issue: WithdrawalIssue) => (issues.includes(issue) ? t(`legalUi.withdrawIssue.${issue}`) : undefined);

  return (
    <AppScreen>
      <SectionTitle
        eyebrow={t('legalUi.withdrawalPolicy')}
        title={t('legalUi.withdrawTitle')}
        description={t('legalUi.withdrawDescription', { orderId: order.id, seller: sellerName })}
      />

      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
        <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('legalUi.withdrawItems')}</Text>
        {items.map((item) => {
          const on = selected.includes(item.id);
          return (
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} key={item.id} onPress={() => toggle(item.id)} style={styles.itemRow}>
              <View style={[styles.box, { borderColor: theme.colors.text, backgroundColor: on ? theme.colors.text : 'transparent', borderRadius: theme.radii.sm }]} />
              <Text style={[styles.itemText, { color: theme.colors.text }]}>{orderLineLabel(item)}</Text>
            </Pressable>
          );
        })}
        {issueText('noItems') ? <Text style={[styles.error, { color: theme.colors.error }]}>{issueText('noItems')}</Text> : null}
        {state.deadline ? <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('legalUi.withdrawDeadline', { date: new Date(state.deadline).toLocaleDateString() })}</Text> : null}
      </View>

      <AppInput label={t('legalUi.withdrawName')} value={name} onChangeText={setName} error={issueText('nameMissing')} autoCapitalize="words" textContentType="name" />
      <AppInput
        label={t('legalUi.withdrawEmail')}
        value={email}
        onChangeText={setEmail}
        error={issueText('emailInvalid')}
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <AppInput label={t('legalUi.withdrawMessage')} value={message} onChangeText={setMessage} multiline />

      {submitError ? (
        <View style={[styles.errorBox, { backgroundColor: theme.colors.errorTint, borderRadius: theme.radii.md }]}>
          <Text style={[styles.error, { color: theme.colors.error }]}>{submitError}</Text>
        </View>
      ) : null}

      <AppButton fullWidth label={t('legalUi.withdrawConfirm')} loading={isSubmitting} onPress={() => void handleConfirm()} />
      <LegalLinks only={['/withdrawal-policy']} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 14, lineHeight: 20 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  box: { width: 20, height: 20, borderWidth: 1.5 },
  itemText: { fontSize: 14, lineHeight: 20, flex: 1 },
  hint: { fontSize: 12, lineHeight: 17 },
  error: { fontSize: 13, lineHeight: 18 },
  errorBox: { padding: 12 },
});
