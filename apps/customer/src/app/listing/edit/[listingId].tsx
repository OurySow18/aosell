import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DishCatalogPanel } from '@/components/dish/dish-catalog-panel';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppScreen } from '@/components/ui/app-screen';
import { CondimentTagInput } from '@/components/ui/condiment-tag-input';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { getFriendlyListingError } from '@/lib/errors/friendly-message';
import { getCuisineLabel, getDeliveryModeLabel, getListingStatusLabel, getListingTypeLabel } from '@/lib/i18n';
import { useLocale } from '@/hooks/use-locale';
import { cuisineOptions } from '@/lib/validations/seller-profile';
import { listingSchema } from '@/lib/validations/listing';
import { allowedListingTypes, categoryOptions, getCategoryLabel, isSellerPublic } from '@/lib/seller-types';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';
import type { Cuisine, Dish, ListingStatus, ListingType } from '@/types/domain';

const listingStatuses = ['draft', 'active', 'paused', 'hidden', 'archived'] as const;
const deliveryModes = ['aosell', 'seller'] as const;

type DishMode = 'none' | 'catalog-picked' | 'creating-new';

export default function ListingEditorScreen() {
  const params = useLocalSearchParams<{ listingId?: string | string[] }>();
  const listingId = Array.isArray(params.listingId) ? params.listingId[0] : params.listingId ?? 'new';
  const theme = useAppTheme();
  const { t } = useLocale();
  const { currentSellerProfile, dishes, condiments, getListingById, saveListing } = useAosell();
  const existing = listingId === 'new' ? undefined : getListingById(listingId);
  const sellerType = currentSellerProfile?.type ?? 'individual';
  const listingTypes = allowedListingTypes(sellerType);
  // Restaurants and shops can prepare drafts while under review, not go live.
  const canPublish = currentSellerProfile ? isSellerPublic(currentSellerProfile) : false;
  const statusOptions: readonly ListingStatus[] = canPublish ? listingStatuses : listingStatuses.filter((option) => option !== 'active');

  const [title, setTitle] = useState(existing?.title ?? '');
  const [slug, setSlug] = useState(existing?.slug ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [amount, setAmount] = useState(String(existing?.price.amountCents ?? 0));
  const [type, setType] = useState<ListingType>(
    existing && listingTypes.includes(existing.type) ? existing.type : listingTypes[0]
  );
  const [deliveryMode, setDeliveryMode] = useState<(typeof deliveryModes)[number]>(existing?.deliveryMode ?? 'aosell');
  const [city, setCity] = useState(existing?.city ?? currentSellerProfile?.city ?? DEFAULT_CITY);
  const [countryCode, setCountryCode] = useState(existing?.countryCode ?? currentSellerProfile?.countryCode ?? DEFAULT_COUNTRY_CODE);
  const [status, setStatus] = useState<(typeof listingStatuses)[number]>(
    existing && statusOptions.includes(existing.status) ? existing.status : 'draft'
  );
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [categories, setCategories] = useState<string[]>(existing?.categories ?? []);
  // Legacy free-text categories stay selectable so editing never drops them.
  const categoryChoices = Array.from(new Set([...categoryOptions(sellerType), ...(existing?.categories ?? [])]));

  function toggleCategory(category: string) {
    setCategories((current) => (current.includes(category) ? current.filter((item) => item !== category) : [...current, category]));
  }
  const [hasVideo, setHasVideo] = useState(Boolean(existing?.linkedVideoUrl));
  const [dishMode, setDishMode] = useState<DishMode>(existing?.dishId ? 'catalog-picked' : 'none');
  const [selectedDishId, setSelectedDishId] = useState<string | undefined>(existing?.dishId);
  const [newDishCuisine, setNewDishCuisine] = useState<Cuisine | undefined>(currentSellerProfile?.cuisineSpecialties[0]);
  const [condimentInputs, setCondimentInputs] = useState<string[]>(existing?.condiments.map((entry) => entry.nameSnapshot) ?? []);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handlePickDish(dish: Dish) {
    setDishMode('catalog-picked');
    setSelectedDishId(dish.id);
    setTitle(dish.name);
    setDescription(dish.description);
    setCondimentInputs(
      dish.defaultCondimentIds.map((id) => condiments.find((condiment) => condiment.id === id)?.name).filter((name): name is string => Boolean(name)),
    );
  }

  function handleStartNewDish() {
    setDishMode('creating-new');
    setSelectedDishId(undefined);
  }

  if (!currentSellerProfile) {
    return (
      <AppScreen>
        <EmptyState title={t('listingEditor.missingTitle')} description={t('listingEditor.missingDescription')} />
      </AppScreen>
    );
  }

  async function handleSave() {
    const parsed = listingSchema.safeParse({
      title,
      slug,
      description,
      amountCents: Number(amount),
      type,
      deliveryMode,
      city,
      countryCode,
      status,
      tags: tags.split(',').map((item) => item.trim()).filter(Boolean),
      categories,
      hasVideo,
    });

    if (!parsed.success) {
      setError(getFriendlyListingError(parsed.error.issues[0]));
      return;
    }

    if (dishMode === 'creating-new' && !newDishCuisine) {
      setError(t('listingEditor.invalid'));
      return;
    }

    const dishSelection =
      dishMode === 'catalog-picked' && selectedDishId
        ? ({ kind: 'existing', dishId: selectedDishId } as const)
        : dishMode === 'creating-new' && newDishCuisine
          ? ({ kind: 'new', cuisine: newDishCuisine, name: parsed.data.title, description: parsed.data.description } as const)
          : ({ kind: 'none' } as const);

    setIsSubmitting(true);
    try {
      const result = await saveListing({ id: existing?.id, ...parsed.data, dishSelection, condimentInputs });

      if (result) {
        router.replace('/seller-center');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppScreen>
      <SectionTitle
        eyebrow={t('listingEditor.eyebrow')}
        title={existing ? t('listingEditor.editTitle') : t('listingEditor.createTitle')}
        description={t('listingEditor.description')}
      />

      <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
        <AppInput label={t('common.title')} value={title} onChangeText={setTitle} />
        <AppInput label={t('common.slug')} value={slug} onChangeText={setSlug} />
        <AppInput label={t('common.description')} value={description} onChangeText={setDescription} multiline />
        <AppInput label={t('common.priceInCents')} value={amount} onChangeText={setAmount} />
        {listingTypes.length > 1 ? (
          <View style={styles.row}>
            {listingTypes.map((option) => (
              <AppButton key={option} label={getListingTypeLabel(option)} variant={type === option ? 'secondary' : 'ghost'} onPress={() => setType(option)} />
            ))}
          </View>
        ) : null}

        <View style={styles.block}>
          <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('common.categories')}</Text>
          <View style={styles.row}>
            {categoryChoices.map((category) => (
              <AppButton
                key={category}
                label={getCategoryLabel(category)}
                variant={categories.includes(category) ? 'secondary' : 'ghost'}
                onPress={() => toggleCategory(category)}
              />
            ))}
          </View>
        </View>

        {type === 'meal' ? (
          <View style={[styles.dishSection, { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
            <DishCatalogPanel
              cuisines={currentSellerProfile.cuisineSpecialties}
              dishes={dishes}
              condiments={condiments}
              onPick={handlePickDish}
              onStartNewDish={handleStartNewDish}
            />

            {dishMode === 'creating-new' ? (
              <View style={styles.row}>
                {cuisineOptions.map((cuisine) => (
                  <AppButton
                    key={cuisine}
                    label={getCuisineLabel(cuisine)}
                    variant={newDishCuisine === cuisine ? 'secondary' : 'ghost'}
                    onPress={() => setNewDishCuisine(cuisine)}
                  />
                ))}
              </View>
            ) : null}

            {dishMode !== 'none' ? (
              <CondimentTagInput
                label={t('listingEditor.condimentsLabel')}
                values={condimentInputs}
                onChange={setCondimentInputs}
                suggestions={condiments}
                placeholder={t('listingEditor.condimentsPlaceholder')}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.row}>
          {deliveryModes.map((option) => (
            <AppButton key={option} label={getDeliveryModeLabel(option)} variant={deliveryMode === option ? 'secondary' : 'ghost'} onPress={() => setDeliveryMode(option)} />
          ))}
        </View>
        <View style={styles.row}>
          {statusOptions.map((option) => (
            <AppButton key={option} label={getListingStatusLabel(option)} variant={status === option ? 'secondary' : 'ghost'} onPress={() => setStatus(option)} />
          ))}
        </View>
        {!canPublish ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingEditor.pendingReviewHint')}</Text>
        ) : null}
        <View style={styles.row}>
          <AppInput label={t('common.city')} value={city} onChangeText={setCity} />
          <AppInput label={t('common.countryCode')} value={countryCode} onChangeText={setCountryCode} />
        </View>
        <AppInput label={t('common.tags')} value={tags} onChangeText={setTags} placeholder={t('listingEditor.tagsPlaceholder')} />
        <AppButton
          label={hasVideo ? t('listingEditor.videoIncluded') : t('listingEditor.addOptionalVideo')}
          variant={hasVideo ? 'secondary' : 'ghost'}
          onPress={() => setHasVideo((current) => !current)}
        />
        {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}
        <AppButton
          disabled={isSubmitting}
          label={existing ? t('listingEditor.saveChanges') : t('listingEditor.publishListing')}
          onPress={() => {
            void handleSave();
          }}
        />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, padding: 20, gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dishSection: { borderWidth: 1, padding: 16, gap: 16 },
  block: { gap: 8 },
  label: { fontSize: 14, lineHeight: 19 },
  hint: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 13, lineHeight: 18 },
});
