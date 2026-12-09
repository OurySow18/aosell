import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ALLERGEN_INFO,
  ALLERGENS,
  COOK_LANGUAGES,
  CUISINE_INFO,
  DIET_LABELS,
  DIET_TAGS,
  KITCHEN_TYPE_LABELS,
  ORDERING_MODE_LABELS,
  PACKAGING_LABELS,
  REGION_LABELS,
  SPICE_LABELS,
  SPICE_LEVELS,
  WEEKDAYS,
  WEEKDAY_LABELS,
  complianceContextFor,
  cuisinesByRegion,
  dishesForCuisine,
  emptyCookProfile,
  isDishKey,
  isValidTime,
  referenceDish,
  requiredComplianceFor,
  searchDishes,
  validateCookProfile,
  type AfricanRegion,
  type CookProfile,
  type KitchenType,
  type OrderingMode,
  type PackagingType,
  type Weekday,
} from '@aosell/core/culinary';
import { ComplianceSection } from '@/components/food/compliance-section';
import { CheckRow, Chip, ChipRow, FormCard, FormGroup, NumberField, RemovableChip, TextField, formStyles } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { useAosell } from '@/providers/aosell-provider';

const KITCHEN_TYPES: readonly KitchenType[] = ['home', 'sharedKitchen', 'professional', 'foodTruck', 'caterer'];
const ORDERING_MODES: readonly OrderingMode[] = ['onDemand', 'preorder', 'both'];
const PACKAGING_TYPES: readonly PackagingType[] = ['standard', 'reusable', 'compostable', 'bringYourOwn'];
const REGION_ORDER: readonly AfricanRegion[] = ['west', 'central', 'east', 'north', 'southern', 'indianOcean', 'diaspora'];
const MAX_SIGNATURE_DISHES = 6;
const DEFAULT_SLOT = { opensAt: '11:30', closesAt: '21:00' };

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

