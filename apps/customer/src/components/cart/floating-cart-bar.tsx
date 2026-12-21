import { router, usePathname, useSegments } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/utils/format';
import { useAosell } from '@/providers/aosell-provider';

/** Height of the tab bar's content (app/(tabs)/_layout.tsx), above the safe area. */
const TAB_BAR_HEIGHT = 56;

// Screens where the cart bar would be in the way, or that are the cart / checkout themselves.
const HIDDEN_EXACT = new Set(['/', '/cart', '/checkout', '/auth', '/welcome', '/stripe-redirect', '/reels', '/add', '/report', '/delete-account', '/seller-onboarding']);
const HIDDEN_PREFIXES = ['/checkout/', '/listing/', '/post/create', '/post/edit', '/orders/withdraw', '/c/', '/ingredients/'];

/**
 * The cart, reachable from anywhere in the app (as on Uber Eats): a bar above the
 * tab bar, or at the bottom of other screens, while the cart holds something.
 * The desktop web header has its own cart button.
 */
export function FloatingCartBar() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const segments = useSegments();
  const breakpoint = useBreakpoint();
  const { currentUser, cart, getSellerById } = useAosell();

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const hidden =
    !currentUser ||
    !cart ||
    count === 0 ||
    (Platform.OS === 'web' && breakpoint !== 'mobile') ||
    HIDDEN_EXACT.has(pathname) ||
    HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    // The shop's own page already shows its cart bar.
    pathname === `/seller/${cart.sellerId}`;
  if (hidden || !cart) return null;

  const onTabs = segments[0] === '(tabs)';
  const bottom = (onTabs ? TAB_BAR_HEIGHT : 0) + insets.bottom + 10;
  const seller = getSellerById(cart.sellerId);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('cartBar.view')}, ${count}, ${formatMoney(cart.total)}`}
        onPress={() => router.push('/cart')}
        style={({ pressed }) => [styles.bar, { backgroundColor: theme.colors.inverse, opacity: pressed ? 0.92 : 1 }, theme.shadows.md]}>
        <View style={styles.iconWrap}>
          <SymbolView tintColor={theme.colors.onInverse} size={20} name={{ ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' }} />
          <View style={[styles.badge, { backgroundColor: theme.colors.accent }]}>
            <Text style={[styles.badgeText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>{count}</Text>
          </View>
        </View>
        <View style={styles.copy}>
          <Text style={[styles.title, { color: theme.colors.onInverse, fontFamily: theme.typography.label.fontFamily }]}>{t('cartBar.view')}</Text>
          {seller ? (
            <Text numberOfLines={1} style={[styles.sub, { color: theme.colors.onInverseMuted }]}>
              {seller.brandName}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.total, { color: theme.colors.onInverse, fontFamily: theme.typography.heading.fontFamily }]}>{formatMoney(cart.total)}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12 },
  bar: { minHeight: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  iconWrap: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: -6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 11, lineHeight: 14 },
  copy: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, lineHeight: 20 },
  sub: { fontSize: 12, lineHeight: 16 },
  total: { fontSize: 16, lineHeight: 22 },
});
