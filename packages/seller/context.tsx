import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { ComplianceDocument } from '@aosell/core/culinary';
import { SellerWorkspaceRepository, type SellerListing } from '@aosell/core/repositories/seller-workspace-repository';
import type { SellerOrderAction } from '@aosell/core/seller-orders';
import { isSellerPublic } from '@aosell/core/seller-types';
import type { lightColors } from '@aosell/core/theme';
import type { Order, SellerProfile } from '@aosell/core/types';

import { createTranslate, intlLocale, type SellerLocale, type Translate } from './i18n';

export type SellerTheme = { dark: boolean; colors: { [K in keyof typeof lightColors]: string } };

export type SetupStep = 'cookProfile' | 'restaurantProfile' | 'shopProfile' | 'business' | 'documents' | 'newListing';

/**
 * Where each app sends the seller. A missing link hides the button: the
 * seller app does not have the editors yet (step 2), the customer app does.
 */
export type SellerLinks = {
  openOrder: (orderId: string) => void;
  openSetup?: () => void;
  openSetupStep?: (step: SetupStep) => void;
  editListing?: (listingId: string) => void;
  createListing?: () => void;
};

type Workspace = {
  userId: string;
  seller: SellerProfile;
  isPublic: boolean;
  orders: Order[];
  listings: SellerListing[];
  compliance: ComplianceDocument[];
  ordersLoaded: boolean;
  listingsLoaded: boolean;
  locale: SellerLocale;
  t: Translate;
  theme: SellerTheme;
  links: SellerLinks;
  money: (cents: number) => string;
  time: (iso: string) => string;
  date: (iso: string) => string;
  act: (order: Order, action: SellerOrderAction, options?: { prepMinutes?: number; reason?: string }) => Promise<void>;
};

const WorkspaceContext = createContext<Workspace | null>(null);

type SellerUi = { theme: SellerTheme; locale: SellerLocale; t: Translate };

const UiContext = createContext<SellerUi | null>(null);

/** Theme and language only: enough for screens shown before a seller profile exists. */
export function SellerUiProvider({ theme, locale, children }: { theme: SellerTheme; locale: SellerLocale; children: ReactNode }) {
  const value = useMemo(() => ({ theme, locale, t: createTranslate(locale) }), [theme, locale]);
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useSellerUi() {
  const value = useContext(UiContext);
  if (!value) throw new Error('useSellerUi must be used within SellerUiProvider or SellerWorkspaceProvider');
  return value;
}

export function SellerWorkspaceProvider({
  userId,
  seller,
  locale,
  theme,
  links,
  children,
}: {
  userId: string;
  seller: SellerProfile;
  locale: SellerLocale;
  theme: SellerTheme;
  links: SellerLinks;
  children: ReactNode;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [compliance, setCompliance] = useState<ComplianceDocument[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [listingsLoaded, setListingsLoaded] = useState(false);

  useEffect(() => {
    setOrdersLoaded(false);
    setListingsLoaded(false);
    const stops = [
      SellerWorkspaceRepository.subscribeOrders(seller.id, (next) => {
        setOrders(next);
        setOrdersLoaded(true);
      }),
      SellerWorkspaceRepository.subscribeListings(seller.id, (next) => {
        setListings(next);
        setListingsLoaded(true);
      }),
      SellerWorkspaceRepository.subscribeCompliance(seller.id, setCompliance),
    ];
    return () => stops.forEach((stop) => stop());
  }, [seller.id]);

  const value = useMemo<Workspace>(() => {
    const intl = intlLocale(locale);
    const moneyFormat = new Intl.NumberFormat(intl, { style: 'currency', currency: 'EUR' });
    const timeFormat = new Intl.DateTimeFormat(intl, { hour: '2-digit', minute: '2-digit' });
    const dateFormat = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', year: 'numeric' });
    return {
      userId,
      seller,
      isPublic: isSellerPublic(seller),
      orders,
      listings,
      compliance,
      ordersLoaded,
      listingsLoaded,
      locale,
      t: createTranslate(locale),
      theme,
      links,
      money: (cents) => moneyFormat.format(cents / 100),
      time: (iso) => timeFormat.format(new Date(iso)),
      date: (iso) => dateFormat.format(new Date(iso)),
      act: (order, action, options) => SellerWorkspaceRepository.applyOrderAction(order, action, { ...options, actorUserId: userId }),
    };
  }, [userId, seller, orders, listings, compliance, ordersLoaded, listingsLoaded, locale, theme, links]);

  return (
    <SellerUiProvider theme={theme} locale={locale}>
      <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
    </SellerUiProvider>
  );
}

export function useSellerWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useSellerWorkspace must be used within SellerWorkspaceProvider');
  return value;
}

/** Ticks every 30 s so "ready in X min" stays current. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