/** The cook side of a seller profile, plus the proof documents. */
export default function CookProfileScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { currentSellerProfile, saveCookProfile, complianceDocuments, submitComplianceDocument } = useAosell();

  const [cook, setCook] = useState<CookProfile>(
    () =>
      currentSellerProfile?.cook ??
      emptyCookProfile({
        cuisines: currentSellerProfile?.cuisineSpecialties ?? [],
        kitchenType: currentSellerProfile?.type === 'restaurant' ? 'professional' : 'home',
      })
  );
  const [dishQuery, setDishQuery] = useState('');
  const [showAllCuisines, setShowAllCuisines] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!currentSellerProfile || currentSellerProfile.type === 'shop') {
    return (
      <AppScreen>
        <EmptyState title={t('cookProfile.unavailableTitle')} description={t('cookProfile.unavailableDescription')} />
      </AppScreen>
    );
  }

  function update(patch: Partial<CookProfile>) {
    setSaved(false);
    setCook((current) => ({ ...current, ...patch }));
  }

  const slotFor = (day: Weekday) => cook.schedule.find((slot) => slot.day === day);
  function setSlot(day: Weekday, patch?: Partial<{ opensAt: string; closesAt: string }>) {
    const others = cook.schedule.filter((slot) => slot.day !== day);
    if (!patch) return update({ schedule: others });
    const current = slotFor(day) ?? { day, ...DEFAULT_SLOT };
    update({ schedule: [...others, { ...current, ...patch }].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day)) });
  }

  // Suggestions: matches for the query, else dishes of the chosen cuisines.
  const dishSuggestions = (dishQuery.trim() ? searchDishes(dishQuery) : Array.from(new Set(cook.cuisines.flatMap((cuisine) => dishesForCuisine(cuisine)))))
    .filter((key) => !cook.signatureDishKeys.includes(key))
    .slice(0, 8);
  const visibleRegions = showAllCuisines ? REGION_ORDER : REGION_ORDER.filter((region) => cuisinesByRegion(region).some((cuisine) => cook.cuisines.includes(cuisine)));

  async function handleSave() {
    setError('');
    const issues = validateCookProfile(cook);
    if (issues.length) {
      setError(issues.map((issue) => t(`cookProfile.issue.${issue}`)).join(' '));
      return;
    }
    setIsSaving(true);
    try {
      await saveCookProfile(cook);
      setSaved(true);
    } catch (saveError) {
      setError(getFriendlyAuthError(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppScreen>
      <SectionTitle eyebrow={currentSellerProfile.brandName} title={t('cookProfile.title')} description={t('cookProfile.description')} />

      <FormCard title={t('cookProfile.kitchenTitle')}>
        <FormGroup title={t('cookProfile.kitchenType')}>
          <ChipRow radio>
            {KITCHEN_TYPES.map((type) => (
              <Chip key={type} radio label={KITCHEN_TYPE_LABELS[type][locale]} on={cook.kitchenType === type} onPress={() => update({ kitchenType: type })} />
            ))}
          </ChipRow>
        </FormGroup>
        <TextField label={t('cookProfile.bio')} value={cook.bio ?? ''} onChangeText={(bio) => update({ bio: bio || undefined })} placeholder={t('cookProfile.bioPlaceholder')} multiline maxLength={600} />
        <NumberField label={t('cookProfile.yearsOfExperience')} value={cook.yearsOfExperience} onChange={(yearsOfExperience) => update({ yearsOfExperience })} />
        <FormGroup title={t('cookProfile.languages')}>
          <ChipRow>
            {COOK_LANGUAGES.map((language) => (
              <Chip key={language.code} label={language.label} on={cook.spokenLanguages.includes(language.code)} onPress={() => update({ spokenLanguages: toggle(cook.spokenLanguages, language.code) })} />
            ))}
          </ChipRow>
        </FormGroup>
      </FormCard>

      <FormCard title={t('cookProfile.cuisinesTitle')} hint={t('cookProfile.cuisinesHint')}>
        {visibleRegions.map((region) => (
          <FormGroup key={region} title={REGION_LABELS[region][locale]}>
            <ChipRow>
              {cuisinesByRegion(region).map((cuisine) => (
                <Chip key={cuisine} label={CUISINE_INFO[cuisine].label[locale]} on={cook.cuisines.includes(cuisine)} onPress={() => update({ cuisines: toggle(cook.cuisines, cuisine) })} />
              ))}
            </ChipRow>
          </FormGroup>
        ))}
        {!showAllCuisines ? <AppButton variant="ghost" label={t('cookProfile.showAllCuisines')} onPress={() => setShowAllCuisines(true)} /> : null}

        <FormGroup title={t('cookProfile.signatureDishes')} hint={t('cookProfile.signatureDishesHint', { max: MAX_SIGNATURE_DISHES })}>
          <ChipRow>
            {cook.signatureDishKeys.filter(isDishKey).map((key) => (
              <RemovableChip
                key={key}
                label={referenceDish(key).name[locale]}
                removeLabel={t('food.remove', { item: referenceDish(key).name[locale] })}
                onRemove={() => update({ signatureDishKeys: cook.signatureDishKeys.filter((entry) => entry !== key) })}
              />
            ))}
          </ChipRow>
          {cook.signatureDishKeys.length < MAX_SIGNATURE_DISHES ? (
            <>
              <TextField value={dishQuery} onChangeText={setDishQuery} placeholder={t('food.searchDishPlaceholder')} />
              <ChipRow>
                {dishSuggestions.map((key) => (
                  <Chip
                    key={key}
                    label={`+ ${referenceDish(key).name[locale]}`}
                    on={false}
                    onPress={() => {
                      setDishQuery('');
                      update({ signatureDishKeys: [...cook.signatureDishKeys, key] });
                    }}
                  />
                ))}
              </ChipRow>
            </>
          ) : null}
        </FormGroup>
      </FormCard>

      <FormCard title={t('cookProfile.allergensTitle')} hint={t('cookProfile.allergensHint')}>
        <FormGroup title={t('cookProfile.presentInKitchen')}>
          <ChipRow>
            {ALLERGENS.map((allergen) => (
              <Chip
                key={allergen}
                code={ALLERGEN_INFO[allergen].menuCode}
                label={ALLERGEN_INFO[allergen].label[locale]}
                on={cook.allergenHandling.presentInKitchen.includes(allergen)}
                onPress={() => update({ allergenHandling: { ...cook.allergenHandling, presentInKitchen: toggle(cook.allergenHandling.presentInKitchen, allergen) } })}
              />
            ))}
          </ChipRow>
        </FormGroup>
        <FormGroup title={t('cookProfile.canPrepareWithout')} hint={t('cookProfile.canPrepareWithoutHint')}>
          <ChipRow>
            {ALLERGENS.map((allergen) => (
              <Chip
                key={allergen}
                code={ALLERGEN_INFO[allergen].menuCode}
                label={ALLERGEN_INFO[allergen].label[locale]}
                on={cook.allergenHandling.canPrepareWithout.includes(allergen)}
                onPress={() => update({ allergenHandling: { ...cook.allergenHandling, canPrepareWithout: toggle(cook.allergenHandling.canPrepareWithout, allergen) } })}
              />
            ))}
          </ChipRow>
        </FormGroup>
        <CheckRow
          label={t('cookProfile.separateUtensils')}
          checked={cook.allergenHandling.separateUtensils}
          onPress={() => update({ allergenHandling: { ...cook.allergenHandling, separateUtensils: !cook.allergenHandling.separateUtensils } })}
        />
        <TextField
          label={t('cookProfile.allergenNotice')}
          value={cook.allergenHandling.notice ?? ''}
          onChangeText={(notice) => update({ allergenHandling: { ...cook.allergenHandling, notice: notice || undefined } })}
          placeholder={t('cookProfile.allergenNoticePlaceholder')}
          multiline
          maxLength={300}
        />
      </FormCard>

      <FormCard title={t('cookProfile.dietsTitle')}>
        <FormGroup title={t('cookProfile.dietsOffered')} hint={t('food.halalHint')}>
          <ChipRow>
            {DIET_TAGS.map((diet) => (
              <Chip key={diet} label={DIET_LABELS[diet][locale]} on={cook.dietsOffered.includes(diet)} onPress={() => update({ dietsOffered: toggle(cook.dietsOffered, diet) })} />
            ))}
          </ChipRow>
        </FormGroup>
        <FormGroup title={t('cookProfile.defaultSpice')}>
          <ChipRow radio>
            {SPICE_LEVELS.map((level) => (
              <Chip key={level} radio label={`${'🌶'.repeat(level) || '○'} ${SPICE_LABELS[level][locale]}`} on={cook.defaultSpiceLevel === level} onPress={() => update({ defaultSpiceLevel: level })} />
            ))}
          </ChipRow>
        </FormGroup>
        <CheckRow label={t('food.chiliOnSide')} checked={cook.chiliOnSideAvailable} onPress={() => update({ chiliOnSideAvailable: !cook.chiliOnSideAvailable })} />
      </FormCard>

      <FormCard title={t('cookProfile.ordersTitle')}>
        <FormGroup title={t('cookProfile.orderingMode')}>
          <ChipRow radio>
            {ORDERING_MODES.map((mode) => (
              <Chip key={mode} radio label={ORDERING_MODE_LABELS[mode][locale]} on={cook.ordering.mode === mode} onPress={() => update({ ordering: { ...cook.ordering, mode } })} />
            ))}
          </ChipRow>
        </FormGroup>
        <View style={formStyles.row}>
          <NumberField label={t('cookProfile.minLeadTimeHours')} value={cook.ordering.minLeadTimeHours} onChange={(minLeadTimeHours) => update({ ordering: { ...cook.ordering, minLeadTimeHours } })} />
          <TextField
            label={t('cookProfile.dailyCutoff')}
            value={cook.ordering.dailyCutoff ?? ''}
            placeholder="15:00"
            onChangeText={(dailyCutoff) => update({ ordering: { ...cook.ordering, dailyCutoff: dailyCutoff || undefined } })}
          />
          <NumberField
            label={t('cookProfile.minOrderEuros')}
            value={cook.ordering.minOrderCents === undefined ? undefined : Math.round(cook.ordering.minOrderCents / 100)}
            onChange={(euros) => update({ ordering: { ...cook.ordering, minOrderCents: euros === undefined ? undefined : euros * 100 } })}
          />
        </View>
        <View style={formStyles.row}>
          <NumberField label={t('cookProfile.maxOrdersPerDay')} value={cook.capacity.maxOrdersPerDay} onChange={(maxOrdersPerDay) => update({ capacity: { ...cook.capacity, maxOrdersPerDay } })} />
          <NumberField label={t('cookProfile.maxPortionsPerDay')} value={cook.capacity.maxPortionsPerDay} onChange={(maxPortionsPerDay) => update({ capacity: { ...cook.capacity, maxPortionsPerDay } })} />
        </View>
      </FormCard>

      <FormCard title={t('cookProfile.scheduleTitle')} hint={t('cookProfile.scheduleHint')}>
        {WEEKDAYS.map((day) => {
          const slot = slotFor(day);
          const invalid = slot && (!isValidTime(slot.opensAt) || !isValidTime(slot.closesAt) || slot.opensAt >= slot.closesAt);
          return (
            <View key={day} style={styles.dayRow}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: Boolean(slot) }}
                onPress={() => setSlot(day, slot ? undefined : {})}
                style={[
                  styles.dayToggle,
                  { borderRadius: theme.radii.md, borderColor: slot ? theme.colors.accent : theme.colors.border, backgroundColor: slot ? theme.colors.accentTint : theme.colors.surface },
                ]}>
                <Text style={[styles.dayText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{WEEKDAY_LABELS[day][locale]}</Text>
              </Pressable>
              {slot ? (
                <View style={[formStyles.row, styles.grow]}>
                  <TextField value={slot.opensAt} onChangeText={(opensAt) => setSlot(day, { opensAt })} placeholder="11:30" accessibilityLabel={t('cookProfile.opensAt')} />
                  <TextField value={slot.closesAt} onChangeText={(closesAt) => setSlot(day, { closesAt })} placeholder="21:00" accessibilityLabel={t('cookProfile.closesAt')} />
                </View>
              ) : (
                <Text style={[styles.small, styles.grow, { color: theme.colors.textMuted }]}>{t('cookProfile.closed')}</Text>
              )}
              {invalid ? <Text style={[styles.small, { color: theme.colors.error }]}>!</Text> : null}
            </View>
          );
        })}
      </FormCard>

      <FormCard title={t('cookProfile.fulfilmentTitle')}>
        <CheckRow label={t('cookProfile.pickup')} checked={cook.fulfilment.pickup} onPress={() => update({ fulfilment: { ...cook.fulfilment, pickup: !cook.fulfilment.pickup } })} />
        <NumberField label={t('cookProfile.deliveryRadiusKm')} value={cook.fulfilment.deliveryRadiusKm} onChange={(deliveryRadiusKm) => update({ fulfilment: { ...cook.fulfilment, deliveryRadiusKm } })} />
        <CheckRow
          label={t('cookProfile.catering')}
          checked={Boolean(cook.catering?.available)}
          onPress={() => update({ catering: { ...cook.catering, available: !cook.catering?.available } })}
        />
        {cook.catering?.available ? (
          <View style={formStyles.row}>
            <NumberField label={t('cookProfile.minGuests')} value={cook.catering.minGuests} onChange={(minGuests) => update({ catering: { ...cook.catering!, minGuests } })} />
            <NumberField label={t('cookProfile.maxGuests')} value={cook.catering.maxGuests} onChange={(maxGuests) => update({ catering: { ...cook.catering!, maxGuests } })} />
            <NumberField label={t('cookProfile.noticeDays')} value={cook.catering.noticeDays} onChange={(noticeDays) => update({ catering: { ...cook.catering!, noticeDays } })} />
          </View>
        ) : null}
        <FormGroup title={t('cookProfile.packaging')}>
          <ChipRow radio>
            {PACKAGING_TYPES.map((packaging) => (
              <Chip key={packaging} radio label={PACKAGING_LABELS[packaging][locale]} on={cook.packaging === packaging} onPress={() => update({ packaging: cook.packaging === packaging ? undefined : packaging })} />
            ))}
          </ChipRow>
        </FormGroup>
      </FormCard>

      {error ? <Text style={[styles.body, { color: theme.colors.error }]}>{error}</Text> : null}
      {saved ? <Text style={[styles.body, { color: theme.colors.success }]}>{t('cookProfile.saved')}</Text> : null}
      <AppButton fullWidth disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.saving')} label={t('cookProfile.save')} onPress={() => void handleSave()} />

      <ComplianceSection
        required={requiredComplianceFor({ ...complianceContextFor(currentSellerProfile), kitchenType: cook.kitchenType })}
        documents={complianceDocuments} onSubmit={submitComplianceDocument} />

      <AppButton fullWidth variant="ghost" label={t('cookProfile.backToSellerCenter')} onPress={() => router.replace('/seller-center')} />
      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('cookProfile.legalNote')}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayToggle: { width: 56, minHeight: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 14, lineHeight: 18 },
});
