import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ALLERGEN_INFO, localize } from '@aosell/core/culinary';
import { isPickupOrder } from '@aosell/core/fulfilment';
import { formatSlot } from '@aosell/core/preorder';
import {
  DEFAULT_PREP_MINUTES,
  PREP_TIME_CHOICES,
  orderAllergens,
  orderReference,
  sellerOrderActions,
  sellerOrderStage,
  sellerPayout,
  type SellerOrderAction,
} from '@aosell/core/seller-orders';

import { useNow, useSellerWorkspace } from '../context';
import { Badge, Button, Card, Icon, Muted, ScreenMessage, SectionTitle, Title, fonts, useIsWide } from '../ui';
import { fulfilmentLabel, useOrderTiming } from './live-orders';
import { KeyboardAvoider, keyboardScrollProps } from '@aosell/core/keyboard';

export function OrderDetailScreen({ orderId, onBack }: { orderId: string; onBack: () => void }) {
  const { orders, ordersLoaded, t, theme, money, time, locale, act } = useSellerWorkspace();
  const wide = useIsWide();
  const now = useNow();
  const [prepMinutes, setPrepMinutes] = useState<number>(DEFAULT_PREP_MINUTES);
  const [confirming, setConfirming] = useState<'refuse' | 'cancel' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<SellerOrderAction | null>(null);
  const [failed, setFailed] = useState(false);

  const order = orders.find((entry) => entry.id === orderId);
  const timing = useOrderTimingSafe(order, now);

  if (!order) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
        <BackBar onBack={onBack} />
        {ordersLoaded ? <ScreenMessage title={t('detail.notFound')} /> : null}
      </View>
    );
  }

  const stage = sellerOrderStage(order);
  const actions = sellerOrderActions(order);
  const allergens = orderAllergens(order);
  const payout = sellerPayout(order);
  const refusal = [...order.timeline].reverse().find((entry) => entry.status === 'canceled')?.note;

  async function run(action: SellerOrderAction) {
    if (!order) return;
    setBusy(action);
    setFailed(false);
    try {
      await act(order, action, { prepMinutes, reason });
      setConfirming(null);
      setReason('');
    } catch (error) {
      console.warn('[seller] order action failed', error);
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  const stopAction = actions.find((action) => action === 'refuse' || action === 'cancel');
  const forward = actions.filter((action) => action !== 'refuse' && action !== 'cancel').pop();

  const itemsBlock = (
    <Card style={styles.block}>
      <SectionTitle>{t('detail.items')}</SectionTitle>
      {order.items.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <Text style={[styles.qty, { color: theme.colors.text }]}>{item.quantity}×</Text>
          <View style={styles.itemCopy}>
            <Text style={[styles.itemTitle, { color: theme.colors.text }]}>{item.titleSnapshot}</Text>
            {(item.selectedOptions ?? []).map((option) => (
              <Muted key={`${option.groupId}-${option.choiceId}`}>
                {option.groupLabel ? `${option.groupLabel} : ` : ''}
                {option.choiceLabel}
              </Muted>
            ))}
          </View>
          <Text style={[styles.amount, { color: theme.colors.text }]}>{money(item.unitPriceSnapshot.amountCents * item.quantity)}</Text>
        </View>
      ))}
      {order.notes ? (
        <View style={[styles.note, { backgroundColor: theme.colors.surfaceMuted }]}>
          <Text style={[styles.noteLabel, { color: theme.colors.textMuted }]}>{t('detail.notes')}</Text>
          <Text style={[styles.itemTitle, { color: theme.colors.text }]}>{order.notes}</Text>
        </View>
      ) : null}
    </Card>
  );

  const payoutBlock = (
    <Card style={styles.block}>
      <SectionTitle>{t('detail.payout')}</SectionTitle>
      <Row label={t('detail.itemsTotal')} value={money(payout.itemsCents)} />
      <Row label={t('detail.commission', { rate: Math.round(payout.rate * 100) })} value={`− ${money(payout.commissionCents)}`} />
      {payout.deliveryCents ? <Row label={t('detail.delivery')} value={money(payout.deliveryCents)} /> : null}
      <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
      <Row label={t('detail.net')} value={money(payout.netCents)} strong />
      {order.refundedAt ? <Badge label={t('detail.refunded')} tone="warning" /> : null}
    </Card>
  );

  const customerBlock = (
    <Card style={styles.block}>
      <SectionTitle>{t('detail.customer')}</SectionTitle>
      <Text style={[styles.itemTitle, { color: theme.colors.text }]}>{order.deliveryAddress.fullName}</Text>
      {order.deliveryMode === 'seller' && !isPickupOrder(order) ? (
        <Muted>
          {order.deliveryAddress.line1}
          {order.deliveryAddress.line2 ? `, ${order.deliveryAddress.line2}` : ''} · {order.deliveryAddress.postalCode} {order.deliveryAddress.city}
        </Muted>
      ) : null}
      {order.deliveryAddress.instructions ? <Muted>{order.deliveryAddress.instructions}</Muted> : null}
      <View style={styles.tags}>
        <Badge label={fulfilmentLabel(order, t)} tone="muted" />
      </View>
      {order.deliveryAddress.phoneNumber && stage !== 'done' && stage !== 'canceled' ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(`tel:${order.deliveryAddress.phoneNumber.replace(/\s+/g, '')}`)}
          style={styles.phone}>
          <Icon name="phone" size={18} color={theme.colors.text} />
          <Text style={[styles.phoneText, { color: theme.colors.text }]}>{order.deliveryAddress.phoneNumber}</Text>
        </Pressable>
      ) : null}
    </Card>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <BackBar onBack={onBack} />
      <KeyboardAvoider>
      <ScrollView {...keyboardScrollProps} contentContainerStyle={[styles.content, wide && styles.contentWide]}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Title>{t('detail.title', { ref: orderReference(order) })}</Title>
            <Muted>{t('detail.placedAt', { time: time(order.createdAt) })}</Muted>
          </View>
          <Badge label={t(`stage.${stage}`)} tone={stage === 'canceled' ? 'error' : stage === 'new' ? 'accent' : stage === 'done' ? 'success' : 'muted'} />
        </View>
        {order.scheduledSlot ? <Badge label={t('orders.scheduledFor', { slot: formatSlot(order.scheduledSlot, locale) })} tone="accent" /> : null}
        {timing ? <Badge label={timing.text} tone={timing.late ? 'error' : 'muted'} /> : null}

        <View
          accessibilityRole="summary"
          style={[styles.allergens, { backgroundColor: allergens.length ? theme.colors.warningTint : theme.colors.surfaceMuted }]}>
          <Icon name="alert" color={allergens.length ? theme.colors.warning : theme.colors.textMuted} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.allergenTitle, { color: allergens.length ? theme.colors.warning : theme.colors.textMuted }]}>{t('detail.allergens')}</Text>
            <Text style={[styles.itemTitle, { color: theme.colors.text }]}>
              {allergens.length ? allergens.map((allergen) => localize(ALLERGEN_INFO[allergen].label, locale)).join(' · ') : t('detail.noAllergens')}
            </Text>
          </View>
        </View>

        {order.withdrawal ? (
          <Card style={styles.block}>
            <Text style={[styles.allergenTitle, { color: theme.colors.error }]}>{t('detail.withdrawalTitle')}</Text>
            <Text style={[styles.itemTitle, { color: theme.colors.text }]}>
              {t('detail.withdrawalBody', {
                date: time(order.withdrawal.declaredAt),
                items: order.items
                  .filter((item) => order.withdrawal?.itemIds.includes(item.id))
                  .map((item) => `${item.quantity} × ${item.titleSnapshot}`)
                  .join(', '),
              })}
            </Text>
            {order.withdrawal.message ? <Muted>{order.withdrawal.message}</Muted> : null}
          </Card>
        ) : null}

        {refusal ? (
          <Card style={styles.block}>
            <Muted>{refusal}</Muted>
          </Card>
        ) : null}

        <View style={wide ? styles.columns : styles.stack}>
          <View style={[styles.stack, wide && { flex: 3 }]}>{itemsBlock}</View>
          <View style={[styles.stack, wide && { flex: 2 }]}>
            {payoutBlock}
            {customerBlock}
          </View>
        </View>

        {actions.includes('accept') ? (
          <Card style={styles.block}>
            <SectionTitle>{t('detail.prepTime')}</SectionTitle>
            <View accessibilityRole="radiogroup" style={styles.prepRow}>
              {PREP_TIME_CHOICES.map((minutes) => {
                const selected = prepMinutes === minutes;
                return (
                  <Pressable
                    key={minutes}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setPrepMinutes(minutes)}
                    style={[
                      styles.prep,
                      selected ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text } : { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                    ]}>
                    <Text style={[styles.prepText, { color: selected ? theme.colors.background : theme.colors.text }]}>{t('detail.minutes', { min: minutes })}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}

        {confirming ? (
          <Card style={[styles.block, { borderColor: theme.colors.error }]}>
            <SectionTitle>{t(confirming === 'refuse' ? 'detail.refuseTitle' : 'detail.cancelTitle')}</SectionTitle>
            <Muted>{t('detail.refuseBody')}</Muted>
            <Text style={[styles.noteLabel, { color: theme.colors.textMuted }]}>{t('detail.reasonLabel')}</Text>
            <TextInput
              accessibilityLabel={t('detail.reasonLabel')}
              maxLength={200}
              multiline
              onChangeText={setReason}
              placeholder={t('detail.reasonPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.surface }]}
              value={reason}
            />
            <View style={styles.actions}>
              <Button label={t('detail.keep')} variant="secondary" onPress={() => setConfirming(null)} flex={1} />
              <Button
                label={t(confirming === 'refuse' ? 'detail.confirmRefuse' : 'detail.confirmCancel')}
                variant="danger"
                busy={busy === confirming}
                onPress={() => void run(confirming)}
                flex={1}
              />
            </View>
          </Card>
        ) : null}
        {failed ? <Text style={[styles.error, { color: theme.colors.error }]}>{t('action.failed')}</Text> : null}
      </ScrollView>
      </KeyboardAvoider>

      {(stopAction || forward) && !confirming ? (
        <View style={[styles.footer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
          <View style={[styles.actions, wide && styles.footerWide]}>
            {stopAction ? <Button label={t(`action.${stopAction}`)} variant="secondary" onPress={() => setConfirming(stopAction as 'refuse' | 'cancel')} flex={1} /> : null}
            {forward ? (
              <Button
                label={forward === 'accept' ? t('action.accept', { min: prepMinutes }) : t(`action.${forward}`)}
                variant={forward === 'accept' || forward === 'markReady' ? 'primary' : 'dark'}
                busy={busy === forward}
                onPress={() => void run(forward)}
                flex={2}
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function useOrderTimingSafe(order: Parameters<typeof useOrderTiming>[0] | undefined, now: Date) {
  // Hooks cannot be skipped, so a placeholder order keeps the call order stable.
  const timing = useOrderTiming(order ?? PLACEHOLDER, now);
  return order ? timing : null;
}

const PLACEHOLDER = { status: 'delivered' } as Parameters<typeof useOrderTiming>[0];

function BackBar({ onBack }: { onBack: () => void }) {
  const { t, theme } = useSellerWorkspace();
  return (
    <View style={styles.backBar}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('detail.back')} onPress={onBack} style={[styles.back, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
        <Icon name="chevronLeft" color={theme.colors.text} />
      </Pressable>
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { theme } = useSellerWorkspace();
  const style = { color: theme.colors.text, fontFamily: strong ? fonts.bold : fonts.medium, fontSize: strong ? 16 : 14, lineHeight: 22 };
  return (
    <View style={styles.row}>
      <Text style={[style, { flex: 1 }]}>{label}</Text>
      <Text style={[style, { fontVariant: ['tabular-nums'] }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backBar: { paddingHorizontal: 16, paddingTop: 8 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40, gap: 12 },
  contentWide: { maxWidth: 1000, width: '100%', alignSelf: 'center', paddingHorizontal: 28 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  allergens: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14 },
  allergenTitle: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  columns: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stack: { gap: 12 },
  block: { gap: 8 },
  itemRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 4 },
  qty: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, minWidth: 28 },
  itemCopy: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20 },
  amount: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
  note: { borderRadius: 12, padding: 10, gap: 2 },
  noteLabel: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  divider: { height: 1, marginVertical: 2 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  phone: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  phoneText: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20, textDecorationLine: 'underline' },
  prepRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  prep: { minHeight: 44, minWidth: 72, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  prepText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  input: { minHeight: 72, borderWidth: 1, borderRadius: 12, padding: 12, fontFamily: fonts.body, fontSize: 15, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 10 },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 },
  footerWide: { maxWidth: 1000, width: '100%', alignSelf: 'center' },
  error: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
});
