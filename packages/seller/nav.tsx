import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sellerOrderStage } from '@aosell/core/seller-orders';

import { useSellerWorkspace } from './context';
import { Icon, fonts, useIsWide, type IconName } from './ui';

export type SellerSection = 'orders' | 'catalogue' | 'sales' | 'shop';

const SECTIONS: { key: SellerSection; icon: IconName }[] = [
  { key: 'orders', icon: 'orders' },
  { key: 'catalogue', icon: 'catalogue' },
  { key: 'sales', icon: 'sales' },
  { key: 'shop', icon: 'shop' },
];

/** Sidebar on tablet/desktop, bottom bar on phones. `footer` sits under the sidebar links (account, language…). */
export function SellerNav({
  active,
  onSelect,
  children,
  footer,
  exit,
}: {
  active: SellerSection;
  onSelect: (section: SellerSection) => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Way back to the host app (the customer app's seller center has one; the seller app does not). */
  exit?: { label: string; onPress: () => void };
}) {
  const { seller, orders, t, theme } = useSellerWorkspace();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const newCount = orders.filter((order) => sellerOrderStage(order) === 'new').length;
  const label = (key: SellerSection) => (key === 'catalogue' ? t(seller.type === 'shop' ? 'nav.catalogue' : 'nav.menu') : t(`nav.${key}`));

  if (wide) {
    return (
      <View style={[styles.wide, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.sidebar, { backgroundColor: theme.colors.inverse, paddingTop: 24 + insets.top, paddingBottom: 16 + insets.bottom }]}>
          {exit ? (
            <Pressable accessibilityRole="link" onPress={exit.onPress} style={styles.exitWide}>
              <Icon name="chevronLeft" size={18} color="#C9CEDA" />
              <Text style={[styles.sideLabel, { color: '#C9CEDA', fontFamily: fonts.semi }]}>{exit.label}</Text>
            </Pressable>
          ) : null}
          <Text style={styles.brand}>
            AoSell <Text style={{ color: theme.colors.accentOnInverse }}>{t('nav.brand')}</Text>
          </Text>
          <Text style={styles.sellerName} numberOfLines={1}>
            {seller.brandName}
          </Text>
          {SECTIONS.map((section) => {
            const selected = section.key === active;
            return (
              <Pressable
                key={section.key}
                accessibilityRole="link"
                accessibilityState={{ selected }}
                onPress={() => onSelect(section.key)}
                style={[styles.sideItem, selected && { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                <Icon name={section.icon} color={selected ? '#FFFFFF' : '#C9CEDA'} />
                <Text style={[styles.sideLabel, { color: selected ? '#FFFFFF' : '#C9CEDA', fontFamily: selected ? fonts.bold : fonts.semi }]}>{label(section.key)}</Text>
                {section.key === 'orders' && newCount ? <CountBadge count={newCount} /> : null}
              </Pressable>
            );
          })}
          <View style={{ flex: 1 }} />
          {footer}
        </View>
        <View style={styles.main}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[styles.narrow, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.main, { paddingTop: insets.top }]}>
        {exit ? (
          <Pressable accessibilityRole="link" onPress={exit.onPress} style={styles.exitNarrow}>
            <Icon name="chevronLeft" size={18} color={theme.colors.textMuted} />
            <Text style={[styles.exitText, { color: theme.colors.textMuted }]}>{exit.label}</Text>
          </Pressable>
        ) : null}
        {children}
      </View>
      <View style={[styles.tabBar, { backgroundColor: theme.colors.tabBar, borderTopColor: theme.colors.border, paddingBottom: 8 + insets.bottom }]}>
        {SECTIONS.map((section) => {
          const selected = section.key === active;
          return (
            <Pressable
              key={section.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={label(section.key)}
              onPress={() => onSelect(section.key)}
              style={styles.tab}>
              <View>
                <Icon name={section.icon} size={22} color={selected ? theme.colors.text : theme.colors.textMuted} />
                {section.key === 'orders' && newCount ? (
                  <View style={styles.tabBadge}>
                    <CountBadge count={newCount} />
                  </View>
                ) : null}
              </View>
              <Text style={[styles.tabLabel, { color: selected ? theme.colors.text : theme.colors.textMuted, fontFamily: selected ? fonts.bold : fonts.semi }]}>
                {label(section.key)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wide: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 230, paddingHorizontal: 14, gap: 4 },
  brand: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 26, color: '#FFFFFF', paddingHorizontal: 10 },
  sellerName: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#C9CEDA', paddingHorizontal: 10, paddingBottom: 18 },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 12 },
  sideLabel: { flex: 1, fontSize: 14, lineHeight: 20 },
  main: { flex: 1, minWidth: 0 },
  exitWide: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8, marginBottom: 8 },
  exitNarrow: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 14, alignSelf: 'flex-start' },
  exitText: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  narrow: { flex: 1 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6, paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 48, justifyContent: 'center' },
  tabLabel: { fontSize: 11, lineHeight: 14 },
  tabBadge: { position: 'absolute', top: -6, right: -14 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#FFB400', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#14213D' },
});
