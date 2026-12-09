import { router } from 'expo-router';
import { useMemo, type ReactNode } from 'react';

import { SellerWorkspaceProvider, type SellerLinks } from '@aosell/seller';
import type { AppUser, SellerProfile } from '@aosell/core';

import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';

// The seller app has no editors yet (step 2 moves them into packages/seller),
// so profile, document and listing links are left out: the shared screens
// then say where to edit instead of showing dead buttons.
export function SellerAppWorkspace({ user, seller, children }: { user: AppUser; seller: SellerProfile; children: ReactNode }) {
  const theme = useAppTheme();
  const { locale } = useLocale();
  const links = useMemo<SellerLinks>(
    () => ({
      openOrder: (orderId) => router.push({ pathname: '/order/[orderId]', params: { orderId } }),
      openSetup: () => router.setParams({ section: 'shop' }),
    }),
    []
  );

  return (
    <SellerWorkspaceProvider userId={user.id} seller={seller} locale={locale} theme={theme} links={links}>
      {children}
    </SellerWorkspaceProvider>
  );
}
