import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatalogueScreen, LiveOrdersScreen, SalesScreen, SellerNav, ShopSetupScreen, type SellerSection } from '@aosell/seller';
import { CustomerSellerWorkspace } from '@/components/seller/customer-seller-workspace';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { isSellerPublic } from '@/lib/seller-types';
import { useAosell } from '@/providers/aosell-provider';

const SECTIONS: readonly SellerSection[] = ['orders', 'catalogue', 'sales', 'shop'];

/**
 * The seller center of the customer app: the same shared screens as the
 * AoSell seller app (packages/seller). Sellers who are not live yet land on
 * their shop setup.
 */
export default function SellerCenterScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { currentUser, currentSellerProfile } = useAosell();
  const params = useLocalSearchParams<{ section?: string }>();

  if (!currentUser || !currentSellerProfile) {
    return (
      <SafeAreaView style={[styles.notFound, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.notFoundTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {t('sellerCenterScreen.createProfileTitle')}
        </Text>
        <Text style={[styles.notFoundBody, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.createProfileDescription')}</Text>
        <Pressable
          onPress={() => router.push(currentUser ? '/post/create' : { pathname: '/auth', params: { mode: 'signin', returnTo: '/post/create' } })}
          style={[styles.notFoundButton, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }]}>
          <Text style={[styles.notFoundButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.heading.fontFamily }]}>
            {t(currentUser ? 'sellerCenterScreen.publishFirstDish' : 'sellerCenterScreen.openAuth')}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const isLive = isSellerPublic(currentSellerProfile);
  const requested = SECTIONS.find((section) => section === params.section);
  const active: SellerSection = requested ?? (isLive ? 'orders' : 'shop');

  return (
    <CustomerSellerWorkspace userId={currentUser.id} seller={currentSellerProfile}>
      <SellerNav
        active={active}
        onSelect={(section) => router.setParams({ section })}
        exit={{ label: t('common.back'), onPress: () => (router.canGoBack() ? router.back() : router.replace('/home')) }}>
        {active === 'orders' ? <LiveOrdersScreen /> : null}
        {active === 'catalogue' ? <CatalogueScreen /> : null}
        {active === 'sales' ? <SalesScreen /> : null}
        {active === 'shop' ? <ShopSetupScreen /> : null}
      </SellerNav>
    </CustomerSellerWorkspace>
  );
}

const styles = StyleSheet.create({
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  notFoundTitle: { fontSize: 17, lineHeight: 24 },
  notFoundBody: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  notFoundButton: { marginTop: 12, minHeight: 50, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  notFoundButtonText: { fontSize: 15, lineHeight: 20 },
});
