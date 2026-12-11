import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { orderLineLabel } from '@aosell/core/culinary';
import { isPickupOrder } from '@aosell/core/fulfilment';
import { formatSlot } from '@aosell/core/preorder';
import {
  DEFAULT_PREP_MINUTES,
  LIVE_COLUMNS,
  computeSalesStats,
  liveColumn,
  minutesUntil,
  orderAllergens,
  orderReference,
  sellerOrderActions,
  sellerOrderStage,
  type LiveColumn,
  type SellerOrderAction,
} from '@aosell/core/seller-orders';
import type { Order } from '@aosell/core/types';

import { useNow, useSellerWorkspace } from '../context';
import { Badge, Button, Card, Chip, Icon, Muted, ScreenMessage, Title, Toggle, fonts, useIsWide } from '../ui';
import { SellerActionError } from '@aosell/core/seller-orders';
import { SellerWorkspaceRepository } from '@aosell/core/repositories/seller-workspace-repository';

/** Inline actions on a board card; refusing and cancelling go through the detail screen. */
const INLINE_ACTIONS: readonly SellerOrderAction[] = ['accept', 'startPreparing', 'markReady', 'handOver', 'markDelivered', 'markPickedUp'];

export function LiveOrdersScreen() {
  const { seller, isPublic, orders, t, theme, money, links } = useSellerWorkspace();
  const wide = useIsWide();
  const now = useNow();
  const [column, setColumn] = useState<LiveColumn>('new');
  const [openError, setOpenError] = useState(false);

  const byColumn = useMemo(() => {
    const groups: Record<LiveColumn, Order[]> = { new: [], accepted: [], preparing: [], ready: [] };
    for (const order of orders) {
      const key = liveColumn(order);
      if (key) groups[key].push(order);
    }
    // Oldest first: the kitchen works in order of arrival.
    for (const key of LIVE_COLUMNS) groups[key].reverse();
    return groups;
  }, [orders]);
  const today = useMemo(() => computeSalesStats(orders, 'day', now), [orders, now]);

  async function toggleOpen(next: boolean) {
    setOpenError(false);
    try {
      await SellerWorkspaceRepository.setOpen(seller.id, next);
    } catch {
      setOpenError(true);
    }
  }

  const header = (
    <View style={[styles.header, wide && styles.headerWide]}>
      <View style={styles.headerCopy}>
        <Muted>{seller.brandName}</Muted>
        <Title>{t('orders.title')}</Title>
      </View>
      {isPublic ? (
        <View style={styles.stats}>
          <Stat label={t('orders.ordersToday')} value={String(today.orderCount)} />
          <Stat label={t('orders.revenueToday')} value={money(today.totalCents)} />
          {wide ? <Stat label={t('orders.avgBasket')} value={money(today.avgBasketCents)} /> : null}
        </View>
      ) : null}
      {isPublic ? (
        <View style={styles.openToggle}>
          <Toggle value={Boolean(seller.isOpen)} onChange={(next) => void toggleOpen(next)} label={t(seller.isOpen ? 'open.open' : 'open.paused')} />
          <Text style={[styles.openLabel, { color: seller.isOpen ? theme.colors.success : theme.colors.textMuted }]}>
            {t(seller.isOpen ? 'open.open' : 'open.paused')}
          </Text>
          {openError ? <Text style={[styles.openLabel, { color: theme.colors.error }]}>{t('action.failed')}</Text> : null}
        </View>
      ) : null}
    </View>
  );

  if (!isPublic) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
        {header}
        <ScreenMessage
          title={t('orders.lockedTitle')}
          body={t('orders.lockedBody')}
          action={links.openSetup ? { label: t('orders.openSetup'), onPress: links.openSetup } : undefined}
        />
      </View>
    );
  }

  const liveCount = LIVE_COLUMNS.reduce((sum, key) => sum + byColumn[key].length, 0);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      {header}
      {byColumn.new.length && (wide || column !== 'new') ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => (wide ? links.openOrder(byColumn.new[0].id) : setColumn('new'))}
          style={[styles.alert, { backgroundColor: theme.colors.accent }]}>
          <Icon name="alert" color={theme.colors.onAccent} />
          <Text style={[styles.alertText, { color: theme.colors.onAccent }]}>
            {byColumn.new.length > 1 ? t('orders.newAlertMany', { count: byColumn.new.length }) : t('orders.newAlert')}
          </Text>
          <Icon name="chevronRight" color={theme.colors.onAccent} />
        </Pressable>
      ) : null}

      {wide ? (
        <View style={styles.board}>
          {LIVE_COLUMNS.map((key) => (
            <View key={key} style={[styles.column, { backgroundColor: theme.colors.surfaceMuted }]}>
              <View style={styles.columnHeader}>
                <Text style={[styles.columnTitle, { color: theme.colors.text }]}>{t(`orders.column.${key}`)}</Text>
                <Badge label={String(byColumn[key].length)} tone={key === 'new' && byColumn[key].length ? 'accent' : 'muted'} />
              </View>
              <ScrollView contentContainerStyle={styles.columnList}>
                {byColumn[key].map((order) => (
                  <OrderCard key={order.id} order={order} now={now} />
                ))}
                {!byColumn[key].length ? <Muted style={styles.empty}>{t('orders.emptyColumn')}</Muted> : null}
              </ScrollView>
            </View>
          ))}
        </View>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {LIVE_COLUMNS.map((key) => (
              <Chip key={key} label={t(`orders.column.${key}`)} count={byColumn[key].length} selected={column === key} onPress={() => setColumn(key)} />
            ))}
          </ScrollView>
          <ScrollView contentContainerStyle={styles.list}>
            {byColumn[column].map((order) => (
              <OrderCard key={order.id} order={order} now={now} />
            ))}
            {!byColumn[column].length ? <Muted style={styles.empty}>{liveCount ? t('orders.emptyColumn') : t('orders.noLive')}</Muted> : null}
          </ScrollView>
        </>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { theme } = useSellerWorkspace();
  return (
    <View style={[styles.stat, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Text style={[styles.statValue, { color: theme.colors.text }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.colors.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Timing line: promised time while cooking, waiting time once ready. */
export function useOrderTiming(order: Order, now: Date) {
  const { t, time } = useSellerWorkspace();
  const stage = sellerOrderStage(order);
  if (stage === 'ready' && order.readyAt) return { text: t('orders.readySince', { time: time(order.readyAt) }), late: false };
  if ((stage === 'accepted' || stage === 'preparing') && order.estimatedReadyAt) {
    const left = minutesUntil(order.estimatedReadyAt, now);
    return left >= 0 ? { text: t('orders.readyIn', { min: left }), late: false } : { text: t('orders.late', { min: -left }), late: true };
  }
  return null;
}

export function OrderCard({ order, now }: { order: Order; now: Date }) {
  const { t, theme, money, time, links, act, locale } = useSellerWorkspace();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const stage = sellerOrderStage(order);
  const timing = useOrderTiming(order, now);
  const allergens = orderAllergens(order);
  const actions = sellerOrderActions(order);
  const primary = actions.filter((action) => INLINE_ACTIONS.includes(action)).pop();
  const isNew = stage === 'new';

  async function run(action: SellerOrderAction) {
    setBusy(true);
    setFailed(false);
    try {
      await act(order, action, action === 'accept' ? { prepMinutes: DEFAULT_PREP_MINUTES } : undefined);
    } catch (error) {
      setFailed(true);
      if (!(error instanceof SellerActionError)) console.warn('[seller] order action failed', error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={[styles.card, isNew && { borderColor: theme.colors.text, borderWidth: 1.5 }]}>
      <Pressable accessibilityRole="link" onPress={() => links.openOrder(order.id)} style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={[styles.ref, { color: theme.colors.text }]}>{orderReference(order)}</Text>
          <Muted>{time(order.createdAt)}</Muted>
          <View style={{ flex: 1 }} />
          <Text style={[styles.total, { color: theme.colors.text }]}>{money(order.subtotal.amountCents)}</Text>
        </View>
        {order.items.map((item) => (
          <Text key={item.id} style={[styles.line, { color: theme.colors.text }]} numberOfLines={2}>
            {orderLineLabel(item)}
          </Text>
        ))}
        {order.notes ? (
          <Text style={[styles.note, { color: theme.colors.textMuted }]} numberOfLines={2}>
            “{order.notes}”
          </Text>
        ) : null}
        <View style={styles.tags}>
          {allergens.length ? <Badge label={`⚠ ${allergens.length}`} tone="warning" /> : null}
          <Badge label={fulfilmentLabel(order, t)} tone="muted" />
          {order.scheduledSlot ? <Badge label={t('orders.scheduledFor', { slot: formatSlot(order.scheduledSlot, locale) })} tone="accent" /> : null}
          {stage === 'onTheWay' ? <Badge label={t('stage.onTheWay')} tone="success" /> : null}
          {timing ? <Badge label={timing.text} tone={timing.late ? 'error' : 'muted'} /> : null}
        </View>
      </Pressable>
      {stage === 'ready' && isPickupOrder(order) ? <Muted>{t('orders.waitingBuyer')}</Muted> : null}
      {stage === 'ready' && order.deliveryMode === 'aosell' && !isPickupOrder(order) ? <Muted>{t('orders.waitingCourier')}</Muted> : null}
      {failed ? <Text style={[styles.error, { color: theme.colors.error }]}>{t('action.failed')}</Text> : null}
      {isNew ? (
        <View style={styles.actions}>
          <Button label={t('action.refuse')} variant="secondary" onPress={() => links.openOrder(order.id)} flex={1} />
          <Button label={t('action.accept', { min: DEFAULT_PREP_MINUTES })} onPress={() => void run('accept')} busy={busy} flex={2} />
        </View>
      ) : primary ? (
        <Button label={t(`action.${primary}`)} variant={primary === 'markReady' ? 'primary' : 'dark'} onPress={() => void run(primary)} busy={busy} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 },
  headerWide: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 28, paddingTop: 24 },
  headerCopy: { flex: 1, gap: 2 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, minWidth: 104, flexShrink: 1 },
  statValue: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 22 },
  statLabel: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  openToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  openLabel: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  alert: { marginHorizontal: 20, marginBottom: 10, borderRadius: 14, minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertText: { flex: 1, fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  board: { flex: 1, flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingBottom: 20 },
  column: { flex: 1, borderRadius: 18, paddingTop: 12, minWidth: 0 },
  columnHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 8 },
  columnTitle: { fontFamily: fonts.headingSemi, fontSize: 15, lineHeight: 20 },
  columnList: { gap: 10, paddingHorizontal: 10, paddingBottom: 16 },
  tabs: { gap: 8, paddingHorizontal: 20, paddingBottom: 10 },
  list: { gap: 12, paddingHorizontal: 20, paddingBottom: 32 },
  empty: { textAlign: 'center', paddingVertical: 24 },
  card: { gap: 10 },
  cardBody: { gap: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ref: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  total: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  line: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  note: { fontFamily: fonts.body, fontStyle: 'italic', fontSize: 13, lineHeight: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8 },
  error: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
});

/** "Pickup", "You deliver" or "AoSell courier". */
export function fulfilmentLabel(order: Pick<Order, 'deliveryMode' | 'fulfilment'>, t: (key: string) => string) {
  if (isPickupOrder(order)) return t('orders.pickup');
  return order.deliveryMode === 'seller' ? t('orders.selfDelivery') : t('orders.courier');
}
