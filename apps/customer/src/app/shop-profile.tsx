import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ORIGIN_COUNTRIES } from '@aosell/core/product';
import { SHOP_SPECIALTIES, SHOP_SPECIALTY_LABELS, emptyShopProfile, validateShopProfile, type ShopProfile, type ShopServices } from '@aosell/core/shop';
import { CheckRow, Chip, ChipRow, DecimalField, FormCard, FormGroup, NumberField, formStyles } from '@/components/food/form-controls';
import { ScheduleEditor } from '@/components/food/schedule-editor';
import { PickupAddressEditor } from '@/components/shop/pickup-address-editor';
import { SellerLocationEditor } from '@/components/shop/seller-location-editor';
import { SectionOrderEditor } from '@/components/food/section-order-editor';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { SELLER_TYPE_RULES } from '@/lib/seller-types';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { useAosell } from '@/providers/aosell-provider';

const SHOP_HOURS = { opensAt: '09:00', closesAt: '19:00' };

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

const toEuros = (cents?: number) => (cents === undefined ? undefined : cents / 100);
const toCents = (euros?: number) => (euros === undefined ? undefined : Math.round(euros * 100));

/** How buyers get their goods, opening hours, specialties and aisle order. */
export default function ShopProfileScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { currentSellerProfile, listings, saveShopProfile } = useAosell();

  const [shop, setShop] = useState<ShopProfile>(() => currentSellerProfile?.shop ?? emptyShopProfile());
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!currentSellerProfile || currentSellerProfile.type !== 'shop') {
    return (
      <AppScreen>
        <EmptyState title={t('shop.unavailableTitle')} description={t('shop.unavailableDescription')} />
      </AppScreen>
    );
  }

  function update(patch: Partial<ShopProfile>) {
    setSaved(false);
    setShop((current) => ({ ...current, ...patch }));
  }
  function updateServices(patch: Partial<ShopServices>) {
    update({ services: { ...shop.services, ...patch } });
  }

  const usedAisles = listings.filter((listing) => listing.sellerId === currentSellerProfile.id).flatMap((listing) => listing.categories.slice(0, 1));
  const aisles = Array.from(new Set<string>([...shop.sectionOrder, ...SELLER_TYPE_RULES.shop.categories, ...usedAisles]));

  async function handleSave() {
    setError('');
    const issues = validateShopProfile(shop);
    if (issues.length) {
      setError(issues.map((issue) => t(`shop.issue.${issue}`)).join(' '));
      return;
    }
    setIsSaving(true);
    try {
      await saveShopProfile(shop);
      setSaved(true);
    } catch (saveError) {
      setError(getFriendlyAuthError(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppScreen>
      <SectionTitle eyebrow={currentSellerProfile.brandName} title={t('shop.title')} description={t('shop.description')} />

      <FormCard title={t('shop.servicesTitle')} hint={t('shop.servicesHint')}>
        <CheckRow label={t('shop.clickAndCollect')} checked={shop.services.clickAndCollect} onPress={() => updateServices({ clickAndCollect: !shop.services.clickAndCollect })} />
        {shop.services.clickAndCollect ? <PickupAddressEditor seller={currentSellerProfile} /> : null}
        <SellerLocationEditor seller={currentSellerProfile} />
        <CheckRow label={t('shop.localDelivery')} checked={shop.services.localDelivery} onPress={() => updateServices({ localDelivery: !shop.services.localDelivery })} />
        {shop.services.localDelivery ? (
          <View style={formStyles.row}>
            <NumberField label={t('cookProfile.deliveryRadiusKm')} value={shop.services.deliveryRadiusKm} onChange={(deliveryRadiusKm) => updateServices({ deliveryRadiusKm })} />
          </View>
        ) : null}
        <CheckRow label={t('shop.shipping')} checked={shop.services.shipping} onPress={() => updateServices({ shipping: !shop.services.shipping })} />
        {shop.services.shipping ? (
          <View style={formStyles.row}>
            <DecimalField
              label={t('shop.shippingFee')}
              value={toEuros(shop.services.shippingFeeCents)}
              onChange={(euros) => updateServices({ shippingFeeCents: toCents(euros) })}
              placeholder="4,90"
            />
            <DecimalField
              label={t('shop.freeShippingFrom')}
              value={toEuros(shop.services.freeShippingFromCents)}
              onChange={(euros) => updateServices({ freeShippingFromCents: toCents(euros) })}
              placeholder="50"
            />
          </View>
        ) : null}
        <View style={formStyles.row}>
          <DecimalField label={t('cookProfile.minOrderEuros')} value={toEuros(shop.minOrderCents)} onChange={(euros) => update({ minOrderCents: toCents(euros) })} />
        </View>
      </FormCard>

      <FormCard title={t('cookProfile.scheduleTitle')} hint={t('cookProfile.scheduleHint')}>
        <ScheduleEditor value={shop.schedule} onChange={(schedule) => update({ schedule })} defaultSlot={SHOP_HOURS} />
      </FormCard>

      <FormCard title={t('shop.specialtiesTitle')} hint={t('shop.specialtiesHint')}>
        <ChipRow>
          {SHOP_SPECIALTIES.map((specialty) => (
            <Chip
              key={specialty}
              label={SHOP_SPECIALTY_LABELS[specialty][locale]}
              on={shop.specialties.includes(specialty)}
              onPress={() => update({ specialties: toggle(shop.specialties, specialty) })}
            />
          ))}
        </ChipRow>
        <FormGroup title={t('shop.origins')}>
          <ChipRow>
            {Object.entries(ORIGIN_COUNTRIES).map(([code, label]) => (
              <Chip key={code} label={label[locale]} on={shop.productOrigins.includes(code)} onPress={() => update({ productOrigins: toggle(shop.productOrigins, code) })} />
            ))}
          </ChipRow>
        </FormGroup>
      </FormCard>

      <FormCard title={t('shop.aislesTitle')} hint={t('shop.aislesHint')}>
        <SectionOrderEditor sections={aisles} onChange={(sectionOrder) => update({ sectionOrder })} />
      </FormCard>

      {error ? <Text style={[styles.body, { color: theme.colors.error }]}>{error}</Text> : null}
      {saved ? <Text style={[styles.body, { color: theme.colors.success }]}>{t('shop.saved')}</Text> : null}
      <AppButton fullWidth disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.saving')} label={t('shop.save')} onPress={() => void handleSave()} />
      <AppButton fullWidth variant="ghost" label={t('cookProfile.backToSellerCenter')} onPress={() => router.replace('/seller-center')} />
    </AppScreen>
  );
}


const styles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 20 },
});
