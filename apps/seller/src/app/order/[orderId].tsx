import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderDetailScreen } from '@aosell/seller';

import { SellerAppWorkspace } from '@/components/seller-app-workspace';
import { useAppTheme } from '@/hooks/use-theme';
import { useSellerAuth } from '@/providers/seller-auth';

export default function OrderScreen() {
  const theme = useAppTheme();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { isLoading, currentUser, sellerProfile, sellerLoaded } = useSellerAuth();

  if (isLoading || (currentUser && !sellerLoaded)) return null;
  if (!currentUser || !sellerProfile) return <Redirect href="/" />;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SellerAppWorkspace user={currentUser} seller={sellerProfile}>
        <OrderDetailScreen orderId={String(orderId)} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </SellerAppWorkspace>
    </SafeAreaView>
  );
}
