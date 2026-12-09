import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { getCategoryLabel, SELLER_TYPE_RULES } from '@/lib/seller-types';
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
  function moveSection(index: number, delta: -1 | 1) {
    const next = [...sections];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    update({ sectionOrder: next });
  }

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
        {sections.map((key, index) => (
          <View key={key} style={[styles.sectionRow, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}>
            <Text style={[styles.body, styles.grow, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{getCategoryLabel(key)}</Text>
            <MoveButton label="↑" accessibilityLabel={t('options.moveUp')} disabled={index === 0} onPress={() => moveSection(index, -1)} />
            <MoveButton label="↓" accessibilityLabel={t('options.moveDown')} disabled={index === sections.length - 1} onPress={() => moveSection(index, 1)} />
          </View>
        ))}
      </FormCard>

      {error ? <Text style={[styles.body, { color: theme.colors.error }]}>{error}</Text> : null}
      {saved ? <Text style={[styles.body, { color: theme.colors.success }]}>{t('restaurant.saved')}</Text> : null}
      <AppButton fullWidth disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.saving')} label={t('restaurant.save')} onPress={() => void handleSave()} />
      <AppButton fullWidth variant="ghost" label={t('cookProfile.backToSellerCenter')} onPress={() => router.replace('/seller-center')} />
    </AppScreen>
  );
}

function MoveButton({ label, accessibilityLabel, disabled, onPress }: { label: string; accessibilityLabel: string; disabled: boolean; onPress: () => void }) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.moveButton, { borderColor: theme.colors.border, borderRadius: theme.radii.md, opacity: disabled ? 0.35 : 1 }]}>
      <Text style={[styles.body, { color: theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, paddingLeft: 12, paddingVertical: 4, paddingRight: 4 },
  moveButton: { width: 44, height: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
