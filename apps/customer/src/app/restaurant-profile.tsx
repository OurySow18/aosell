import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  PRICE_RANGES,
  PRICE_RANGE_LABELS,
  RESTAURANT_FEATURES,
  RESTAURANT_FEATURE_LABELS,
  emptyRestaurantProfile,
  validateRestaurantProfile,
  type RestaurantProfile,
  type RestaurantService,
} from '@aosell/core/culinary';
import { CheckRow, Chip, ChipRow, FormCard, FormGroup, NumberField, TextField, formStyles } from '@/components/food/form-controls';
import { SectionOrderEditor } from '@/components/food/section-order-editor';
import { PickupAddressEditor } from '@/components/shop/pickup-address-editor';
import { SellerLocationEditor } from '@/components/shop/seller-location-editor';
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

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

/** How a restaurant serves guests, what the place offers, and the menu order. */
export default function RestaurantProfileScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { currentSellerProfile, listings, saveRestaurantProfile } = useAosell();

  const [profile, setProfile] = useState<RestaurantProfile>(() => currentSellerProfile?.restaurant ?? emptyRestaurantProfile());
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!currentSellerProfile || currentSellerProfile.type !== 'restaurant') {
    return (
      <AppScreen>
        <EmptyState title={t('restaurant.unavailableTitle')} description={t('restaurant.unavailableDescription')} />
      </AppScreen>
    );
  }

  function update(patch: Partial<RestaurantProfile>) {
    setSaved(false);
    setProfile((current) => ({ ...current, ...patch }));
  }
  function updateService(patch: Partial<RestaurantService>) {
    update({ service: { ...profile.service, ...patch } });
  }

  // Sections: the saved order, then default categories, then any category
  // used by a dish of this restaurant.
  const usedCategories = listings.filter((listing) => listing.sellerId === currentSellerProfile.id).flatMap((listing) => listing.categories.slice(0, 1));
  const sections = Array.from(new Set<string>([...profile.sectionOrder, ...SELLER_TYPE_RULES.restaurant.categories, ...usedCategories]));

  async function handleSave() {
    setError('');
    const issues = validateRestaurantProfile(profile);
    if (issues.length) {
      setError(issues.map((issue) => t(`restaurant.issue.${issue}`)).join(' '));
      return;
    }
    setIsSaving(true);
    try {
      await saveRestaurantProfile(profile);
      setSaved(true);
    } catch (saveError) {
      setError(getFriendlyAuthError(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppScreen>
      <SectionTitle eyebrow={currentSellerProfile.brandName} title={t('restaurant.title')} description={t('restaurant.description')} />

      <FormCard title={t('restaurant.serviceTitle')} hint={t('restaurant.serviceHint')}>
        <CheckRow label={t('restaurant.dineIn')} checked={profile.service.dineIn} onPress={() => updateService({ dineIn: !profile.service.dineIn })} />
        {profile.service.dineIn ? (
          <View style={formStyles.row}>
            <NumberField label={t('restaurant.seats')} value={profile.service.seats} onChange={(seats) => updateService({ seats })} />
          </View>
        ) : null}
        <CheckRow label={t('restaurant.takeaway')} checked={profile.service.takeaway} onPress={() => updateService({ takeaway: !profile.service.takeaway })} />
        {profile.service.takeaway && currentSellerProfile ? <PickupAddressEditor seller={currentSellerProfile} /> : null}
        {currentSellerProfile ? <SellerLocationEditor seller={currentSellerProfile} /> : null}
        <CheckRow label={t('restaurant.reservations')} checked={profile.service.reservations} onPress={() => updateService({ reservations: !profile.service.reservations })} />
        {profile.service.reservations ? (
          <TextField
            label={t('restaurant.reservationPhoneLabel')}
            value={profile.service.reservationPhone ?? ''}
            onChangeText={(reservationPhone) => updateService({ reservationPhone: reservationPhone || undefined })}
            placeholder="+49 421 …"
            keyboardType="phone-pad"
          />
        ) : null}
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('restaurant.deliveryNote')}</Text>
      </FormCard>

      <FormCard title={t('restaurant.placeTitle')}>
        <FormGroup title={t('restaurant.priceRange')}>
          <ChipRow radio>
            {PRICE_RANGES.map((range) => (
              <Chip
                key={range}
                radio
                label={PRICE_RANGE_LABELS[range][locale]}
                on={profile.priceRange === range}
                onPress={() => update({ priceRange: profile.priceRange === range ? undefined : range })}
              />
            ))}
          </ChipRow>
        </FormGroup>
        <View style={formStyles.row}>
          <NumberField label={t('restaurant.prepMinutes')} value={profile.averagePrepMinutes} onChange={(averagePrepMinutes) => update({ averagePrepMinutes })} />
        </View>
        <FormGroup title={t('restaurant.features')}>
          <ChipRow>
            {RESTAURANT_FEATURES.map((feature) => (
              <Chip key={feature} label={RESTAURANT_FEATURE_LABELS[feature][locale]} on={profile.features.includes(feature)} onPress={() => update({ features: toggle(profile.features, feature) })} />
            ))}
          </ChipRow>
        </FormGroup>
        <CheckRow label={t('restaurant.halalOnlyLabel')} checked={profile.halalOnly} onPress={() => update({ halalOnly: !profile.halalOnly })} />
        <CheckRow label={t('restaurant.servesAlcohol')} checked={profile.servesAlcohol} onPress={() => update({ servesAlcohol: !profile.servesAlcohol })} />
        {profile.servesAlcohol ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('restaurant.alcoholHint')}</Text> : null}
      </FormCard>

      <FormCard title={t('restaurant.sectionsTitle')} hint={t('restaurant.sectionsHint')}>
        <SectionOrderEditor sections={sections} onChange={(sectionOrder) => update({ sectionOrder })} />
      </FormCard>

      {error ? <Text style={[styles.body, { color: theme.colors.error }]}>{error}</Text> : null}
      {saved ? <Text style={[styles.body, { color: theme.colors.success }]}>{t('restaurant.saved')}</Text> : null}
      <AppButton fullWidth disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.saving')} label={t('restaurant.save')} onPress={() => void handleSave()} />
      <AppButton fullWidth variant="ghost" label={t('cookProfile.backToSellerCenter')} onPress={() => router.replace('/seller-center')} />
    </AppScreen>
  );
}


const styles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
});
