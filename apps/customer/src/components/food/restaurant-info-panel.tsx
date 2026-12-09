import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { impressumLines, type BusinessInfo } from '@aosell/core/business';
import { PRICE_RANGE_LABELS, RESTAURANT_FEATURE_LABELS, type RestaurantProfile } from '@aosell/core/culinary';
import { originCountryName } from '@aosell/core/product';
import { SHOP_SPECIALTY_LABELS, isShopOpenAt, type ShopProfile } from '@aosell/core/shop';
import { formatMoney } from '@/lib/utils/format';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';

/** Service modes, price range and amenities, as chips. */
export function RestaurantInfoPanel({ restaurant }: { restaurant: RestaurantProfile }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { service } = restaurant;

  const chips = [
    restaurant.priceRange ? PRICE_RANGE_LABELS[restaurant.priceRange][locale] : undefined,
    service.dineIn ? (service.seats ? t('restaurant.dineInSeats', { count: service.seats }) : t('restaurant.dineIn')) : undefined,
    service.takeaway ? t('restaurant.takeaway') : undefined,
    service.reservations ? t('restaurant.reservations') : undefined,
    restaurant.halalOnly ? t('restaurant.halalOnly') : undefined,
    restaurant.averagePrepMinutes ? t('restaurant.prepTime', { minutes: restaurant.averagePrepMinutes }) : undefined,
    ...restaurant.features.map((feature) => RESTAURANT_FEATURE_LABELS[feature][locale]),
  ].filter((chip): chip is string => Boolean(chip));

  if (!chips.length) return null;

  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <View key={chip} style={[styles.chip, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.pill }]}>
          <Text style={[styles.chipText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{chip}</Text>
        </View>
      ))}
      {service.reservations && service.reservationPhone ? (
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('restaurant.reservationPhone', { phone: service.reservationPhone })}</Text>
      ) : null}
    </View>
  );
}

/** How to get the goods, opening state, specialties and origins of a shop. */
export function ShopInfoPanel({ shop }: { shop: ShopProfile }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { services } = shop;
  const euros = (amountCents: number) => formatMoney({ amountCents, currency: 'EUR' });

  const chips = [
    shop.schedule.length ? t(isShopOpenAt(shop) ? 'shop.openNow' : 'shop.closedNow') : undefined,
    services.clickAndCollect ? t('shop.clickAndCollect') : undefined,
    services.localDelivery ? (services.deliveryRadiusKm ? t('shop.deliveryWithin', { km: services.deliveryRadiusKm }) : t('shop.localDelivery')) : undefined,
    services.shipping ? t('shop.shipping') : undefined,
    ...shop.specialties.map((specialty) => SHOP_SPECIALTY_LABELS[specialty][locale]),
  ].filter((chip): chip is string => Boolean(chip));
  const notes = [
    services.shipping && services.shippingFeeCents !== undefined
      ? services.freeShippingFromCents !== undefined
        ? t('shop.shippingFeeFree', { fee: euros(services.shippingFeeCents), from: euros(services.freeShippingFromCents) })
        : t('shop.shippingFeeLine', { fee: euros(services.shippingFeeCents) })
      : undefined,
    shop.minOrderCents ? t('shop.minOrder', { amount: euros(shop.minOrderCents) }) : undefined,
    shop.productOrigins.length ? t('shop.originsLine', { countries: shop.productOrigins.map((code) => originCountryName(code, locale)).join(', ') }) : undefined,
  ].filter((note): note is string => Boolean(note));

  if (!chips.length && !notes.length) return null;

  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <View key={chip} style={[styles.chip, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.pill }]}>
          <Text style={[styles.chipText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{chip}</Text>
        </View>
      ))}
      {notes.map((note) => (
        <Text key={note} style={[styles.small, { color: theme.colors.textMuted }]}>
          {note}
        </Text>
      ))}
    </View>
  );
}

/** Legal notice (§ 5 DDG), collapsed by default. */
export function ImpressumPanel({ business }: { business: BusinessInfo }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const lines = impressumLines(business, getI18nLocale());

  return (
    <View style={[styles.card, { borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((value) => !value)} style={styles.head}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('business.impressumTitle')}</Text>
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open
        ? lines.map((line, index) => (
            <Text key={`${line.label ?? ''}-${index}`} style={[styles.small, { color: theme.colors.text }]} selectable>
              {line.label ? <Text style={{ color: theme.colors.textMuted }}>{line.label}: </Text> : null}
              {line.value}
            </Text>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 12, lineHeight: 16 },
  card: { borderWidth: 1, padding: 14, gap: 6 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, lineHeight: 19 },
  small: { fontSize: 12, lineHeight: 18 },
});
