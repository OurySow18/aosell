import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { lazy, Suspense, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { CheckoutLegalNotice } from '@/components/legal/checkout-legal-notice';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { cartLineKey, resolvePromoCode } from '@/lib/cart';
import { describeOptions } from '@aosell/core/culinary';
import { fulfilmentTotals, sellerOffersPickup } from '@aosell/core/fulfilment';
import { canOrderNow, cartTiming, isWholeDaySlot, slotsByDay, validateCartSlot, type TimedCartItem } from '@aosell/core/preorder';
import type { OrderFulfilment, OrderSlot } from '@aosell/core/types';
import { getI18nLocale } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils/format';
import { getPrimaryListingImage } from '@/lib/utils/listing-media';
import { addressSchema } from '@/lib/validations/address';
import { useAosell } from '@/providers/aosell-provider';
import { KeyboardAvoider, keyboardScrollProps } from '@aosell/core/keyboard';

type AppTheme = ReturnType<typeof useAppTheme>;

const PayOrderButton = lazy(() => import('@/components/payments/pay-order-button'));

export default function CartScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const breakpoint = useBreakpoint();
  const isWideLayout = Platform.OS === 'web' && breakpoint !== 'mobile';
  const {
    currentUser,
    cart,
    addresses,
    getListingById,
    getSellerById,
    updateCartQuantity,
    applyPromoCode,
    addAddress,
    placeOrder,
  } = useAosell();

  const [selectedAddressId, setSelectedAddressId] = useState(addresses.find((item) => item.isDefault)?.id ?? addresses[0]?.id ?? '');
  const [isEditingAddress, setIsEditingAddress] = useState(!selectedAddressId);
  const [draftAddress, setDraftAddress] = useState({
    fullName: '',
    phoneNumber: '',
    line1: '',
    postalCode: '',
    city: DEFAULT_CITY,
    countryCode: DEFAULT_COUNTRY_CODE,
    instructions: '',
  });
  const [addressError, setAddressError] = useState('');
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [showPromo, setShowPromo] = useState(false);

  const [orderError, setOrderError] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [fulfilmentChoice, setFulfilmentChoice] = useState<OrderFulfilment>('delivery');
  const [wantsSlot, setWantsSlot] = useState(false);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<OrderSlot | undefined>();

  if (!cart || !cart.items.length) {
    return (
      <SafeAreaView style={[styles.emptyRoot, { backgroundColor: theme.colors.background, paddingTop: insets.top + 12 }]}>
        <Text style={[styles.emptyTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {t('cart.emptyTitle')}
        </Text>
        <Text style={[styles.emptyBody, { color: theme.colors.textMuted }]}>{t('cart.emptyDescription')}</Text>
        <Pressable
          onPress={() => router.replace('/home')}
          style={[styles.primaryButton, { backgroundColor: theme.colors.accent }, theme.shadows.accent]}>
          <Text style={[styles.primaryButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>
            {t('common.backHome')}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const seller = getSellerById(cart.sellerId);
  const selectedAddress = addresses.find((item) => item.id === selectedAddressId);
  const pickupOffered = sellerOffersPickup(seller);
  // The seller may turn pickup off while the cart is open.
  const fulfilment: OrderFulfilment = pickupOffered ? fulfilmentChoice : 'delivery';
  const isPickup = fulfilment === 'pickup';
  const totals = fulfilmentTotals(cart, fulfilment);

  // When: "as soon as possible" or a pre-order slot (packages/core/preorder.ts).
  const now = new Date();
  // The dishes count too: served on some days only, or sold out this week → pre-order.
  const timedItems: TimedCartItem[] = cart.items.flatMap((item) => {
    const listing = getListingById(item.listingId);
    return listing ? [{ listing, quantity: item.quantity }] : [];
  });
  const timing = cartTiming(seller, timedItems, now);
  const showWhen = timing.showWhen;
  const asapAllowed = timing.asapAllowed;
  const slotDays = showWhen ? slotsByDay(timing.slots) : [];
  const scheduling = showWhen && (wantsSlot || !asapAllowed);
  const chosenSlot = scheduling ? selectedSlot : undefined;
  const activeDay = slotDays.find((entry) => entry.day === selectedDay) ?? slotDays[0];
  const slotIssue = validateCartSlot(seller, timedItems, chosenSlot, now);
  const locale = getI18nLocale();
  const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const longDay = (iso: string) => new Date(iso).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const canSubmit = Boolean(selectedAddressId) && !slotIssue;

  async function handleSaveAddress() {
    const parsed = addressSchema.safeParse(draftAddress);
    if (!parsed.success) {
      setAddressError(parsed.error.issues[0]?.message ?? t('checkoutScreen.errors.invalidAddress'));
      return;
    }

    setIsSavingAddress(true);
    const address = await addAddress({ ...parsed.data, isDefault: addresses.length === 0 });
    setIsSavingAddress(false);

    if (!address) {
      setAddressError(t('checkoutScreen.errors.signInToSaveAddress'));
      return;
    }

    setSelectedAddressId(address.id);
    setIsEditingAddress(false);
    setAddressError('');
  }

  async function handleApplyPromo() {
    if (!promoInput.trim()) {
      return;
    }
    setIsApplyingPromo(true);
    const result = await applyPromoCode(promoInput.trim());
    setIsApplyingPromo(false);

    if (!result.ok) {
      setPromoError(t('cart.promoInvalid'));
      return;
    }
    setPromoError('');
    setPromoInput('');
  }

  async function handlePlaceOrder() {
    if (!selectedAddressId || slotIssue) {
      setOrderError(slotIssue ? t(`cart.slot.${slotIssue}`) : t('checkoutScreen.errors.invalidCheckout'));
      return;
    }

    setOrderError('');
    setIsPlacingOrder(true);
    const order = await placeOrder(selectedAddressId, fulfilment, chosenSlot);
    setIsPlacingOrder(false);

    if (order) {
      router.replace(`/checkout/success?orderId=${order.id}`);
    } else {
      setOrderError(t('checkoutScreen.errors.invalidCheckout'));
    }
  }

  async function handlePlaceOrderForPayment() {
    if (!selectedAddressId || slotIssue) {
      setOrderError(slotIssue ? t(`cart.slot.${slotIssue}`) : t('checkoutScreen.errors.invalidCheckout'));
      return null;
    }

    setOrderError('');
    const order = await placeOrder(selectedAddressId, fulfilment, chosenSlot);
    if (!order) {
      setOrderError(t('checkoutScreen.errors.invalidCheckout'));
    }
    return order;
  }

  // Cards: white on the page, a soft shadow (a border in dark and high-contrast themes).
  const cardStyle = [
    styles.card,
    { backgroundColor: theme.colors.surface },
    theme.outlined ? { borderWidth: 1, borderColor: theme.colors.border } : theme.shadows.sm,
  ];
  const divider = { borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: theme.colors.surfaceMuted };
  const chevron = <SymbolView tintColor={theme.colors.textDisabled} size={14} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} />;

  const itemsCard = (
    <View style={cardStyle}>
      {cart.items.map((item) => {
        const listing = getListingById(item.listingId);
        const previewUrl = item.imageUrl ?? (listing ? getPrimaryListingImage(listing)?.url : undefined);
        const lineTotal = { amountCents: item.quantity * item.unitPriceSnapshot.amountCents, currency: item.unitPriceSnapshot.currency };
        const key = cartLineKey(item);

        return (
          <View key={key} style={[styles.itemRow, divider]}>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push(`/listing/${item.listingId}`)}
              style={[styles.itemThumb, { backgroundColor: theme.colors.accentTint }]}>
              {previewUrl ? <Image contentFit="cover" source={{ uri: previewUrl }} style={StyleSheet.absoluteFillObject} transition={200} /> : null}
            </Pressable>
            <View style={styles.itemInfo}>
              <Text style={[styles.itemName, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]} numberOfLines={2}>
                {item.titleSnapshot}
              </Text>
              {item.selectedOptions?.length ? (
                <Text style={[styles.itemOptions, { color: theme.colors.textMuted }]} numberOfLines={2}>
                  {describeOptions(item.selectedOptions)}
                </Text>
              ) : null}
              <Text style={[styles.itemPrice, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                {formatMoney(lineTotal)}
              </Text>
            </View>
            <CartStepper
              quantity={item.quantity}
              onChange={(next) => void updateCartQuantity(key, next)}
              theme={theme}
              labels={{ remove: t('cart.removeItem'), decrease: t('cart.decreaseItem'), increase: t('cart.increaseItem') }}
            />
          </View>
        );
      })}
      <Pressable accessibilityRole="link" onPress={() => router.push(`/seller/${cart.sellerId}`)} style={styles.addMore}>
        <SymbolView tintColor={theme.colors.accentText} size={14} name={{ ios: 'plus', android: 'add', web: 'add' }} />
        <Text style={[styles.addMoreText, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>
          {t('cart.addMoreDishes')}
        </Text>
      </Pressable>
    </View>
  );

  const fulfilmentSwitch = pickupOffered ? (
    <View accessibilityRole="radiogroup" style={[styles.segmented, { backgroundColor: theme.colors.surfaceMuted }]}>
      {(['delivery', 'pickup'] as const).map((option) => {
        const selected = fulfilment === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => setFulfilmentChoice(option)}
            style={[styles.segment, selected && [{ backgroundColor: theme.colors.surface }, theme.shadows.sm]]}>
            <Text style={[styles.segmentText, { color: selected ? theme.colors.text : theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
              {option === 'delivery'
                ? t('cart.fulfilment.delivery')
                : `${t('cart.fulfilment.pickup')} · ${t('cart.fulfilment.free')}`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  ) : null;

  const whenCard = showWhen ? (
    <View style={cardStyle}>
      <Text style={[styles.cardTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
        {t(isPickup ? 'cart.slot.titlePickup' : 'cart.slot.titleDelivery')}
      </Text>
      {asapAllowed ? (
        <View accessibilityRole="radiogroup">
          {([false, true] as const).map((scheduled) => {
            const selected = scheduling === scheduled;
            return (
              <Pressable
                key={String(scheduled)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setWantsSlot(scheduled)}
                style={styles.radioRow}>
                <View
                  style={[
                    styles.radio,
                    selected ? { borderWidth: 7, borderColor: theme.colors.accent } : { borderWidth: 2, borderColor: theme.colors.borderStrong },
                  ]}
                />
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                    {t(scheduled ? 'cart.slot.later' : 'cart.slot.asap')}
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                    {scheduled
                      ? t(timing.byDay ? 'cart.slot.laterHintDay' : 'cart.slot.laterHintSlot')
                      : t(isPickup ? 'cart.slot.asapHintPickup' : 'cart.slot.asapHintDelivery')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.rowSub, { color: theme.colors.textMuted, paddingBottom: 8 }]}>
          {t(canOrderNow(seller, now) ? 'cart.slot.dishPreorder' : 'cart.slot.preorderOnly')}
        </Text>
      )}
      {scheduling ? (
        activeDay ? (
          <View style={styles.slotBlock}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
              {slotDays.map((entry) => {
                const selected = timing.byDay ? entry.slots[0]?.startsAt === chosenSlot?.startsAt : entry.day === activeDay.day;
                const date = new Date(`${entry.day}T12:00:00`);
                return (
                  <Pressable
                    key={entry.day}
                    accessibilityRole="button"
                    accessibilityLabel={dayLabel(entry.day)}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setSelectedDay(entry.day);
                      // Home cooks: one slot per day, picking the day picks it.
                      if (timing.byDay) setSelectedSlot(entry.slots[0]);
                    }}
                    style={[
                      styles.dayChip,
                      selected
                        ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text }
                        : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                    ]}>
                    <Text style={[styles.dayChipDow, { color: selected ? theme.colors.background : theme.colors.textMuted }]}>
                      {date.toLocaleDateString(locale, { weekday: 'short' })}
                    </Text>
                    <Text style={[styles.dayChipNum, { color: selected ? theme.colors.background : theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
                      {date.getDate()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {timing.byDay ? (
              <Text style={[styles.rowSub, { color: chosenSlot ? theme.colors.text : theme.colors.textMuted }]}>
                {chosenSlot
                  ? isWholeDaySlot(chosenSlot)
                    ? t(isPickup ? 'cart.slot.dayPickup' : 'cart.slot.dayDelivery', { day: longDay(chosenSlot.startsAt) })
                    : t(isPickup ? 'cart.slot.dayPickupBetween' : 'cart.slot.dayDeliveryBetween', {
                        day: longDay(chosenSlot.startsAt),
                        from: timeLabel(chosenSlot.startsAt),
                        until: timeLabel(chosenSlot.endsAt),
                      })
                  : t('cart.slot.chooseDay')}
              </Text>
            ) : (
              <View accessibilityRole="radiogroup" style={styles.slotGrid}>
                {activeDay.slots.map((slot) => {
                  const selected = chosenSlot?.startsAt === slot.startsAt;
                  return (
                    <Pressable
                      key={slot.startsAt}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => setSelectedSlot(slot)}
                      style={[
                        styles.slotChip,
                        selected ? { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent } : { borderColor: theme.colors.border },
                      ]}>
                      <Text style={[styles.rowSub, { color: selected ? theme.colors.onAccent : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                        {timeLabel(slot.startsAt)}–{timeLabel(slot.endsAt)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <Text style={[styles.rowSub, { color: theme.colors.error, paddingBottom: 12 }]}>{t('cart.slot.none')}</Text>
        )
      ) : null}
    </View>
  ) : null;

  const addressText = isPickup
    ? {
        label: t('cart.fulfilment.contactTitle'),
        line: selectedAddress?.fullName ?? t('cart.noAddress'),
        sub: selectedAddress?.phoneNumber,
      }
    : {
        label: t('cart.deliverTo'),
        line: selectedAddress?.line1 ?? t('cart.noAddress'),
        sub: selectedAddress ? `${selectedAddress.postalCode} ${selectedAddress.city}` : undefined,
      };

  const detailsCard = (
    <View style={cardStyle}>
      {isPickup ? (
        <View style={[styles.infoRow, divider]}>
          <IconCircle theme={theme} tinted icon={{ ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' }} />
          <View style={styles.rowCopy}>
            <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
              {t('cart.fulfilment.pickupAt', { seller: seller?.brandName ?? '', city: seller?.city ?? '' })}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>{t('cart.fulfilment.pickupAddressAfterPayment')}</Text>
          </View>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('common.modify')}
        onPress={() => setIsEditingAddress((current) => !current)}
        style={[styles.infoRow, divider]}>
        <IconCircle
          theme={theme}
          tinted={!isPickup}
          icon={isPickup ? { ios: 'person', android: 'person', web: 'person' } : { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
        />
        <View style={styles.rowCopy}>
          <Text style={[styles.rowLabel, { color: theme.colors.textMuted }]}>{addressText.label}</Text>
          <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{addressText.line}</Text>
          {addressText.sub ? <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>{addressText.sub}</Text> : null}
        </View>
        {chevron}
      </Pressable>

      {isEditingAddress ? (
        <View style={[styles.addressForm, divider]}>
          {addresses.length ? (
            <View style={styles.addressChoices}>
              {addresses.map((address) => {
                const selected = selectedAddressId === address.id;
                return (
                  <Pressable
                    key={address.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      setSelectedAddressId(address.id);
                      setIsEditingAddress(false);
                    }}
                    style={[
                      styles.addressChoice,
                      { borderColor: selected ? theme.colors.text : theme.colors.border, borderWidth: selected ? 1.5 : 1 },
                    ]}>
                    <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{address.fullName}</Text>
                    <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                      {address.line1}, {address.postalCode} {address.city}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <FormField label={t('common.fullName')} value={draftAddress.fullName} onChangeText={(value) => setDraftAddress((current) => ({ ...current, fullName: value }))} theme={theme} />
          <FormField label={t('common.phone')} value={draftAddress.phoneNumber} onChangeText={(value) => setDraftAddress((current) => ({ ...current, phoneNumber: value }))} theme={theme} />
          <FormField label={t('common.street')} value={draftAddress.line1} onChangeText={(value) => setDraftAddress((current) => ({ ...current, line1: value }))} theme={theme} />
          <View style={styles.fieldRow}>
            <View style={styles.fieldHalf}>
              <FormField label={t('common.postalCode')} value={draftAddress.postalCode} onChangeText={(value) => setDraftAddress((current) => ({ ...current, postalCode: value }))} theme={theme} />
            </View>
            <View style={styles.fieldHalf}>
              <FormField label={t('common.city')} value={draftAddress.city} onChangeText={(value) => setDraftAddress((current) => ({ ...current, city: value }))} theme={theme} />
            </View>
          </View>

          {addressError ? <Text style={[styles.errorText, { color: theme.colors.error }]}>{addressError}</Text> : null}

          <Pressable
            disabled={isSavingAddress}
            onPress={() => void handleSaveAddress()}
            style={[styles.secondaryButton, { borderColor: theme.colors.text }]}>
            {isSavingAddress ? (
              <ActivityIndicator color={theme.colors.text} />
            ) : (
              <Text style={[styles.secondaryButtonText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                {t('common.saveAddress')}
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.infoRow, divider]}>
        <IconCircle theme={theme} icon={{ ios: 'creditcard', android: 'credit_card', web: 'credit_card' }} />
        <View style={styles.rowCopy}>
          <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('cart.paymentAtOrder')}</Text>
          <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>{t('cart.paymentAtOrderHint')}</Text>
        </View>
      </View>

      {cart.promoCode ? (
        <View style={styles.infoRow}>
          <IconCircle theme={theme} success icon={{ ios: 'checkmark', android: 'check', web: 'check' }} />
          <View style={styles.rowCopy}>
            <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{cart.promoCode}</Text>
            <Text style={[styles.rowSub, { color: theme.colors.success }]}>
              {t('cart.promoApplied', {
                amount: formatMoney(cart.discount),
                label: resolvePromoCode(cart.promoCode) ? t(resolvePromoCode(cart.promoCode)!.labelKey) : '',
              })}
            </Text>
          </View>
        </View>
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showPromo }} onPress={() => setShowPromo((current) => !current)} style={styles.infoRow}>
            <IconCircle theme={theme} icon={{ ios: 'tag', android: 'sell', web: 'sell' }} />
            <View style={[styles.rowCopy, styles.rowCopyCentered]}>
              <Text style={[styles.rowTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('cart.promoAdd')}</Text>
            </View>
            {chevron}
          </Pressable>
          {showPromo ? (
            <View style={styles.promoBlock}>
              <View style={styles.promoInputRow}>
                <TextInput
                  autoCapitalize="characters"
                  autoFocus
                  onChangeText={setPromoInput}
                  onSubmitEditing={() => void handleApplyPromo()}
                  placeholder={t('cart.promoPlaceholder')}
                  placeholderTextColor={theme.colors.textMuted}
                  returnKeyType="done"
                  style={[styles.promoInput, { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}
                  value={promoInput}
                />
                <Pressable
                  disabled={isApplyingPromo || !promoInput.trim()}
                  onPress={() => void handleApplyPromo()}
                  style={[styles.promoButton, { backgroundColor: theme.colors.text, opacity: promoInput.trim() ? 1 : theme.motion.disabledOpacity }]}>
                  {isApplyingPromo ? (
                    <ActivityIndicator color={theme.colors.background} size="small" />
                  ) : (
                    <Text style={[styles.promoButtonText, { color: theme.colors.background, fontFamily: theme.typography.label.fontFamily }]}>
                      {t('cart.promoApply')}
                    </Text>
                  )}
                </Pressable>
              </View>
              {promoError ? <Text style={[styles.errorText, { color: theme.colors.error }]}>{promoError}</Text> : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );

  const deliveryAndPromoCard = (
    <>
      {fulfilmentSwitch}
      {whenCard}
      {detailsCard}
    </>
  );

  const summaryContent = (
    <>
      <View style={styles.summary}>
        <Text style={[styles.cardTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily, paddingTop: 0 }]}>
          {t('cart.summaryTitle')}
        </Text>
        <SummaryRow label={t('common.subtotal')} value={formatMoney(cart.subtotal)} theme={theme} />
        <SummaryRow
          label={isPickup ? t('cart.fulfilment.pickup') : t('common.delivery')}
          value={isPickup ? t('cart.fulfilment.free') : formatMoney(totals.deliveryFee)}
          theme={theme}
        />
        {cart.discount.amountCents > 0 ? (
          <SummaryRow label={t('cart.discount')} value={`−${formatMoney(cart.discount)}`} theme={theme} tone="success" />
        ) : null}
        <View style={[styles.rowDivider, { backgroundColor: theme.colors.border }]} />
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('common.total')}</Text>
          <Text style={[styles.totalValue, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>{formatMoney(totals.total)}</Text>
        </View>
      </View>
      <CheckoutLegalNotice seller={seller} listings={cart.items.map((item) => getListingById(item.listingId))} />
    </>
  );

  const orderButtonStyle = [
    styles.orderButton,
    { backgroundColor: theme.colors.accent, opacity: !canSubmit ? theme.motion.disabledOpacity : 1 },
    theme.shadows.accent,
  ];
  const orderButtonTextStyle = [styles.orderButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }];
  // Wording required by § 312j BGB ("zahlungspflichtig bestellen"): keep it as it is.
  const orderButtonLabel = t('cart.orderCta', { total: formatMoney(totals.total) });

  const staticOrderButtonEl = (
    <Pressable disabled={isPlacingOrder || !canSubmit} onPress={() => void handlePlaceOrder()} style={orderButtonStyle}>
      {isPlacingOrder ? <ActivityIndicator color={theme.colors.onAccent} /> : <Text style={orderButtonTextStyle}>{orderButtonLabel}</Text>}
    </Pressable>
  );

  // Real card payment: native uses the Stripe PaymentSheet, web uses Stripe.js
  // (different SDKs, same Cloud Function). Both live in pay-order-button.tsx /
  // pay-order-button.web.tsx and are lazy-loaded so the native-only SDK never
  // reaches the web bundle (see stripe-app-provider.web.tsx for why).
  const orderButtonEl = (
    <ErrorBoundary fallback={staticOrderButtonEl}>
      <Suspense fallback={staticOrderButtonEl}>
        <PayOrderButton
          disabled={!canSubmit}
          label={orderButtonLabel}
          buttonStyle={orderButtonStyle}
          textStyle={orderButtonTextStyle}
          activityColor={theme.colors.onAccent}
          onPlaceOrder={handlePlaceOrderForPayment}
          onPaid={(orderId) => router.replace(`/checkout/success?orderId=${orderId}`)}
          onError={(message) => setOrderError(message)}
        />
      </Suspense>
    </ErrorBoundary>
  );

  const headerEl = (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() => router.back()}
        style={[styles.roundButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <SymbolView tintColor={theme.colors.text} size={18} name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} />
      </Pressable>
      <View style={styles.headerCopy}>
        <Text accessibilityRole="header" style={[styles.headerTitle, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
          {t('cart.title')}
        </Text>
        {seller ? (
          <Text numberOfLines={1} style={[styles.headerSubtitle, { color: theme.colors.textMuted }]}>
            {[seller.brandName, seller.city].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
      <View style={styles.headerSpacer} />
    </View>
  );

  if (isWideLayout) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: theme.colors.background }}>
          <View style={styles.wideHeaderWrap}>{headerEl}</View>
        </SafeAreaView>
        <View style={styles.wideColumns}>
          <KeyboardAvoider>
            <ScrollView {...keyboardScrollProps} contentContainerStyle={styles.wideLeftColumn} showsVerticalScrollIndicator={false}>
              {itemsCard}
              {deliveryAndPromoCard}
            </ScrollView>
          </KeyboardAvoider>
          <View style={[styles.wideSummaryPanel, cardStyle]}>
            {summaryContent}
            {orderError ? <Text style={[styles.errorText, { color: theme.colors.error, marginBottom: 8 }]}>{orderError}</Text> : null}
            {orderButtonEl}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.colors.background }}>
        {headerEl}
      </SafeAreaView>

      <KeyboardAvoider>
        <ScrollView {...keyboardScrollProps} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {itemsCard}
          {deliveryAndPromoCard}
          {summaryContent}
        </ScrollView>
      </KeyboardAvoider>

      <View style={[styles.footer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border, paddingBottom: 12 + insets.bottom }]}>
        {orderError ? <Text style={[styles.errorText, { color: theme.colors.error, marginBottom: 8 }]}>{orderError}</Text> : null}
        {orderButtonEl}
      </View>
    </View>
  );
}

type SymbolName = Parameters<typeof SymbolView>[0]['name'];

/** − / + in a small grey pill; at one portion the minus becomes a bin that removes the dish. */
function CartStepper({
  quantity,
  onChange,
  theme,
  labels,
}: {
  quantity: number;
  onChange: (next: number) => void;
  theme: AppTheme;
  labels: { remove: string; decrease: string; increase: string };
}) {
  const isLast = quantity <= 1;
  return (
    <View style={[styles.stepper, { backgroundColor: theme.colors.surfaceMuted }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isLast ? labels.remove : labels.decrease}
        hitSlop={4}
        onPress={() => onChange(quantity - 1)}
        style={[styles.stepperButton, { backgroundColor: theme.colors.surface }]}>
        <SymbolView
          tintColor={isLast ? theme.colors.error : theme.colors.text}
          size={13}
          name={isLast ? { ios: 'trash', android: 'delete', web: 'delete' } : { ios: 'minus', android: 'remove', web: 'remove' }}
        />
      </Pressable>
      <Text style={[styles.stepperValue, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{quantity}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={labels.increase}
        hitSlop={4}
        onPress={() => onChange(quantity + 1)}
        style={[styles.stepperButton, { backgroundColor: theme.colors.surface }]}>
        <SymbolView tintColor={theme.colors.text} size={13} name={{ ios: 'plus', android: 'add', web: 'add' }} />
      </Pressable>
    </View>
  );
}

function IconCircle({ icon, theme, tinted, success }: { icon: SymbolName; theme: AppTheme; tinted?: boolean; success?: boolean }) {
  const background = success ? theme.colors.successTint : tinted ? theme.colors.accentTint : theme.colors.surfaceMuted;
  const tint = success ? theme.colors.success : tinted ? theme.colors.accentText : theme.colors.text;
  return (
    <View style={[styles.iconCircle, { backgroundColor: background }]}>
      <SymbolView tintColor={tint} size={17} name={icon} />
    </View>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  theme,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  theme: AppTheme;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: theme.colors.textMuted }]}>{label}</Text>
      <TextInput
        onChangeText={onChangeText}
        style={[styles.fieldInput, { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}
        value={value}
      />
    </View>
  );
}

function SummaryRow({ label, value, theme, tone }: { label: string; value: string; theme: AppTheme; tone?: 'success' }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: tone === 'success' ? theme.colors.success : theme.colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  emptyRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 17, lineHeight: 24 },
  emptyBody: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  primaryButton: { height: 56, minWidth: 200, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  primaryButtonText: { fontSize: 17, lineHeight: 22 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10 },
  roundButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, alignItems: 'center', gap: 1 },
  headerTitle: { fontSize: 17, lineHeight: 22 },
  headerSubtitle: { fontSize: 12, lineHeight: 16 },
  headerSpacer: { width: 44 },

  wideHeaderWrap: { maxWidth: 1280, width: '100%', alignSelf: 'center', paddingHorizontal: 12 },
  wideColumns: { flex: 1, flexDirection: 'row', maxWidth: 1280, width: '100%', alignSelf: 'center', gap: 32, paddingHorizontal: 20 },
  wideLeftColumn: { flex: 1, minWidth: 0, gap: 12, paddingBottom: 48 },
  wideSummaryPanel: { width: 380, padding: 20, gap: 16, marginTop: 12, alignSelf: 'flex-start' },

  scrollContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 20, paddingHorizontal: 16 },
  cardTitle: { fontSize: 15, lineHeight: 22, paddingTop: 14, paddingBottom: 4 },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  itemThumb: { width: 64, height: 64, borderRadius: 14, overflow: 'hidden' },
  itemInfo: { flex: 1, minWidth: 0, gap: 2 },
  itemName: { fontSize: 15, lineHeight: 20 },
  itemOptions: { fontSize: 12, lineHeight: 16 },
  itemPrice: { fontSize: 15, lineHeight: 20, marginTop: 2 },
  addMore: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  addMoreText: { fontSize: 14, lineHeight: 18 },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 22, padding: 3 },
  stepperButton: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { minWidth: 22, textAlign: 'center', fontSize: 14, lineHeight: 18 },

  segmented: { flexDirection: 'row', borderRadius: 14, padding: 4 },
  segment: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, lineHeight: 18 },

  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  radio: { width: 22, height: 22, borderRadius: 11 },
  slotBlock: { gap: 10, paddingBottom: 14 },
  dayRow: { gap: 8 },
  dayChip: { width: 62, height: 66, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayChipDow: { fontSize: 12, lineHeight: 16 },
  dayChipNum: { fontSize: 18, lineHeight: 22 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, minWidth: 0, gap: 1 },
  rowCopyCentered: { justifyContent: 'center' },
  rowLabel: { fontSize: 12, lineHeight: 16 },
  rowTitle: { fontSize: 15, lineHeight: 20 },
  rowSub: { fontSize: 13, lineHeight: 18 },
  rowDivider: { height: 1 },

  addressForm: { paddingVertical: 12, gap: 10 },
  addressChoices: { gap: 8 },
  addressChoice: { borderRadius: 12, padding: 10 },
  fieldRow: { flexDirection: 'row', gap: 10 },
  fieldHalf: { flex: 1 },
  fieldWrap: { gap: 4 },
  fieldLabel: { fontSize: 12, lineHeight: 16 },
  fieldInput: { height: 44, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  errorText: { fontSize: 12, lineHeight: 16 },
  secondaryButton: { height: 44, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { fontSize: 13, lineHeight: 18 },

  promoBlock: { gap: 6, paddingBottom: 14 },
  promoInputRow: { flexDirection: 'row', gap: 8 },
  promoInput: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  promoButton: { height: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  promoButtonText: { fontSize: 13, lineHeight: 18 },

  summary: { gap: 8, paddingTop: 8, paddingHorizontal: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 14, lineHeight: 20 },
  summaryValue: { fontSize: 14, lineHeight: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalLabel: { fontSize: 16, lineHeight: 22 },
  totalValue: { fontSize: 20, lineHeight: 26 },

  footer: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 16 },
  orderButton: { minHeight: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  orderButtonText: { fontSize: 16, lineHeight: 21, textAlign: 'center' },
});
