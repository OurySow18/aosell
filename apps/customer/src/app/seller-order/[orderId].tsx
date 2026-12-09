import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderDetailScreen } from '@aosell/seller';
import { CustomerSellerWorkspace } from '@/components/seller/customer-seller-workspace';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';

/** One order, seen by the seller (shared screen from packages/seller). */
export default function SellerOrderScreen() {
  const theme = useAppTheme();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { currentUser, currentSellerProfile } = useAosell();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/seller-center'));

  if (!currentUser || !currentSellerProfile) {
    return null;
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <CustomerSellerWorkspace userId={currentUser.id} seller={currentSellerProfile}>
        <OrderDetailScreen orderId={String(orderId)} onBack={back} />
      </CustomerSellerWorkspace>
    </SafeAreaView>
  );
}
