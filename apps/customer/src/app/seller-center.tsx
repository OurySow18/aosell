import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { computeDailyOrderStats } from '@/lib/orders';
import { palette } from '@/constants/theme';
import { getListingStatusLabel, getSellerTypeLabel } from '@/lib/i18n';
import { getCategoryLabel, isSellerPublic, listingNeedsFoodDetails } from '@/lib/seller-types';
import { canPublishFood, checkCompliance, complianceContextFor, orderLineLabel } from '@aosell/core/culinary';
import { isBusinessInfoComplete } from '@aosell/core/business';
import { canPublishProduct } from '@aosell/core/product';
import { formatMoney } from '@/lib/utils/format';
import { getOrderStatusLabel } from '@/lib/utils/order-status';
import { useAosell } from '@/providers/aosell-provider';
import type { Listing, Order } from '@/types/domain';

type AppTheme = ReturnType<typeof useAppTheme>;

export default function SellerCenterScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const breakpoint = useBreakpoint();
  const isWideLayout = Platform.OS === 'web' && breakpoint !== 'mobile';
  const { currentUser, currentSellerProfile, listings, orders, advanceOrderStatus, saveListing, setSellerOpen, complianceDocuments } = useAosell();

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

  const isPublic = isSellerPublic(currentSellerProfile);
  const isRejected = currentSellerProfile.verificationStatus === 'rejected';
  const sellerListings = listings.filter((listing) => listing.sellerId === currentSellerProfile.id);
  const sellerOrders = orders.filter((order) => order.sellerId === currentSellerProfile.id);
  const stats = computeDailyOrderStats(sellerOrders);

  const toProcess = sellerOrders.filter((order) => order.status === 'paid');
  const inProgress = sellerOrders.filter((order) => order.status === 'confirmed' || order.status === 'preparing');
  const outOfStock = sellerListings.filter((listing) => !listing.inventory.isUnlimited && (listing.inventory.quantity ?? 0) <= 0);

  // Setup status: documents for every seller, legal info for businesses.
  const complianceChecks = checkCompliance({ ...complianceContextFor(currentSellerProfile), documents: complianceDocuments });
  const docsMissing = complianceChecks.filter((check) => check.state === 'missing' || check.state === 'expired' || check.state === 'rejected').length;
  const docsPending = complianceChecks.some((check) => check.state === 'pendingReview');
  const docsStatus: SetupStatus = docsMissing
    ? { text: t('cookProfile.docsMissing', { count: docsMissing }), tone: 'error', needsAction: true }
    : docsPending
      ? { text: t('cookProfile.docsPending'), tone: 'warning', needsAction: false }
      : { text: t('cookProfile.docsOk'), tone: 'success', needsAction: false };
  const isBusiness = currentSellerProfile.type !== 'individual';
  const businessComplete = isBusinessInfoComplete(currentSellerProfile.business);
  const businessStatus: SetupStatus = businessComplete
    ? { text: t('business.cardComplete'), tone: 'success', needsAction: false }
    : { text: t(isBusiness ? 'business.cardIncomplete' : 'business.cardOptional'), tone: isBusiness ? 'error' : 'muted', needsAction: isBusiness };
  const isShop = currentSellerProfile.type === 'shop';

  async function handleRestock(listing: Listing) {
    // Food without a valid allergen declaration stays offline until fixed.
    const canGoLive =
      (!listingNeedsFoodDetails(listing.type, listing.categories) || (listing.food ? canPublishFood(listing.food) : false)) &&
      (listing.type !== 'product' || canPublishProduct(listing.product));
    await saveListing({
      id: listing.id,
      title: listing.title,
      slug: listing.slug,
      description: listing.description,
      amountCents: listing.price.amountCents,
      type: listing.type,
      deliveryMode: listing.deliveryMode,
      city: listing.city,
      countryCode: listing.countryCode,
      status: isPublic && canGoLive ? 'active' : listing.status,
      tags: listing.tags,
      categories: listing.categories,
      hasVideo: Boolean(listing.linkedVideoUrl),
      dishSelection: listing.dishId ? { kind: 'existing', dishId: listing.dishId } : { kind: 'none' },
      condimentInputs: listing.condiments.map((entry) => entry.nameSnapshot),
      food: listing.food,
      options: listing.options,
      availability: listing.availability,
      product: listing.product,
    });
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.colors.background }}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.roundButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SymbolView tintColor={theme.colors.text} size={20} name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={[styles.headerEyebrow, { color: theme.colors.textMuted }]}>
              {isPublic
                ? t('sellerCenterScreen.eyebrowDated', { date: new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date()) })
                : t('sellerCenterScreen.eyebrowTyped', { type: getSellerTypeLabel(currentSellerProfile.type) })}
            </Text>
            <Text style={[styles.headerTitle, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
              {currentSellerProfile.brandName}
            </Text>
          </View>
          {!isPublic ? (
            <StatusPill rejected={isRejected} theme={theme} t={t} />
          ) : (
          <View style={styles.openToggle}>
            <Text
              style={[
                styles.openLabel,
                { color: currentSellerProfile.isOpen ? theme.colors.success : theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily },
              ]}>
              {currentSellerProfile.isOpen ? t('sellerCenterScreen.open') : t('sellerCenterScreen.closed')}
            </Text>
            <Switch
              onValueChange={(value) => void setSellerOpen(value)}
              thumbColor="#FFFFFF"
              trackColor={{ false: theme.colors.borderStrong, true: theme.colors.success }}
              value={Boolean(currentSellerProfile.isOpen)}
            />
          </View>
          )}
        </View>
      </SafeAreaView>

      <View style={isWideLayout ? styles.bodyRow : styles.bodyRowMobile}>
        {isWideLayout ? (
          <View style={[styles.sidebar, { borderRightColor: theme.colors.border }]}>
            <SidebarItem active label={t('sellerCenterScreen.navDashboard')} theme={theme} t={t} />
            <SidebarItem label={t('sellerCenterScreen.navOrders')} badge={toProcess.length + inProgress.length} theme={theme} t={t} />
            <SidebarItem label={t('sellerCenterScreen.navMenu')} theme={theme} t={t} />
            <SidebarItem label={t('sellerCenterScreen.navReviews')} comingSoon theme={theme} t={t} />
            <SidebarItem label={t('sellerCenterScreen.navPayments')} comingSoon theme={theme} t={t} />
            <SidebarItem label={t('sellerCenterScreen.navSettings')} comingSoon theme={theme} t={t} />
          </View>
        ) : null}

      <ScrollView
        style={isWideLayout ? styles.bodyMain : undefined}
        contentContainerStyle={
          isWideLayout
            ? { paddingHorizontal: 32, paddingVertical: 24, gap: 16, maxWidth: 900, width: '100%', alignSelf: 'center' }
            : { paddingHorizontal: 20, paddingBottom: 32 + insets.bottom, gap: 16 }
        }
        showsVerticalScrollIndicator={false}>
        {!isShop ? (
          <SetupCard
            href="/cook-profile"
            icon={{ ios: 'frying.pan', android: 'skillet', web: 'skillet' }}
            title={t('cookProfile.cookCardTitle')}
            body={t('cookProfile.cookCardBody')}
            status={currentSellerProfile.cook ? docsStatus : { ...docsStatus, needsAction: true }}
            cta={t('cookProfile.cookCardCta')}
            theme={theme}
          />
        ) : null}
        {currentSellerProfile.type === 'restaurant' ? (
          <SetupCard
            href="/restaurant-profile"
            icon={{ ios: 'fork.knife', android: 'restaurant', web: 'restaurant' }}
            title={t('restaurant.cardTitle')}
            body={t('restaurant.cardBody')}
            status={
              currentSellerProfile.restaurant
                ? { text: t('restaurant.cardDone'), tone: 'success', needsAction: false }
                : { text: t('restaurant.cardTodo'), tone: 'warning', needsAction: true }
            }
            cta={t('cookProfile.cookCardCta')}
            theme={theme}
          />
        ) : null}
        {isShop ? (
          <SetupCard
            href="/shop-profile"
            icon={{ ios: 'storefront', android: 'storefront', web: 'storefront' }}
            title={t('shop.cardTitle')}
            body={t('shop.cardBody')}
            status={
              currentSellerProfile.shop
                ? { text: t('restaurant.cardDone'), tone: 'success', needsAction: false }
                : { text: t('restaurant.cardTodo'), tone: 'warning', needsAction: true }
            }
            cta={t('cookProfile.cookCardCta')}
            theme={theme}
          />
        ) : null}
        <SetupCard
          href="/business-info"
          icon={{ ios: 'building.2', android: 'domain', web: 'domain' }}
          title={t('business.cardTitle')}
          body={t(isShop ? 'business.cardBodyShop' : 'business.cardBody')}
          status={isShop && businessComplete ? docsStatus : businessStatus}
          cta={t('cookProfile.cookCardCta')}
          theme={theme}
        />

        {!isPublic ? (
          <>
            {isRejected ? (
              <ReviewBanner theme={theme} t={t} />
            ) : (
              <PendingPanel
                listingCount={sellerListings.length}
                hasPhoto={Boolean(currentSellerProfile.logoUrl || currentSellerProfile.coverImageUrl)}
                businessInfo={isBusiness ? businessComplete : undefined}
                documentsSent={docsMissing === 0}
                documentsHref={isShop ? '/business-info' : '/cook-profile'}
                theme={theme}
                t={t}
              />
            )}

            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                {t('sellerCenterScreen.draftsTitle')}
              </Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/listing/edit/new')} style={styles.addLink}>
                <Text style={[styles.linkText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                  {t('sellerCenterScreen.addListing')}
                </Text>
              </Pressable>
            </View>
            {sellerListings.map((listing) => (
              <DraftRow key={listing.id} listing={listing} theme={theme} />
            ))}
            {!sellerListings.length ? (
              <Text style={[styles.emptyHint, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.noDraftsYet')}</Text>
            ) : null}

            <View style={[styles.lockNote, { borderColor: theme.colors.borderStrong, borderRadius: theme.radii.lg }]}>
              <SymbolView tintColor={theme.colors.textMuted} size={18} name={{ ios: 'lock', android: 'lock', web: 'lock' }} />
              <Text style={[styles.lockNoteText, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.lockedNote')}</Text>
            </View>
          </>
        ) : (
          <>
        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.ordersToday')}</Text>
            <Text style={[styles.statValue, { color: theme.colors.text, fontFamily: theme.typography.display.fontFamily }]}>{stats.count}</Text>
            {stats.deltaPct !== null ? (
              <Text style={[styles.statDelta, { color: stats.deltaPct >= 0 ? theme.colors.success : theme.colors.error }]}>
                {stats.deltaPct >= 0 ? '+' : ''}
                {stats.deltaPct}% {t('sellerCenterScreen.vsLastWeek')}
              </Text>
            ) : null}
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.revenueToday')}</Text>
            <Text style={[styles.statValue, { color: theme.colors.text, fontFamily: theme.typography.display.fontFamily }]}>
              {formatMoney({ amountCents: stats.revenueCents, currency: 'EUR' })}
            </Text>
            <Text style={[styles.statDelta, { color: theme.colors.textMuted }]}>
              {t('sellerCenterScreen.avgBasket', { amount: formatMoney({ amountCents: stats.avgBasketCents, currency: 'EUR' }) })}
            </Text>
          </View>
        </View>

        {/* To process */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
            {t('sellerCenterScreen.toProcess')}
          </Text>
          <Text style={[styles.sectionCount, { color: theme.colors.textMuted }]}>
            {t('sellerCenterScreen.allCount', { count: toProcess.length + inProgress.length })}
          </Text>
        </View>

        {toProcess.map((order) => (
          <NewOrderCard
            key={order.id}
            onAccept={() => void advanceOrderStatus(order.id, 'confirmed')}
            onReject={() => void advanceOrderStatus(order.id, 'canceled')}
            order={order}
            theme={theme}
            t={t}
          />
        ))}
        {inProgress.map((order) => (
          <InProgressOrderCard key={order.id} order={order} theme={theme} />
        ))}
        {!toProcess.length && !inProgress.length ? (
          <Text style={[styles.emptyHint, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.nothingToProcess')}</Text>
        ) : null}

        {/* Out of stock */}
        {outOfStock.length ? (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                {t('sellerCenterScreen.outOfStock')}
              </Text>
              <View style={[styles.errorBadge, { backgroundColor: theme.colors.errorTint }]}>
                <Text style={[styles.errorBadgeText, { color: theme.colors.error, fontFamily: theme.typography.micro.fontFamily }]}>
                  {t('sellerCenterScreen.productsCount', { count: outOfStock.length })}
                </Text>
              </View>
            </View>
            {outOfStock.map((listing) => (
              <View key={listing.id} style={[styles.stockRow, { borderColor: theme.colors.border }]}>
                <View style={[styles.stockThumb, { backgroundColor: theme.colors.surfaceMuted }]} />
                <View style={styles.stockCopy}>
                  <Text style={[styles.infoRowPrimary, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={1}>
                    {listing.title}
                  </Text>
                  <Text style={[styles.infoRowSecondary, { color: theme.colors.textMuted }]}>{formatMoney(listing.price)}</Text>
                </View>
                <Switch onValueChange={() => void handleRestock(listing)} thumbColor="#FFFFFF" trackColor={{ false: theme.colors.borderStrong, true: theme.colors.success }} value={false} />
              </View>
            ))}
          </>
        ) : null}

        {/* Listings */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
            {t('sellerCenterScreen.listings')}
          </Text>
          <Pressable onPress={() => router.push('/listing/edit/new')}>
            <Text style={[styles.linkText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
              {t('common.createListing')}
            </Text>
          </Pressable>
        </View>
        {sellerListings.map((listing) => (
          <Pressable
            key={listing.id}
            onPress={() => router.push(`/listing/edit/${listing.id}`)}
            style={[styles.listingRow, { borderColor: theme.colors.border }]}>
            <Text style={[styles.infoRowPrimary, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily, flex: 1 }]} numberOfLines={1}>
              {listing.title}
            </Text>
            <Text style={[styles.infoRowSecondary, { color: theme.colors.textMuted }]}>{formatMoney(listing.price)}</Text>
          </Pressable>
        ))}
          </>
        )}
      </ScrollView>
      </View>
    </View>
  );
}

function SidebarItem({
  label,
  active,
  badge,
  comingSoon,
  theme,
  t,
}: {
  label: string;
  active?: boolean;
  badge?: number;
  comingSoon?: boolean;
  theme: AppTheme;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  return (
    <Pressable
      disabled={comingSoon}
      style={[
        styles.sidebarItem,
        { borderRadius: theme.radii.lg },
        active ? { backgroundColor: theme.colors.surfaceMuted } : null,
      ]}>
      <Text
        style={[
          styles.sidebarItemLabel,
          {
            color: comingSoon ? theme.colors.textMuted : theme.colors.text,
            fontFamily: active ? theme.typography.label.fontFamily : theme.typography.body.fontFamily,
          },
        ]}>
        {label}
      </Text>
      {badge ? (
        <View style={[styles.sidebarBadge, { backgroundColor: theme.colors.accent }]}>
          <Text style={[styles.sidebarBadgeText, { color: theme.colors.onAccent, fontFamily: theme.typography.micro.fontFamily }]}>{badge}</Text>
        </View>
      ) : null}
      {comingSoon ? (
        <Text style={[styles.sidebarComingSoon, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.comingSoon')}</Text>
      ) : null}
    </Pressable>
  );
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Restaurants/shops need this many listings ready before opening. */
const LISTINGS_BEFORE_OPENING = 5;

function StatusPill({ rejected, theme, t }: { rejected: boolean; theme: AppTheme; t: Translate }) {
  const colors = rejected
    ? { bg: theme.colors.errorTint, fg: theme.colors.error }
    : { bg: theme.colors.accentTint, fg: theme.dark ? theme.colors.accent : theme.colors.warning };
  return (
    <View style={[styles.statusPill, { backgroundColor: colors.bg }]}>
      <SymbolView
        tintColor={colors.fg}
        size={13}
        name={rejected ? { ios: 'xmark.octagon', android: 'block', web: 'block' } : { ios: 'clock', android: 'schedule', web: 'schedule' }}
      />
      <Text style={[styles.statusPillText, { color: colors.fg, fontFamily: theme.typography.label.fontFamily }]}>
        {t(rejected ? 'sellerCenterScreen.statusRejected' : 'sellerCenterScreen.statusPending')}
      </Text>
    </View>
  );
}

function PendingPanel({
  listingCount,
  hasPhoto,
  businessInfo,
  documentsSent,
  documentsHref,
  theme,
  t,
}: {
  listingCount: number;
  hasPhoto: boolean;
  /** Undefined when legal info is optional (home cooks). */
  businessInfo?: boolean;
  documentsSent: boolean;
  documentsHref: '/business-info' | '/cook-profile';
  theme: AppTheme;
  t: Translate;
}) {
  // The one dark block of the screen in light mode; a surface in dark mode,
  // where an ink background would disappear.
  const panel = theme.dark
    ? { bg: theme.colors.surface, text: theme.colors.text, muted: theme.colors.textMuted, track: theme.colors.surfaceMuted, border: theme.colors.border }
    : { bg: palette.ink, text: '#FFFFFF', muted: '#C9CEDA', track: 'rgba(255,255,255,0.15)', border: palette.ink };
  const listingsReady = Math.min(listingCount, LISTINGS_BEFORE_OPENING);
  const items: { done: boolean; title: string; sub: string; href?: '/listing/edit/new' | '/business-info' | '/cook-profile' }[] = [
    { done: true, title: t('sellerCenterScreen.checklistInfo'), sub: t('sellerCenterScreen.checklistInfoSub') },
    ...(businessInfo === undefined
      ? []
      : [{ done: businessInfo, title: t('business.checklistTitle'), sub: t('business.checklistSub'), href: '/business-info' as const }]),
    { done: documentsSent, title: t('sellerCenterScreen.checklistDocuments'), sub: t('sellerCenterScreen.checklistDocumentsSub'), href: documentsHref },
    { done: hasPhoto, title: t('sellerCenterScreen.checklistPhoto'), sub: t('sellerCenterScreen.checklistPhotoSub') },
    {
      done: listingCount >= LISTINGS_BEFORE_OPENING,
      title: t('sellerCenterScreen.checklistListings', { count: LISTINGS_BEFORE_OPENING }),
      sub: t('sellerCenterScreen.checklistListingsSub', { done: listingsReady, count: LISTINGS_BEFORE_OPENING }),
      href: '/listing/edit/new',
    },
  ];
  const doneCount = items.filter((item) => item.done).length;

  return (
    <>
      <View style={[styles.pendingPanel, { backgroundColor: panel.bg, borderColor: panel.border, borderRadius: theme.radii.sheet }]}>
        <Text style={[styles.pendingOverline, { color: theme.colors.accent, fontFamily: theme.typography.label.fontFamily }]}>
          {t('sellerCenterScreen.beforeOpening')}
        </Text>
        <Text style={[styles.pendingTitle, { color: panel.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {t('sellerCenterScreen.reviewPendingTitle')}
        </Text>
        <Text style={[styles.pendingBody, { color: panel.muted }]}>{t('sellerCenterScreen.reviewPendingDescription')}</Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: items.length, now: doneCount }}
          style={[styles.pendingTrack, { backgroundColor: panel.track }]}>
          <View style={[styles.pendingFill, { width: `${(doneCount / items.length) * 100}%`, backgroundColor: theme.colors.accent }]} />
        </View>
        <Text style={[styles.pendingProgress, { color: panel.muted, fontFamily: theme.typography.label.fontFamily }]}>
          {t('sellerCenterScreen.progressLabel', { done: doneCount, total: items.length })}
        </Text>
      </View>

      <View style={[styles.checklist, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.sheet }]}>
        {items.map((item, index) => {
          const row = (
            <>
              <View
                style={[
                  styles.checkDot,
                  item.done
                    ? { backgroundColor: theme.colors.success, borderColor: theme.colors.success }
                    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong },
                ]}>
                {item.done ? <SymbolView tintColor="#FFFFFF" size={14} name={{ ios: 'checkmark', android: 'check', web: 'check' }} /> : null}
              </View>
              <View style={styles.checkCopy}>
                <Text style={[styles.checkTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{item.title}</Text>
                <Text style={[styles.checkSub, { color: theme.colors.textMuted }]}>{item.sub}</Text>
              </View>
              {item.href ? (
                <SymbolView tintColor={theme.colors.textMuted} size={16} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} />
              ) : null}
            </>
          );
          const rowStyle = [styles.checkRow, index < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.colors.surfaceMuted }];
          return item.href ? (
            <Pressable key={item.title} accessibilityRole="link" onPress={() => router.push(item.href!)} style={rowStyle}>
              {row}
            </Pressable>
          ) : (
            <View key={item.title} style={rowStyle}>
              {row}
            </View>
          );
        })}
      </View>
    </>
  );
}

function DraftRow({ listing, theme }: { listing: Listing; theme: AppTheme }) {
  const category = listing.categories[0];
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/listing/edit/${listing.id}`)}
      style={[styles.draftRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
      <View style={[styles.draftThumb, { backgroundColor: listing.type === 'meal' ? theme.colors.accentTint : theme.colors.warningTint, borderRadius: theme.radii.lg }]}>
        <SymbolView
          tintColor={theme.colors.text}
          size={22}
          name={listing.type === 'meal' ? { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' } : { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' }}
        />
      </View>
      <View style={styles.draftCopy}>
        <Text style={[styles.infoRowPrimary, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={1}>
          {listing.title}
        </Text>
        <Text style={[styles.infoRowSecondary, { color: theme.colors.textMuted }]} numberOfLines={1}>
          {category ? `${getCategoryLabel(category)} · ` : ''}
          {formatMoney(listing.price)}
        </Text>
      </View>
      <View style={[styles.draftBadge, { backgroundColor: theme.colors.surfaceMuted }]}>
        <Text style={[styles.draftBadgeText, { color: theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily }]}>
          {getListingStatusLabel(listing.status)}
        </Text>
      </View>
    </Pressable>
  );
}

type SetupStatus = { text: string; tone: 'error' | 'warning' | 'success' | 'muted'; needsAction: boolean };

/** A setup step in the seller center: profile, legal info, documents. */
function SetupCard({
  href,
  icon,
  title,
  body,
  status,
  cta,
  theme,
}: {
  href: '/cook-profile' | '/restaurant-profile' | '/shop-profile' | '/business-info';
  icon: ComponentProps<typeof SymbolView>['name'];
  title: string;
  body: string;
  status: SetupStatus;
  cta: string;
  theme: AppTheme;
}) {
  const statusColor = { error: theme.colors.error, warning: theme.colors.warning, success: theme.colors.success, muted: theme.colors.textMuted }[status.tone];
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={[styles.reviewBanner, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, borderRadius: theme.radii.lg }]}>
      <SymbolView tintColor={theme.colors.text} size={22} name={icon} />
      <View style={styles.reviewBannerCopy}>
        <Text style={[styles.reviewBannerTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{title}</Text>
        <Text style={[styles.reviewBannerBody, { color: theme.colors.textMuted }]}>{body}</Text>
        <Text style={[styles.reviewBannerBody, { color: statusColor, fontFamily: theme.typography.label.fontFamily }]}>{status.text}</Text>
      </View>
      {status.needsAction ? (
        <Text style={[styles.linkText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily, textDecorationLine: 'underline' }]}>{cta}</Text>
      ) : null}
    </Pressable>
  );
}

function ReviewBanner({ theme, t }: { theme: AppTheme; t: Translate }) {
  return (
    <View style={[styles.reviewBanner, { borderColor: theme.colors.error, backgroundColor: theme.colors.surface, borderRadius: theme.radii.lg }]}>
      <SymbolView tintColor={theme.colors.error} size={22} name={{ ios: 'xmark.octagon', android: 'block', web: 'block' }} />
      <View style={styles.reviewBannerCopy}>
        <Text style={[styles.reviewBannerTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {t('sellerCenterScreen.reviewRejectedTitle')}
        </Text>
        <Text style={[styles.reviewBannerBody, { color: theme.colors.textMuted }]}>{t('sellerCenterScreen.reviewRejectedDescription')}</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push('/support')}>
          <Text style={[styles.linkText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily, textDecorationLine: 'underline' }]}>
            {t('sellerCenterScreen.contactSupport')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function NewOrderCard({
  order,
  onAccept,
  onReject,
  theme,
  t,
}: {
  order: Order;
  onAccept: () => void;
  onReject: () => void;
  theme: AppTheme;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const summary = order.items.map(orderLineLabel).join(' · ');

  return (
    <View style={[styles.orderCard, { borderColor: theme.colors.text, backgroundColor: theme.colors.surface, borderRadius: theme.radii.lg }]}>
      <View style={styles.orderCardHeader}>
        <Text style={[styles.orderId, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>#{order.id.slice(0, 7)}</Text>
        <View style={[styles.newBadge, { backgroundColor: theme.colors.accent }]}>
          <Text style={[styles.newBadgeText, { color: theme.colors.onAccent, fontFamily: theme.typography.micro.fontFamily }]}>
            {t('sellerCenterScreen.newOrder')}
          </Text>
        </View>
      </View>
      <Text style={[styles.orderSummary, { color: theme.colors.text }]} numberOfLines={2}>
        {summary} · {formatMoney(order.total)}
      </Text>
      <View style={styles.orderActions}>
        <Pressable onPress={onReject} style={[styles.rejectButton, { borderColor: theme.colors.borderStrong }]}>
          <Text style={[styles.rejectButtonText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerCenterScreen.reject')}
          </Text>
        </Pressable>
        <Pressable onPress={onAccept} style={[styles.acceptButton, { backgroundColor: theme.colors.accent }]}>
          <Text style={[styles.acceptButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerCenterScreen.accept')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function InProgressOrderCard({ order, theme }: { order: Order; theme: AppTheme }) {
  const summary = order.items.map(orderLineLabel).join(' · ');

  return (
    <Pressable
      onPress={() => router.push(`/orders/${order.id}`)}
      style={[styles.orderCard, styles.inProgressCard, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, borderRadius: theme.radii.lg }]}>
      <View style={styles.orderCardHeader}>
        <Text style={[styles.orderId, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>#{order.id.slice(0, 7)}</Text>
        <View style={[styles.alertBadge, { backgroundColor: theme.colors.warningTint }]}>
          <Text style={[styles.alertBadgeText, { color: theme.colors.warning, fontFamily: theme.typography.micro.fontFamily }]}>
            {getOrderStatusLabel(order.status)}
          </Text>
        </View>
      </View>
      <Text style={[styles.orderSummary, { color: theme.colors.text }]} numberOfLines={1}>
        {summary}
      </Text>
      <SymbolView tintColor={theme.colors.textMuted} size={16} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  reviewBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 1.5, padding: 16 },
  reviewBannerCopy: { flex: 1, gap: 4 },
  reviewBannerTitle: { fontSize: 15, lineHeight: 20 },
  reviewBannerBody: { fontSize: 13, lineHeight: 18 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 10, borderRadius: 999 },
  statusPillText: { fontSize: 12 },
  pendingPanel: { padding: 18, gap: 8, borderWidth: 1 },
  pendingOverline: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  pendingTitle: { fontSize: 18, lineHeight: 24 },
  pendingBody: { fontSize: 13, lineHeight: 19 },
  pendingTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 6 },
  pendingFill: { height: '100%', borderRadius: 4 },
  pendingProgress: { fontSize: 12 },
  checklist: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 44 },
  checkDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  checkCopy: { flex: 1, gap: 2 },
  checkTitle: { fontSize: 15, lineHeight: 20 },
  checkSub: { fontSize: 12, lineHeight: 16 },
  addLink: { minHeight: 44, justifyContent: 'center' },
  draftRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderWidth: 1 },
  draftThumb: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  draftCopy: { flex: 1, gap: 4, minWidth: 0 },
  draftBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  draftBadgeText: { fontSize: 11 },
  lockNote: { flexDirection: 'row', gap: 10, padding: 14, borderWidth: 1, borderStyle: 'dashed' },
  lockNoteText: { flex: 1, fontSize: 13, lineHeight: 18 },
  root: { flex: 1 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  notFoundTitle: { fontSize: 17, lineHeight: 24 },
  notFoundBody: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  notFoundButton: { marginTop: 12, minHeight: 50, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  notFoundButtonText: { fontSize: 15, lineHeight: 20 },

  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12 },
  roundButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, gap: 1 },
  headerEyebrow: { fontSize: 13, lineHeight: 18 },
  headerTitle: { fontSize: 22, lineHeight: 28 },
  openToggle: { alignItems: 'center', gap: 4 },
  openLabel: { fontSize: 11, lineHeight: 14 },

  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, borderWidth: 1, padding: 16, gap: 2 },
  statLabel: { fontSize: 12, lineHeight: 16 },
  statValue: { fontSize: 24, lineHeight: 30, marginTop: 2 },
  statDelta: { fontSize: 11, lineHeight: 14, marginTop: 2 },

  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  sectionTitle: { fontSize: 17, lineHeight: 24 },
  sectionCount: { fontSize: 13, lineHeight: 18 },
  linkText: { fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' },
  emptyHint: { fontSize: 13, lineHeight: 18 },

  orderCard: { borderWidth: 1.5, padding: 14, gap: 8 },
  inProgressCard: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  orderCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderId: { fontSize: 14, lineHeight: 18 },
  newBadge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  newBadgeText: { fontSize: 11, lineHeight: 14 },
  alertBadge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  alertBadgeText: { fontSize: 11, lineHeight: 14 },
  orderSummary: { fontSize: 14, lineHeight: 20, flex: 1 },
  orderActions: { flexDirection: 'row', gap: 10 },
  rejectButton: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  rejectButtonText: { fontSize: 14, lineHeight: 18 },
  acceptButton: { flex: 2, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  acceptButtonText: { fontSize: 14, lineHeight: 18 },

  errorBadge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  errorBadgeText: { fontSize: 11, lineHeight: 14 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  stockThumb: { width: 40, height: 40, borderRadius: 10 },
  stockCopy: { flex: 1, gap: 1 },
  infoRowPrimary: { fontSize: 14, lineHeight: 18 },
  infoRowSecondary: { fontSize: 12, lineHeight: 16 },

  listingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },

  bodyRowMobile: { flex: 1 },
  bodyRow: { flex: 1, flexDirection: 'row' },
  bodyMain: { flex: 1 },
  sidebar: { width: 240, paddingHorizontal: 12, paddingTop: 20, gap: 2, borderRightWidth: 1 },
  sidebarItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  sidebarItemLabel: { flex: 1, fontSize: 14, lineHeight: 20 },
  sidebarBadge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  sidebarBadgeText: { fontSize: 11, lineHeight: 14 },
  sidebarComingSoon: { fontSize: 10, lineHeight: 13 },
});
