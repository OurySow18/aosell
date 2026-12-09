import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SALES_PERIODS, SELLER_COMMISSION_RATE, computeSalesStats, type SalesBucket, type SalesPeriod } from '@aosell/core/seller-orders';

import { useNow, useSellerWorkspace } from '../context';
import { intlLocale } from '../i18n';
import { Card, Muted, SectionTitle, Title, fonts, useIsWide } from '../ui';

const CHART_HEIGHT = 140;

export function SalesScreen() {
  const { seller, orders, t, theme, money } = useSellerWorkspace();
  const wide = useIsWide();
  const now = useNow(60_000);
  const [period, setPeriod] = useState<SalesPeriod>('week');
  const stats = useMemo(() => computeSalesStats(orders, period, now), [orders, period, now]);
  const periodName = t(`sales.periodName.${period}`);

  const kpis = [
    { value: String(stats.orderCount), label: t('sales.orders') },
    { value: money(stats.avgBasketCents), label: t('sales.avgBasket') },
    { value: String(stats.canceledCount), label: t('sales.canceled') },
  ];

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={[styles.content, wide && styles.contentWide]}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <Muted>{seller.brandName}</Muted>
          <Title>{t('sales.title')}</Title>
        </View>
        <View accessibilityRole="tablist" style={[styles.segment, { backgroundColor: theme.colors.surfaceMuted }]}>
          {SALES_PERIODS.map((entry) => {
            const selected = entry === period;
            return (
              <Pressable
                key={entry}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setPeriod(entry)}
                style={[styles.segmentItem, selected && { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.segmentText, { color: theme.colors.text }]}>{t(`sales.period.${entry}`)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={wide ? styles.row : styles.stack}>
        <Card style={[styles.block, wide && { flex: 3 }]}>
          <Muted>{t('sales.revenue', { period: periodName })}</Muted>
          <Text style={[styles.hero, { color: theme.colors.text }]}>{money(stats.totalCents)}</Text>
          <Text style={[styles.delta, { color: stats.deltaPct === null ? theme.colors.textMuted : stats.deltaPct >= 0 ? theme.colors.success : theme.colors.error }]}>
            {stats.deltaPct === null ? t('sales.noComparison') : t('sales.delta', { delta: `${stats.deltaPct >= 0 ? '+' : '−'}${Math.abs(stats.deltaPct)}` })}
          </Text>
          <Muted>{t('sales.net', { rate: Math.round(SELLER_COMMISSION_RATE * 100), amount: money(stats.netCents) })}</Muted>
          <BarChart buckets={stats.buckets} period={period} label={t('sales.chartLabel', { period: periodName })} />
        </Card>

        <View style={[styles.stack, wide && { flex: 2 }]}>
          <View style={styles.kpis}>
            {kpis.map((kpi) => (
              <Card key={kpi.label} style={styles.kpi}>
                <Text style={[styles.kpiValue, { color: theme.colors.text }]} numberOfLines={1}>
                  {kpi.value}
                </Text>
                <Muted>{kpi.label}</Muted>
              </Card>
            ))}
          </View>

          <Card style={styles.block}>
            <SectionTitle>{t('sales.best')}</SectionTitle>
            {stats.bestSellers.map((entry, index) => (
              <View key={entry.listingId} style={[styles.bestRow, index > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.surfaceMuted }]}>
                <Text style={[styles.rank, { color: theme.colors.textMuted }]}>{index + 1}</Text>
                <Text style={[styles.bestTitle, { color: theme.colors.text }]} numberOfLines={1}>
                  {entry.title}
                </Text>
                <Text style={[styles.qty, { color: theme.colors.textMuted }]}>×{entry.quantity}</Text>
                <Text style={[styles.bestAmount, { color: theme.colors.text }]}>{money(entry.cents)}</Text>
              </View>
            ))}
            {!stats.bestSellers.length ? <Muted>{t('sales.none')}</Muted> : null}
          </Card>
          <Muted>{t('sales.payoutsNote')}</Muted>
        </View>
      </View>
    </ScrollView>
  );
}

/** One series of item sales per hour / weekday / day of month. Press a bar to read its value. */
function BarChart({ buckets, period, label }: { buckets: SalesBucket[]; period: SalesPeriod; label: string }) {
  const { theme, money, locale } = useSellerWorkspace();
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(...buckets.map((bucket) => bucket.cents), 0);
  const weekday = new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short' });
  // 7 Dec 2026 is a Monday: index 0 → Monday.
  const name = (bucket: SalesBucket) =>
    period === 'day' ? `${bucket.index}h` : period === 'week' ? weekday.format(new Date(2026, 11, 7 + bucket.index)) : String(bucket.index);
  const showTick = (bucket: SalesBucket) => (period === 'day' ? bucket.index % 6 === 0 : period === 'week' ? true : bucket.index === 1 || bucket.index % 7 === 1);
  const current = selected === null ? null : buckets.find((bucket) => bucket.index === selected);
  const summary = `${label}: ${buckets.filter((bucket) => bucket.cents).map((bucket) => `${name(bucket)} ${money(bucket.cents)}`).join(', ')}`;

  return (
    <View accessible accessibilityLabel={summary} style={styles.chart}>
      <Text style={[styles.tooltip, { color: theme.colors.text }]}>{current ? `${name(current)} · ${money(current.cents)} · ${current.count}` : ' '}</Text>
      <View style={[styles.plot, { borderBottomColor: theme.colors.border }]}>
        {buckets.map((bucket) => {
          const height = max ? Math.max(bucket.cents ? 4 : 0, Math.round((bucket.cents / max) * CHART_HEIGHT)) : 0;
          const active = bucket.index === selected;
          return (
            <Pressable
              key={bucket.index}
              onPress={() => setSelected(active ? null : bucket.index)}
              onHoverIn={() => setSelected(bucket.index)}
              style={styles.barSlot}>
              <View
                style={[
                  styles.bar,
                  { height, backgroundColor: active ? theme.colors.accent : theme.colors.text, opacity: selected !== null && !active ? 0.55 : 1 },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.ticks}>
        {buckets.map((bucket) => (
          <Text key={bucket.index} style={[styles.tick, { color: theme.colors.textMuted }]} numberOfLines={1}>
            {showTick(bucket) ? name(bucket) : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  contentWide: { paddingHorizontal: 28, paddingTop: 24, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segmentItem: { minHeight: 36, paddingHorizontal: 12, borderRadius: 9, justifyContent: 'center' },
  segmentText: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  stack: { gap: 14 },
  block: { gap: 6 },
  hero: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 38, fontVariant: ['tabular-nums'] },
  delta: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  chart: { marginTop: 8, gap: 4 },
  tooltip: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  plot: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1 },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 1 },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4, width: '100%', maxWidth: 28, alignSelf: 'center' },
  ticks: { flexDirection: 'row' },
  tick: { flex: 1, fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, textAlign: 'center', overflow: 'visible' },
  kpis: { flexDirection: 'row', gap: 8 },
  kpi: { flex: 1, gap: 2, padding: 12 },
  kpiValue: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24, fontVariant: ['tabular-nums'] },
  bestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  rank: { width: 18, fontFamily: fonts.bold, fontSize: 13 },
  bestTitle: { flex: 1, fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  qty: { fontFamily: fonts.medium, fontSize: 13, fontVariant: ['tabular-nums'] },
  bestAmount: { minWidth: 70, textAlign: 'right', fontFamily: fonts.semi, fontSize: 14, fontVariant: ['tabular-nums'] },
});
