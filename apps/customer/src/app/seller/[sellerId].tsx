import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { sellerOffersPickup } from '@aosell/core/fulfilment';
import { CART_DELIVERY_FEE_CENTS, cartLineKey } from '@/lib/cart';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { onPhoto } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { WEEKDAY_LABELS, groupIntoSections, orderLineLabel } from '@aosell/core/culinary';
import { weeklyRemaining } from '@aosell/core/weekly-portions';
import { listingOrdering } from '@aosell/core/preorder';
import { CookInfoPanel } from '@/components/food/cook-info-panel';
import { SellerLegalFooter } from '@/components/legal/seller-legal-footer';
import { ImpressumPanel, RestaurantInfoPanel, ShopInfoPanel } from '@/components/food/restaurant-info-panel';
import { basePriceText } from '@/lib/listing-price';
import { getCategoryLabel, SELLER_TYPE_RULES } from '@/lib/seller-types';
import { getCuisineLabel, getI18nLocale } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils/format';
import { getPrimaryListingImage } from '@/lib/utils/listing-media';
import { useAosell } from '@/providers/aosell-provider';
import { useDialog } from '@/providers/dialog-provider';
import type { Listing, SellerType } from '@/types/domain';
import { KeyboardAvoider, keyboardScrollProps } from '@aosell/core/keyboard';

type AppTheme = ReturnType<typeof useAppTheme>;

const CART_BAR_HEIGHT = 56;
const CART_BAR_BOTTOM = 96;

