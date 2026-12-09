import { router } from 'expo-router';
import { useMemo, type ReactNode } from 'react';

import { SellerWorkspaceProvider, type SellerLinks } from '@aosell/seller';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import type { SellerProfile } from '@/types/domain';

// Mounts the shared seller screens (packages/seller) inside the customer app,
// with links to the editors that live here (profiles, Impressum, documents,
// listing editor). apps/seller mounts the same screens.
export function CustomerSellerWorkspace({ userId, seller, children }: { userId: string; seller: SellerProfile; children: ReactNode }) {
  const theme = useAppTheme();
  const { locale } = useLocale();
  const isShop = seller.type === 'shop';

  const links = useMemo<SellerLinks>(
    () => ({
      openOrder: (orderId) => router.push({ pathname: '/seller-order/[orderId]', params: { orderId } }),
      openSetup: () => router.setParams({ section: 'shop' }),
      openSetupStep: (step) => {
        switch (step) {
          case 'cookProfile':
            return router.push('/cook-profile');
          case 'restaurantProfile':
            return router.push('/restaurant-profile');
          case 'shopProfile':
            return router.push('/shop-profile');
          case 'business':
            return router.push('/business-info');
          case 'documents':
            return router.push(isShop ? '/business-info' : '/cook-profile');
          case 'newListing':
            return router.push('/listing/edit/new');
        }
      },
      editListing: (listingId) => router.push({ pathname: '/listing/edit/[listingId]', params: { listingId } }),
      createListing: () => router.push('/listing/edit/new'),
    }),
    [isShop]
  );

  return (
    <SellerWorkspaceProvider userId={userId} seller={seller} locale={locale} theme={theme} links={links}>
      {children}
    </SellerWorkspaceProvider>
  );
}