export default function SellerProfileScreen() {
  const params = useLocalSearchParams<{ sellerId?: string | string[] }>();
  const sellerId = Array.isArray(params.sellerId) ? params.sellerId[0] : params.sellerId ?? '';
  const theme = useAppTheme();
  const { t } = useLocale();
  const dialog = useDialog();
  const insets = useSafeAreaInsets();
  const breakpoint = useBreakpoint();
  const isDesktop = Platform.OS === 'web' && breakpoint === 'desktop';
  const { getSellerById, listings, cart, addToCart, updateCartQuantity, currentSellerProfile } = useAosell();
  const seller = getSellerById(sellerId);

  const [isFavorite, setIsFavorite] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState(0);

  if (!seller) {
    return (
      <SafeAreaView style={[styles.notFound, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.notFoundTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {t('sellerProfileScreen.notFoundTitle')}
        </Text>
        <Text style={[styles.notFoundBody, { color: theme.colors.textMuted }]}>{t('sellerProfileScreen.notFoundDescription')}</Text>
      </SafeAreaView>
    );
  }

  const sellerListings = listings.filter((listing) => listing.sellerId === seller.id && listing.status === 'active');
  // The owner sees their own shop as customers do, plus the actions to fill it.
  const isOwner = currentSellerProfile?.id === seller.id;
  const hiddenCount = isOwner ? listings.filter((listing) => listing.sellerId === seller.id && listing.status !== 'active').length : 0;
  const ownerPanel = isOwner ? <OwnerPanel sellerType={seller.type} hiddenCount={hiddenCount} isEmpty={!sellerListings.length} theme={theme} t={t} /> : null;
  const emptyMenu =
    !isOwner && !sellerListings.length ? (
      <Text style={[styles.emptyMenu, { color: theme.colors.textMuted }]}>{t('sellerProfileScreen.emptyMenu')}</Text>
    ) : null;
  // Menu sections: the restaurant's own order, then the default order of its
  // seller type (starters → mains → sides → desserts → drinks…).
  const sections = groupIntoSections(sellerListings, seller.restaurant?.sectionOrder ?? seller.shop?.sectionOrder ?? [], SELLER_TYPE_RULES[seller.type].categories);
  const categories = sections.map((section) => section.key).filter((key) => key !== 'other');
  const tabs = [t('sellerProfileScreen.tabPopular'), ...categories];
  const tabLabel = (index: number) => (index === 0 ? tabs[0] : getCategoryLabel(tabs[index]));

  const tabbedListings =
    activeTab === 0
      ? sellerListings.filter((listing) => listing.isFeatured).length
        ? sellerListings.filter((listing) => listing.isFeatured)
        : sellerListings
      : sellerListings.filter((listing) => listing.categories.includes(tabs[activeTab]));

  const visibleListings = searchQuery.trim()
    ? tabbedListings.filter((listing) => listing.title.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : tabbedListings;

  const cuisineLabel = seller.cuisineSpecialties[0] ? getCuisineLabel(seller.cuisineSpecialties[0]) : undefined;
  const cartBelongsHere = cart && cart.sellerId === seller.id && cart.items.length > 0;
  const cartItemCount = cartBelongsHere ? cart.items.reduce((total, item) => total + item.quantity, 0) : 0;

  async function handleAdd(listing: Listing) {
    // Dishes with options (side, size…) and products with variants are chosen on their page.
    if (listing.options?.length || listing.product?.variants.length) {
      router.push(`/listing/${listing.id}`);
      return;
    }
    const result = await addToCart(listing.id);
    if (result.requiresAuth) {
      router.push({ pathname: '/auth', params: { mode: 'signup', role: 'buyer' } });
      return;
    }
    if (result.requiresReplace) {
      dialog.show(t('listingDetail.replaceCartTitle'), t('listingDetail.replaceCartDescription'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.replace'), style: 'destructive', onPress: () => void addToCart(listing.id, true) },
      ]);
    }
  }

  if (isDesktop) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
        <KeyboardAvoider>
        <ScrollView {...keyboardScrollProps} contentContainerStyle={styles.desktopScroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.desktopBanner, { backgroundColor: theme.colors.accentTint, borderRadius: theme.radii.xl }]}>
            {seller.coverImageUrl ? (
              <Image contentFit="cover" source={{ uri: seller.coverImageUrl }} style={StyleSheet.absoluteFillObject} transition={200} />
            ) : null}
            <View style={styles.desktopBannerButtons}>
              <RoundButton icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} onPress={() => router.back()} theme={theme} />
            </View>
          </View>

          <View style={styles.desktopHeaderRow}>
            <View style={[styles.desktopLogo, { borderColor: theme.colors.background, backgroundColor: theme.colors.surface, borderRadius: theme.radii.xl }]}>
              {seller.logoUrl ? (
                <Image contentFit="cover" source={{ uri: seller.logoUrl }} style={StyleSheet.absoluteFillObject} />
              ) : (
                <Text style={[styles.logoInitials, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                  {seller.brandName.slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={styles.desktopHeaderCopy}>
              <Text style={[styles.sellerName, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily, marginTop: 0 }]}>
                {seller.brandName}
              </Text>
              <Text style={[styles.sellerMeta, { color: theme.colors.textMuted }]}>{[cuisineLabel, seller.city].filter(Boolean).join(' · ')}</Text>
            </View>
            <View style={[styles.openBadge, { marginTop: 0, backgroundColor: seller.isOpen ? theme.colors.successTint : theme.colors.surfaceMuted }]}>
              <Text
                style={[
                  styles.openBadgeText,
                  { color: seller.isOpen ? theme.colors.success : theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily },
                ]}>
                {seller.isOpen ? t('sellerProfileScreen.open') : t('sellerProfileScreen.closed')}
              </Text>
            </View>
          </View>

          <View style={[styles.infoBand, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, maxWidth: 420 }]}>
            <InfoCell
              value={seller.ratingAverage ? `★ ${seller.ratingAverage.toFixed(1)}` : '—'}
              label={t('sellerProfileScreen.reviewsCount', { count: seller.ratingCount ?? 0 })}
              theme={theme}
            />
            <View style={[styles.infoDivider, { backgroundColor: theme.colors.border }]} />
            <InfoCell
              value={`${seller.deliveryModes.includes('aosell') ? t('listingDetail.deliveryHandledByAosell') : t('listingDetail.deliveryHandledBySeller')}${sellerOffersPickup(seller) ? ` · ${t('listingDetail.pickupAvailable')}` : ''}`}
              label={t('sellerProfileScreen.delivery')}
              theme={theme}
            />
            <View style={[styles.infoDivider, { backgroundColor: theme.colors.border }]} />
            <InfoCell value={formatMoney({ amountCents: CART_DELIVERY_FEE_CENTS, currency: 'EUR' })} label={t('sellerProfileScreen.fees')} theme={theme} />
          </View>

          {seller.restaurant ? <RestaurantInfoPanel restaurant={seller.restaurant} /> : null}
          {seller.shop ? <ShopInfoPanel shop={seller.shop} /> : null}
          {seller.cook ? <View style={{ maxWidth: 640 }}><CookInfoPanel cook={seller.cook} showHours={seller.type !== 'individual'} /></View> : null}
          {ownerPanel ? <View style={{ maxWidth: 640, marginTop: 16 }}>{ownerPanel}</View> : null}

          <View style={styles.desktopColumns}>
            <View style={styles.desktopRail}>
              <Text style={[styles.desktopRailTitle, { color: theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily }]}>
                {t('sellerProfileScreen.menuColumnTitle')}
              </Text>
              {tabs.map((label, index) => (
                <Pressable key={label} onPress={() => setActiveTab(index)} style={styles.railItem}>
                  <Text
                    style={[
                      styles.railLabel,
                      {
                        color: activeTab === index ? theme.colors.text : theme.colors.textMuted,
                        fontFamily: activeTab === index ? theme.typography.label.fontFamily : theme.typography.body.fontFamily,
                      },
                    ]}>
                    {tabLabel(index)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.desktopMenu}>
              {visibleListings.map((listing) => (
                <MenuRow key={listing.id} listing={listing} isOwner={isOwner} onAdd={() => void handleAdd(listing)} theme={theme} t={t} />
              ))}
              {emptyMenu}
              {seller.business ? <ImpressumPanel business={seller.business} /> : null}
              <SellerLegalFooter seller={seller} />
            </View>

            <View style={[styles.desktopCartPanel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
              <Text style={[styles.desktopCartTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                {t('cart.eyebrow')}
              </Text>
              {cartBelongsHere ? (
                <>
                  <View style={styles.desktopCartItems}>
                    {cart.items.map((item) => (
                      <View key={cartLineKey(item)} style={styles.desktopCartItemRow}>
                        <Text style={[styles.desktopCartItemName, { color: theme.colors.text }]} numberOfLines={2}>
                          {orderLineLabel({ ...item, quantity: 1 }).replace(/^1× /, '')}
                        </Text>
                        <QuantityStepper
                          value={item.quantity}
                          onDecrease={() => void updateCartQuantity(cartLineKey(item), item.quantity - 1)}
                          onIncrease={() => void updateCartQuantity(cartLineKey(item), item.quantity + 1)}
                        />
                      </View>
                    ))}
                  </View>
                  <View style={[styles.desktopCartDivider, { backgroundColor: theme.colors.border }]} />
                  <View style={styles.desktopCartTotalRow}>
                    <Text style={[styles.desktopCartTotalLabel, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                      {t('common.total')}
                    </Text>
                    <Text style={[styles.desktopCartTotalValue, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
                      {formatMoney(cart.total)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => router.push('/cart')}
                    style={[styles.desktopCartCta, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }, theme.shadows.accent]}>
                    <Text style={[styles.desktopCartCtaText, { color: theme.colors.onAccent, fontFamily: theme.typography.heading.fontFamily }]}>
                      {t('sellerProfileScreen.goToCheckout')}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <Text style={[styles.desktopCartEmpty, { color: theme.colors.textMuted }]}>{t('sellerProfileScreen.emptyCart')}</Text>
              )}
            </View>
          </View>
        </ScrollView>
        </KeyboardAvoider>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoider>
      <ScrollView {...keyboardScrollProps}
        contentContainerStyle={{ paddingBottom: cartBelongsHere ? CART_BAR_BOTTOM + CART_BAR_HEIGHT + 12 : theme.spacing[6] }}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}>
        {/* Banner + sheet header */}
        <View>
          <View style={[styles.banner, { backgroundColor: theme.colors.accentTint }]}>
            {seller.coverImageUrl ? (
              <Image contentFit="cover" source={{ uri: seller.coverImageUrl }} style={StyleSheet.absoluteFillObject} transition={200} />
            ) : null}

            <View style={[styles.bannerButtons, { top: insets.top + 8 }]}>
              <RoundButton icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} onPress={() => router.back()} theme={theme} />
              <View style={styles.bannerButtonsRight}>
                <RoundButton
                  icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                  onPress={() => setIsSearchOpen((current) => !current)}
                  theme={theme}
                />
                <RoundButton
                  icon={isFavorite ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' } : { ios: 'heart', android: 'favorite_border', web: 'favorite_border' }}
                  iconColor={isFavorite ? theme.colors.secondaryStrong : undefined}
                  onPress={() => setIsFavorite((current) => !current)}
                  theme={theme}
                />
              </View>
            </View>
          </View>

          <View style={[styles.sheet, { backgroundColor: theme.colors.background }]}>
            <View style={[styles.logo, { borderColor: theme.colors.background, backgroundColor: theme.colors.surface }]}>
              {seller.logoUrl ? (
                <Image contentFit="cover" source={{ uri: seller.logoUrl }} style={StyleSheet.absoluteFillObject} />
              ) : (
                <Text style={[styles.logoInitials, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                  {seller.brandName.slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>

            <Text style={[styles.sellerName, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
              {seller.brandName}
            </Text>
            <Text style={[styles.sellerMeta, { color: theme.colors.textMuted }]}>
              {[cuisineLabel, seller.city].filter(Boolean).join(' · ')}
            </Text>

            <View
              style={[
                styles.openBadge,
                { backgroundColor: seller.isOpen ? theme.colors.successTint : theme.colors.surfaceMuted },
              ]}>
              <Text
                style={[
                  styles.openBadgeText,
                  { color: seller.isOpen ? theme.colors.success : theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily },
                ]}>
                {seller.isOpen ? t('sellerProfileScreen.open') : t('sellerProfileScreen.closed')}
              </Text>
            </View>

            <View style={[styles.infoBand, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <InfoCell
                value={seller.ratingAverage ? `★ ${seller.ratingAverage.toFixed(1)}` : '—'}
                label={t('sellerProfileScreen.reviewsCount', { count: seller.ratingCount ?? 0 })}
                theme={theme}
              />
              <View style={[styles.infoDivider, { backgroundColor: theme.colors.border }]} />
              <InfoCell
                value={`${seller.deliveryModes.includes('aosell') ? t('listingDetail.deliveryHandledByAosell') : t('listingDetail.deliveryHandledBySeller')}${sellerOffersPickup(seller) ? ` · ${t('listingDetail.pickupAvailable')}` : ''}`}
                label={t('sellerProfileScreen.delivery')}
                theme={theme}
              />
              <View style={[styles.infoDivider, { backgroundColor: theme.colors.border }]} />
              <InfoCell value={formatMoney({ amountCents: CART_DELIVERY_FEE_CENTS, currency: 'EUR' })} label={t('sellerProfileScreen.fees')} theme={theme} />
            </View>

            {seller.restaurant ? <RestaurantInfoPanel restaurant={seller.restaurant} /> : null}
            {seller.shop ? <ShopInfoPanel shop={seller.shop} /> : null}
            {seller.cook ? <CookInfoPanel cook={seller.cook} showHours={seller.type !== 'individual'} /> : null}
            {ownerPanel}

            {isSearchOpen ? (
              <View style={[styles.searchInline, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <SymbolView tintColor={theme.colors.textMuted} size={18} name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} />
                <TextInput
                  autoFocus
                  onChangeText={setSearchQuery}
                  placeholder={t('sellerProfileScreen.searchInMenu')}
                  placeholderTextColor={theme.colors.textMuted}
                  style={[styles.searchInlineInput, { color: theme.colors.text }]}
                  value={searchQuery}
                />
              </View>
            ) : null}
          </View>
        </View>

        {/* Sticky section tabs */}
        <View style={[styles.tabsRow, { backgroundColor: theme.colors.background, borderBottomColor: theme.colors.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {tabs.map((label, index) => (
              <Pressable key={label} onPress={() => setActiveTab(index)} style={styles.tabItem}>
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: activeTab === index ? theme.colors.text : theme.colors.textMuted,
                      fontFamily: activeTab === index ? theme.typography.label.fontFamily : theme.typography.caption.fontFamily,
                    },
                  ]}>
                  {tabLabel(index)}
                </Text>
                {activeTab === index ? <View style={[styles.tabUnderline, { backgroundColor: theme.colors.accent }]} /> : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Menu */}
        <View style={styles.menuList}>
          {visibleListings.map((listing) => (
            <MenuRow key={listing.id} listing={listing} isOwner={isOwner} onAdd={() => void handleAdd(listing)} theme={theme} t={t} />
          ))}
          {emptyMenu}
          {seller.business ? <ImpressumPanel business={seller.business} /> : null}
          <SellerLegalFooter seller={seller} />
        </View>
      </ScrollView>
      </KeyboardAvoider>

      {cartBelongsHere ? (
        <Pressable
          onPress={() => router.push('/cart')}
          style={[
            styles.cartBar,
            { backgroundColor: theme.colors.accent, bottom: CART_BAR_BOTTOM, borderRadius: theme.radii.xl },
            theme.shadows.accent,
          ]}>
          <View style={[styles.cartBarCount, { backgroundColor: theme.colors.text }]}>
            <Text style={[styles.cartBarCountText, { color: theme.colors.accentOnText, fontFamily: theme.typography.label.fontFamily }]}>
              {cartItemCount}
            </Text>
          </View>
          <Text style={[styles.cartBarLabel, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerProfileScreen.viewCart')}
          </Text>
          <Text style={[styles.cartBarTotal, { color: theme.colors.onAccent, fontFamily: theme.typography.heading.fontFamily }]}>
            {formatMoney(cart.total)}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function OwnerPanel({
  sellerType,
  hiddenCount,
  isEmpty,
  theme,
  t,
}: {
  sellerType: SellerType;
  hiddenCount: number;
  isEmpty: boolean;
  theme: AppTheme;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const isShop = sellerType === 'shop';
  return (
    <View
      style={[
        styles.ownerPanel,
        { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.accentTintBorder, borderRadius: theme.radii.xl },
      ]}>
      <Text style={[styles.ownerTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
        {isEmpty ? t('sellerProfileScreen.ownerEmptyTitle') : t('sellerProfileScreen.ownerTitle')}
      </Text>
      <Text style={[styles.ownerBody, { color: theme.colors.text }]}>
        {isEmpty
          ? t(isShop ? 'sellerProfileScreen.ownerEmptyBodyProduct' : 'sellerProfileScreen.ownerEmptyBody')
          : t('sellerProfileScreen.ownerBody')}
      </Text>
      {hiddenCount ? (
        <Text style={[styles.ownerHint, { color: theme.colors.textMuted }]}>{t('sellerProfileScreen.ownerHidden', { count: hiddenCount })}</Text>
      ) : null}
      <View style={styles.ownerActions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/listing/edit/new')}
          style={[styles.ownerButton, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }]}>
          <SymbolView tintColor={theme.colors.onAccent} size={16} name={{ ios: 'plus', android: 'add', web: 'add' }} />
          <Text style={[styles.ownerButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>
            {t(isShop ? 'sellerProfileScreen.ownerAddProduct' : 'sellerProfileScreen.ownerAddDish')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/seller-center')}
          style={[styles.ownerButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong, borderWidth: 1, borderRadius: theme.radii.md }]}>
          <Text style={[styles.ownerButtonText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerProfileScreen.ownerManage')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function RoundButton({
  icon,
  iconColor,
  onPress,
  theme,
}: {
  icon: ComponentProps<typeof SymbolView>['name'];
  iconColor?: string;
  onPress: () => void;
  theme: AppTheme;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.roundButton, { backgroundColor: 'rgba(255,255,255,0.95)' }]}>
      <SymbolView tintColor={iconColor ?? onPhoto.text} size={20} name={icon} />
    </Pressable>
  );
}

function InfoCell({ value, label, theme }: { value: string; label: string; theme: AppTheme }) {
  return (
    <View style={styles.infoCell}>
      <Text style={[styles.infoValue, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** "Saturday 26 December" in the app's language. */
function preorderDay(iso: string) {
  return new Date(iso).toLocaleDateString(getI18nLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
}

function MenuRow({
  listing,
  isOwner,
  onAdd,
  theme,
  t,
}: {
  listing: Listing;
  isOwner: boolean;
  onAdd: () => void;
  theme: AppTheme;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const { cart, updateCartQuantity, getSellerById } = useAosell();
  const hasOptions = Boolean(listing.options?.length || listing.product?.variants.length);
  const unitPrice = basePriceText(listing.price.amountCents, listing.product);
  const portionsLeft = weeklyRemaining(listing);
  // Now, as a pre-order (another day, or next week once this week is sold out), or not at all.
  const ordering = listingOrdering(getSellerById(listing.sellerId), listing);
  const availableNow = ordering.kind === 'now';
  const orderable = ordering.kind !== 'unavailable';
  // Lines with options are managed in the cart; only plain lines get a stepper here.
  const cartItem =
    cart?.sellerId === listing.sellerId && !hasOptions ? cart.items.find((item) => cartLineKey(item) === listing.id) : undefined;
  const image = getPrimaryListingImage(listing);
  const discountPct = listing.compareAtPrice
    ? Math.round((1 - listing.price.amountCents / listing.compareAtPrice.amountCents) * 100)
    : undefined;

  return (
    // The whole card opens the dish; the buttons inside (add, stepper, edit) keep their own action.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${listing.title}, ${formatMoney(listing.price)}`}
      accessibilityHint={t('sellerProfileScreen.openDishHint')}
      onPress={() => router.push(`/listing/${listing.id}`)}
      style={({ pressed }) => [
        styles.menuRow,
        {
          backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
        },
        !theme.outlined && theme.shadows.sm,
      ]}>
      <View style={styles.menuRowInfo}>
        <View style={styles.menuRowNameLine}>
          <Text style={[styles.menuRowName, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={1}>
            {listing.title}
          </Text>
          {discountPct && discountPct > 0 ? (
            <View style={[styles.promoBadge, { backgroundColor: theme.colors.secondary }]}>
              <Text style={[styles.promoBadgeText, { color: theme.colors.onSecondary, fontFamily: theme.typography.micro.fontFamily }]}>
                −{discountPct}%
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.menuRowDescription, { color: theme.colors.textMuted }]} numberOfLines={2}>
          {listing.description}
        </Text>
        {listing.availability?.days?.length ? (
          <Text style={[styles.menuRowDescription, { color: availableNow ? theme.colors.textMuted : theme.colors.warning, fontFamily: theme.typography.label.fontFamily }]}>
            {t('options.servedOn', { days: listing.availability.days.map((day) => WEEKDAY_LABELS[day][getI18nLocale()]).join(', ') })}
          </Text>
        ) : null}
        {portionsLeft !== undefined ? (
          <Text style={[styles.menuRowDescription, { color: portionsLeft ? theme.colors.textMuted : theme.colors.warning, fontFamily: theme.typography.label.fontFamily }]}>
            {portionsLeft ? t('listingDetail.portionsLeftThisWeek', { count: portionsLeft }) : t('listingDetail.soldOutThisWeek')}
          </Text>
        ) : null}
        {ordering.kind === 'preorder' ? (
          <Text style={[styles.menuRowDescription, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>
            {t('listingDetail.preorderFrom', { date: preorderDay(ordering.firstSlot.startsAt) })}
          </Text>
        ) : null}
        <View style={styles.menuRowPriceLine}>
          <Text
            style={[
              styles.menuRowPrice,
              { color: discountPct ? theme.colors.secondaryText : theme.colors.text, fontFamily: theme.typography.label.fontFamily },
            ]}>
            {listing.product?.variants.length ? t('product.fromPrice', { price: formatMoney(listing.price) }) : formatMoney(listing.price)}
          </Text>
          {unitPrice ? <Text style={[styles.menuRowUnitPrice, { color: theme.colors.textMuted }]}>{unitPrice}</Text> : null}
          {listing.compareAtPrice ? (
            <Text style={[styles.menuRowComparePrice, { color: theme.colors.textMuted }]}>{formatMoney(listing.compareAtPrice)}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.menuRowThumbWrap}>
        <View style={[styles.menuRowThumb, { backgroundColor: theme.colors.accentTint, borderRadius: theme.radii.md }]}>
          {image?.url ? <Image contentFit="cover" source={{ uri: image.url }} style={StyleSheet.absoluteFillObject} transition={200} /> : null}
        </View>

        {isOwner ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/listing/edit/${listing.id}`)}
            style={[styles.addPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.text }]}>
            <Text style={[styles.addPillText, { color: theme.colors.text, fontFamily: theme.typography.micro.fontFamily }]}>
              ✎ {t('sellerProfileScreen.edit')}
            </Text>
          </Pressable>
        ) : cartItem ? (
          <QuantityStepper
            variant="solid"
            style={styles.stepper}
            value={cartItem.quantity}
            onDecrease={() => void updateCartQuantity(listing.id, cartItem.quantity - 1)}
            onIncrease={() => void updateCartQuantity(listing.id, cartItem.quantity + 1)}
          />
        ) : (
          <Pressable
            disabled={!orderable}
            onPress={onAdd}
            style={[
              styles.addPill,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.text, opacity: orderable ? 1 : theme.motion.disabledOpacity },
            ]}>
            <Text style={[styles.addPillText, { color: theme.colors.text, fontFamily: theme.typography.micro.fontFamily }]}>
              {hasOptions ? t('options.choose') : `+ ${t(ordering.kind === 'preorder' ? 'listingDetail.preorder' : 'common.addToCart')}`}
            </Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  ownerPanel: { borderWidth: 1, padding: 16, gap: 8, marginTop: 16 },
  ownerTitle: { fontSize: 17, lineHeight: 22 },
  ownerBody: { fontSize: 14, lineHeight: 20 },
  ownerHint: { fontSize: 13, lineHeight: 18 },
  ownerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  ownerButton: { flexGrow: 1, flexBasis: 140, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14 },
  ownerButtonText: { fontSize: 15, lineHeight: 20 },
  emptyMenu: { fontSize: 14, lineHeight: 20, paddingVertical: 24, textAlign: 'center' },

  desktopScroll: { maxWidth: 1280, width: '100%', alignSelf: 'center', paddingHorizontal: 32, paddingTop: 24, paddingBottom: 64 },
  desktopBanner: { height: 280, overflow: 'hidden', position: 'relative' },
  desktopBannerButtons: { position: 'absolute', left: 16, top: 16 },
  desktopHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: -34, paddingLeft: 20 },
  desktopLogo: { width: 96, height: 96, borderWidth: 4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  desktopHeaderCopy: { gap: 2, flex: 1 },
  desktopColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 32, marginTop: 32 },
  desktopRail: { width: 190, gap: 4 },
  desktopRailTitle: { fontSize: 11, lineHeight: 14, textTransform: 'uppercase', letterSpacing: 0.2, marginBottom: 8 },
  railItem: { paddingVertical: 10 },
  railLabel: { fontSize: 15, lineHeight: 20 },
  desktopMenu: { flex: 1, minWidth: 0, gap: 12 },
  desktopCartPanel: { width: 340, borderWidth: 1, padding: 20, gap: 16 },
  desktopCartTitle: { fontSize: 17, lineHeight: 22 },
  desktopCartItems: { gap: 14 },
  desktopCartItemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  desktopCartItemName: { flex: 1, fontSize: 14, lineHeight: 19 },
  desktopCartDivider: { height: 1 },
  desktopCartTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  desktopCartTotalLabel: { fontSize: 17, lineHeight: 22 },
  desktopCartTotalValue: { fontSize: 22, lineHeight: 28 },
  desktopCartCta: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  desktopCartCtaText: { fontSize: 16, lineHeight: 21 },
  desktopCartEmpty: { fontSize: 14, lineHeight: 20 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  notFoundTitle: { fontSize: 17, lineHeight: 24 },
  notFoundBody: { fontSize: 13, lineHeight: 18, textAlign: 'center' },

  banner: { height: 200, overflow: 'hidden' },
  bannerButtons: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  bannerButtonsRight: { flexDirection: 'row', gap: 10 },
  roundButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },

  sheet: { marginTop: -36, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 12 },
  logo: { width: 68, height: 68, borderRadius: 34, borderWidth: 4, marginTop: -34, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logoInitials: { fontSize: 22, lineHeight: 28 },
  sellerName: { fontSize: 22, lineHeight: 28, marginTop: 10 },
  sellerMeta: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  openBadge: { alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4, marginTop: 10 },
  openBadgeText: { fontSize: 11, lineHeight: 14 },

  infoBand: { flexDirection: 'row', marginTop: 16, borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  infoCell: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 12 },
  infoValue: { fontSize: 15, lineHeight: 20 },
  infoLabel: { fontSize: 11, lineHeight: 14 },
  infoDivider: { width: 1 },

  searchInline: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, marginTop: 12,
  },
  searchInlineInput: { flex: 1, fontSize: 15 },

  tabsRow: { borderBottomWidth: 1, paddingHorizontal: 20 },
  tabsScroll: { gap: 20 },
  tabItem: { paddingVertical: 12, alignItems: 'center' },
  tabLabel: { fontSize: 15, lineHeight: 20 },
  tabUnderline: { height: 3, width: '100%', borderRadius: 2, marginTop: 8 },

  menuList: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  menuRow: { flexDirection: 'row', gap: 12, padding: 14, borderWidth: 1 },
  menuRowInfo: { flex: 1, gap: 4 },
  menuRowNameLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuRowName: { flexShrink: 1, fontSize: 15, lineHeight: 20 },
  promoBadge: { borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 },
  promoBadgeText: { fontSize: 11, lineHeight: 14 },
  menuRowDescription: { fontSize: 13, lineHeight: 18 },
  menuRowPriceLine: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  menuRowPrice: { fontSize: 15, lineHeight: 20 },
  menuRowComparePrice: { fontSize: 13, lineHeight: 18, textDecorationLine: 'line-through' },
  menuRowUnitPrice: { fontSize: 12, lineHeight: 18 },

  menuRowThumbWrap: { width: 100, alignItems: 'center' },
  menuRowThumb: { width: 100, height: 100, overflow: 'hidden' },
  addPill: { marginTop: -17, height: 34, borderRadius: 17, borderWidth: 1.5, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  addPillText: { fontSize: 12, lineHeight: 15 },
  stepper: { marginTop: -17 },

  cartBar: {
    position: 'absolute', left: 16, right: 16, height: CART_BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10,
  },
  cartBarCount: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cartBarCountText: { fontSize: 13, lineHeight: 16 },
  cartBarLabel: { flex: 1, fontSize: 15, lineHeight: 20 },
  cartBarTotal: { fontSize: 17, lineHeight: 22 },
});
