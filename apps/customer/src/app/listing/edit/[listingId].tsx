import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { allergensKnown, canPublishFood, parseClockTime, emptyFoodDetails, foodDetailsFromDish, foodWithConfirmation, isDishKey, validateFoodDetails, validateOptionGroups, type FoodDetails, type ListingAvailability, type OptionGroup } from '@aosell/core/culinary';
import { canPublishProduct, emptyProductDetails, fromPriceCents, productKindForCategory, type ProductDetails } from '@aosell/core/product';
import { DishCatalogPanel } from '@/components/dish/dish-catalog-panel';
import { CuisinePicker, SellerUiProvider } from '@aosell/seller';
import { FoodDeclarationEditor, useFoodIssueText } from '@/components/food/food-declaration-editor';
import { ProductDetailsEditor } from '@/components/shop/product-details-editor';
import { AvailabilityEditor, OptionGroupsEditor } from '@/components/food/option-groups-editor';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { onPhoto } from '@/constants/theme';
import { getFriendlyListingError } from '@/lib/errors/friendly-message';
import { getDeliveryModeLabel, getListingStatusLabel, getListingTypeLabel } from '@/lib/i18n';
import { useLocale } from '@/hooks/use-locale';
import { MAX_LISTING_PHOTOS, pickListingPhotos, uploadListingPhoto, type PickedPhoto } from '@/lib/listing-photos';
import { clearListingDraft, loadListingDraft, saveListingDraft, type ListingDraft } from '@/lib/listing-draft';
import { formatEuroInput, parseEuroInput } from '@/lib/money-input';
import { formatMoney } from '@/lib/utils/format';
import { listingSchema } from '@/lib/validations/listing';
import { allowedListingTypes, categoryOptions, getCategoryLabel, isNonFoodCategory, isSellerPublic, listingNeedsFoodDetails } from '@/lib/seller-types';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';
import type { Cuisine, Dish, Inventory, ListingMedia, ListingStatus, ListingType } from '@/types/domain';

const listingStatuses = ['draft', 'active', 'paused', 'hidden', 'archived'] as const;
const deliveryModes = ['aosell', 'seller'] as const;

type DishMode = 'none' | 'catalog-picked' | 'creating-new';
const PHOTO_GAP = 10;

type StepKey = 'dish' | 'photos' | 'price' | 'details' | 'availability' | 'publish';
/** A photo already online (media) or just picked on the device (local, uploaded on save). */
type PhotoItem = { key: string; media?: ListingMedia; local?: PickedPhoto };

/**
 * Creating or editing a dish/product, one step at a time with a progress bar:
 * the dish, photos, price and portions, ingredients/labelling, availability,
 * then a summary to publish. A long single form discouraged sellers.
 */
export default function ListingEditorScreen() {
  const params = useLocalSearchParams<{ listingId?: string | string[] }>();
  const listingId = Array.isArray(params.listingId) ? params.listingId[0] : params.listingId ?? 'new';
  const { currentSellerProfile } = useAosell();
  // A new listing starts from the draft kept on the device, if any.
  const draftSellerId = listingId === 'new' ? currentSellerProfile?.id : undefined;
  const [loaded, setLoaded] = useState<{ sellerId?: string; draft?: ListingDraft }>();
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!draftSellerId) {
      setLoaded({});
      return;
    }
    setLoaded(undefined);
    void loadListingDraft(draftSellerId).then((draft) => {
      if (!cancelled) setLoaded({ sellerId: draftSellerId, draft });
    });
    return () => {
      cancelled = true;
    };
  }, [draftSellerId]);

  if (!loaded || loaded.sellerId !== draftSellerId) return <AppScreen>{null}</AppScreen>;
  return (
    <ListingEditorForm
      key={`${draftSellerId ?? 'none'}-${formKey}`}
      listingId={listingId}
      draft={loaded.draft}
      draftSellerId={draftSellerId}
      onStartOver={() => {
        if (draftSellerId) void clearListingDraft(draftSellerId);
        setLoaded({ sellerId: draftSellerId });
        setFormKey((key) => key + 1);
      }}
    />
  );
}

function ListingEditorForm({
  listingId,
  draft,
  draftSellerId,
  onStartOver,
}: {
  listingId: string;
  draft?: ListingDraft;
  draftSellerId?: string;
  onStartOver: () => void;
}) {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const { currentSellerProfile, addCuisineSpecialties, dishes, condiments, getListingById, saveListing, setListingMedia } = useAosell();
  const existing = listingId === 'new' ? undefined : getListingById(listingId);
  const sellerType = currentSellerProfile?.type ?? 'individual';
  const listingTypes = allowedListingTypes(sellerType);
  // Restaurants and shops can prepare drafts while under review, not go live.
  const canPublish = currentSellerProfile ? isSellerPublic(currentSellerProfile) : false;
  const statusOptions: readonly ListingStatus[] = canPublish ? listingStatuses : listingStatuses.filter((option) => option !== 'active');
  const scrollRef = useRef<ScrollView>(null);

  const [stepIndex, setStepIndex] = useState(draft?.stepIndex ?? 0);
  const [title, setTitle] = useState(draft?.title ?? existing?.title ?? '');
  const [description, setDescription] = useState(draft?.description ?? existing?.description ?? '');
  const [priceInput, setPriceInput] = useState(draft?.priceInput ?? formatEuroInput(existing?.price.amountCents ?? 0));
  const [type, setType] = useState<ListingType>(
    draft && listingTypes.includes(draft.type) ? draft.type : existing && listingTypes.includes(existing.type) ? existing.type : listingTypes[0]
  );
  const [deliveryMode, setDeliveryMode] = useState<(typeof deliveryModes)[number]>(draft?.deliveryMode ?? existing?.deliveryMode ?? 'aosell');
  const [city, setCity] = useState(draft?.city ?? existing?.city ?? currentSellerProfile?.city ?? DEFAULT_CITY);
  const [countryCode, setCountryCode] = useState(draft?.countryCode ?? existing?.countryCode ?? currentSellerProfile?.countryCode ?? DEFAULT_COUNTRY_CODE);
  const [status, setStatus] = useState<(typeof listingStatuses)[number]>(
    draft && statusOptions.includes(draft.status)
      ? (draft.status as (typeof listingStatuses)[number])
      : existing && statusOptions.includes(existing.status)
        ? existing.status
        : canPublish
          ? 'active'
          : 'draft'
  );
  const [tags, setTags] = useState(draft?.tags ?? existing?.tags.join(', ') ?? '');
  const [categories, setCategories] = useState<string[]>(draft?.categories ?? existing?.categories ?? []);
  // Legacy free-text categories stay selectable so editing never drops them.
  const categoryChoices = Array.from(new Set([...categoryOptions(sellerType), ...(existing?.categories ?? [])]));
  // Tiles get a computed size: a percentage width with aspectRatio rendered
  // them 0 pt wide on iOS (the photo was picked but nothing showed).
  const [photoGridWidth, setPhotoGridWidth] = useState(0);
  const photoTileSize = photoGridWidth ? Math.min(200, Math.floor((photoGridWidth - 2 * PHOTO_GAP) / 3)) : 96;
  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    draft?.photos ?? [...(existing?.media ?? [])].filter((item) => item.type === 'image').sort((a, b) => a.sortOrder - b.sortOrder).map((media) => ({ key: media.id, media }))
  );
  // Weekly portions (dishes) or units in stock (products); '' = no limit.
  const [limitInput, setLimitInput] = useState(() => {
    if (draft) return draft.limitInput;
    const inventory = existing?.inventory;
    if (inventory?.weeklyPortions) return String(inventory.weeklyPortions);
    if (inventory && !inventory.isUnlimited) return String(inventory.quantity ?? 0);
    return '';
  });
  const [isLimited, setIsLimited] = useState(() => draft?.isLimited ?? Boolean(existing?.inventory.weeklyPortions || (existing && !existing.inventory.isUnlimited)));

  // One category per listing (a shop "aisle", a menu section…); tapping the
  // selected one again clears it.
  function selectCategory(category: string) {
    const next = categories.length === 1 && categories[0] === category ? [] : [category];
    setCategories(next);
    // The aisle decides what labelling applies (food, cosmetics, textiles…);
    // shared fields survive a change of aisle.
    const kind = productKindForCategory(next[0]);
    if (kind !== product.kind) {
      const { brand, netQuantity, variantLabel, variants, minimumAge } = product;
      setProduct(emptyProductDetails(kind, { brand, netQuantity, variantLabel, variants, minimumAge }));
    }
  }
  const [hasVideo, setHasVideo] = useState(draft?.hasVideo ?? Boolean(existing?.linkedVideoUrl));
  const [dishMode, setDishMode] = useState<DishMode>(draft?.dishMode ?? (existing?.dishId ? 'catalog-picked' : 'none'));
  const [selectedDishId, setSelectedDishId] = useState<string | undefined>(draft ? draft.selectedDishId : existing?.dishId);
  const [newDishCuisine, setNewDishCuisine] = useState<Cuisine | undefined>(draft ? draft.newDishCuisine : currentSellerProfile?.cuisineSpecialties[0]);
  // Condiments are no longer asked (they doubled the ingredients and buyers
  // never saw them); existing ones are kept as they are when saving.
  const [condimentInputs, setCondimentInputs] = useState<string[]>(draft?.condimentInputs ?? existing?.condiments.map((entry) => entry.nameSnapshot) ?? []);
  const [food, setFood] = useState<FoodDetails>(draft?.food ?? existing?.food ?? emptyFoodDetails());
  const needsFood = listingNeedsFoodDetails(type, categories);
  const [options, setOptions] = useState<OptionGroup[]>(draft?.options ?? existing?.options ?? []);
  const [availability, setAvailability] = useState<ListingAvailability | undefined>(draft ? draft.availability : existing?.availability);
  // From when the courier may come (AoSell delivery) or the seller starts delivering. Admin only.
  const [handoverInput, setHandoverInput] = useState(draft?.handoverInput ?? existing?.availability?.handoverFrom ?? '');
  const [product, setProduct] = useState<ProductDetails>(
    () => draft?.product ?? existing?.product ?? emptyProductDetails(productKindForCategory(existing?.categories[0]))
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isSaved = useRef(false);

  // Keep what was typed on the device (new listings only), a moment after each change.
  const draftToKeep: ListingDraft | undefined = draftSellerId
    ? {
        version: 1,
        stepIndex,
        title,
        description,
        priceInput,
        type,
        deliveryMode,
        city,
        countryCode,
        status,
        tags,
        categories,
        photos: photos.flatMap((item) => (item.local ? [{ key: item.key, local: item.local }] : [])),
        limitInput,
        isLimited,
        hasVideo,
        dishMode,
        selectedDishId,
        newDishCuisine,
        condimentInputs,
        food,
        options,
        availability,
        handoverInput,
        product,
      }
    : undefined;
  const draftJson = draftToKeep ? JSON.stringify(draftToKeep) : '';
  useEffect(() => {
    if (!draftSellerId || !draftJson) return;
    const timer = setTimeout(() => {
      if (!isSaved.current) void saveListingDraft(draftSellerId, JSON.parse(draftJson) as ListingDraft);
    }, 400);
    return () => clearTimeout(timer);
  }, [draftSellerId, draftJson]);

  const isMeal = type === 'meal';
  const steps: StepKey[] = ['dish', 'photos', 'price', ...(needsFood || type === 'product' ? (['details'] as const) : []), 'availability', 'publish'];
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLastStep = step === 'publish';
  const priceCents = parseEuroInput(priceInput);
  const foodIssueText = useFoodIssueText();
  // What stops a food listing from going live (shown on the summary, not blocking a draft).
  const foodError = needsFood ? validateFoodDetails(food).find((issue) => issue.severity === 'error') : undefined;
  const productBlocked = type === 'product' && !canPublishProduct(product);
  const publishProblem = (key: StepKey) =>
    key === 'details' ? (foodError ? foodIssueText(foodError) : productBlocked ? t('product.publishBlocked') : '') : '';

  function stepTitle(key: StepKey) {
    switch (key) {
      case 'dish':
        return t(isMeal ? 'listingWizard.steps.dish' : 'listingWizard.steps.item');
      case 'price':
        return t(isMeal ? 'listingWizard.steps.price' : 'listingWizard.steps.priceProduct');
      case 'details':
        return t(type === 'product' ? 'listingWizard.steps.detailsProduct' : 'listingWizard.steps.details');
      default:
        return t(`listingWizard.steps.${key}`);
    }
  }

  function stepIntro(key: StepKey) {
    if (key === 'price' && !isMeal) return t('listingWizard.intro.priceProduct');
    if (key === 'details' && type === 'product') return t('listingWizard.intro.detailsProduct');
    return t(`listingWizard.intro.${key}`);
  }

  function handlePickDish(dish: Dish) {
    setDishMode('catalog-picked');
    setSelectedDishId(dish.id);
    setTitle(dish.name);
    setDescription(dish.description);
    // A catalog dish linked to a reference dish pre-fills the allergen
    // declaration, unless the seller already wrote one.
    if (dish.referenceDishKey && isDishKey(dish.referenceDishKey) && !food.ingredientKeys.length && !food.extraIngredients.length) {
      setFood({ ...foodDetailsFromDish(dish.referenceDishKey), portion: food.portion, preparation: food.preparation });
    }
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

  /** What blocks leaving a step, or '' when it is complete. */
  function stepProblem(key: StepKey): string {
    if (key === 'dish') {
      if (title.trim().length < 4) return t('listingWizard.titleInvalid');
      if (description.trim().length < 20) return t('listingWizard.descriptionInvalid');
      if (dishMode === 'creating-new' && !newDishCuisine) return t('listingWizard.cuisineRequired');
    }
    if (key === 'price') {
      if (priceCents === null) return t('listingWizard.priceInvalid');
      if (isLimited) {
        const limit = Number(limitInput);
        if (!Number.isInteger(limit) || limit < (isMeal ? 1 : 0)) return t(isMeal ? 'listingWizard.portionsInvalid' : 'listingWizard.stockInvalid');
      }
      if (isMeal && validateOptionGroups(options).length) return t('options.fixBeforeSaving');
    }
    if (key === 'availability' && isMeal && !parseClockTime(handoverInput)) {
      return t(deliveryMode === 'aosell' ? 'listingWizard.handoverCourierInvalid' : 'listingWizard.handoverSellerInvalid');
    }
    return '';
  }

  function goTo(index: number) {
    setError('');
    setStepIndex(Math.max(0, Math.min(index, steps.length - 1)));
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function handleNext() {
    const problem = stepProblem(step);
    if (problem) {
      setError(problem);
      return;
    }
    goTo(stepIndex + 1);
  }

  function inventoryToSave(): Inventory {
    const limit = Math.max(0, Math.round(Number(limitInput) || 0));
    if (isMeal) {
      // Dishes are cooked to order: limited by portions per week, not by a stock.
      return isLimited ? { isUnlimited: true, weeklyPortions: Math.max(1, limit) } : { isUnlimited: true };
    }
    return isLimited ? { isUnlimited: false, quantity: limit } : { isUnlimited: true };
  }

  async function handleAddPhotos() {
    setError('');
    try {
      const picked = await pickListingPhotos(MAX_LISTING_PHOTOS - photos.length);
      if (picked.length) {
        setPhotos((current) => [...current, ...picked.map((local, index) => ({ key: `local-${Date.now()}-${index}`, local }))].slice(0, MAX_LISTING_PHOTOS));
      }
    } catch (pickError) {
      setError((pickError as Error).message === 'permission' ? t('listingWizard.photoPermission') : t('listingEditor.invalid'));
    }
  }

  async function handleSave() {
    // Re-check every step: a seller editing can jump straight to the end.
    for (const [index, key] of steps.entries()) {
      const problem = stepProblem(key);
      if (problem) {
        goTo(index);
        setError(problem);
        return;
      }
    }

    const parsed = listingSchema.safeParse({
      title: title.trim(),
      description: description.trim(),
      amountCents: priceCents ?? 0,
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

    // Food can't go live without a confirmed, consistent allergen declaration.
    if (needsFood && parsed.data.status === 'active' && !canPublishFood(food)) {
      setError(foodError ? `${t('food.publishBlocked')} ${foodIssueText(foodError)}` : t('food.publishBlocked'));
      return;
    }

    // Products need the labelling the law requires for their kind before going live.
    if (type === 'product' && parsed.data.status === 'active' && !canPublishProduct(product)) {
      setError(t('product.publishBlocked'));
      return;
    }

    const dishSelection =
      dishMode === 'catalog-picked' && selectedDishId
        ? ({ kind: 'existing', dishId: selectedDishId } as const)
        : dishMode === 'creating-new' && newDishCuisine
          ? ({ kind: 'new', cuisine: newDishCuisine, name: parsed.data.title, description: parsed.data.description } as const)
          : ({ kind: 'none' } as const);

    setError('');
    setIsSubmitting(true);
    try {
      const savedPhotos = photos.filter((item) => item.media).map((item) => item.media as ListingMedia);
      const result = await saveListing({ id: existing?.id, ...parsed.data, dishSelection, condimentInputs,
        // With variants, the listing price is the "from" price and variants add a delta.
        amountCents: type === 'product' && product.variants.length ? fromPriceCents(parsed.data.amountCents, product.variants) : parsed.data.amountCents,
        product: type === 'product' ? product : undefined,
        food: needsFood ? foodWithConfirmation(food) : undefined,
        options: isMeal ? options : [],
        availability: isMeal ? { ...availability, handoverFrom: parseClockTime(handoverInput) } : undefined,
        inventory: inventoryToSave(),
        media: savedPhotos,
      });

      if (!result) return;

      // New photos go up once the listing exists (storage.rules checks its owner).
      if (photos.some((item) => item.local)) {
        setIsUploading(true);
        const media: ListingMedia[] = [];
        for (const [index, item] of photos.entries()) {
          media.push(item.media ?? (await uploadListingPhoto(result.id, item.local as PickedPhoto, index, result.title)));
        }
        await setListingMedia(result, media);
      }

      if (draftSellerId) {
        isSaved.current = true;
        await clearListingDraft(draftSellerId);
      }
      router.replace('/seller-center');
    } catch {
      setError(t('listingEditor.invalid'));
    } finally {
      setIsUploading(false);
      setIsSubmitting(false);
    }
  }

  return (
    <AppScreen scrollRef={scrollRef}>
      <View style={styles.scroll}>
        {/* Progress */}
        <View style={styles.progressBlock}>
          <Text style={[styles.eyebrow, { color: theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily }]}>
            {(existing ? t('listingEditor.editTitle') : t('listingEditor.createTitle')).toUpperCase()} · {t('listingWizard.stepOf', { current: stepIndex + 1, total: steps.length })}
          </Text>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 1, max: steps.length, now: stepIndex + 1 }}
            style={styles.segments}>
            {steps.map((key, index) => (
              <Pressable
                key={key}
                accessibilityLabel={stepTitle(key)}
                // Going back is always allowed; going forward only when editing (every step already filled once).
                disabled={!existing && index > stepIndex}
                onPress={() => goTo(index)}
                style={[
                  styles.segment,
                  { backgroundColor: index <= stepIndex ? theme.colors.accent : theme.colors.border, borderRadius: theme.radii.pill },
                ]}
              />
            ))}
          </View>
          <Text accessibilityRole="header" style={[styles.stepTitle, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
            {stepTitle(step)}
          </Text>
          <Text style={[styles.stepIntro, { color: theme.colors.textMuted }]}>{stepIntro(step)}</Text>
        </View>

        {draft ? (
          <View style={[styles.draftBanner, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
            <SymbolView tintColor={theme.colors.textMuted} size={16} name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }} />
            <Text style={[styles.draftText, { color: theme.colors.textMuted }]}>{t('listingWizard.draftRestored')}</Text>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onStartOver}>
              <Text style={[styles.draftAction, { color: theme.colors.accentText }]}>{t('listingWizard.startOver')}</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
          {step === 'dish' ? (
            <>
              {listingTypes.length > 1 ? (
                <View style={styles.row}>
                  {listingTypes.map((option) => (
                    <AppButton key={option} label={getListingTypeLabel(option)} variant={type === option ? 'secondary' : 'ghost'} onPress={() => setType(option)} />
                  ))}
                </View>
              ) : null}

              {isMeal ? (
                <View style={[styles.dishSection, { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
                  <DishCatalogPanel
                    cuisines={currentSellerProfile.cuisineSpecialties}
                    dishes={dishes}
                    condiments={condiments}
                    onPick={handlePickDish}
                    onStartNewDish={handleStartNewDish}
                  />
                  {dishMode === 'creating-new' ? (
                    <SellerUiProvider theme={theme} locale={locale}>
                      <CuisinePicker
                        label={t('cuisinePicker.label')}
                        value={newDishCuisine ? [newDishCuisine] : []}
                        onChange={(next) => setNewDishCuisine(next[0])}
                        suggestions={currentSellerProfile.cuisineSpecialties}
                        onAddSuggestions={(added) => {
                          // Not blocking: the dish keeps its cuisine even if this write fails.
                          addCuisineSpecialties(added).catch(() => undefined);
                        }}
                      />
                    </SellerUiProvider>
                  ) : null}
                </View>
              ) : null}

              <AppInput label={t('common.title')} value={title} onChangeText={setTitle} />
              <AppInput label={t('common.description')} value={description} onChangeText={setDescription} multiline />

              <View style={styles.block}>
                <View style={styles.blockHeader}>
                  <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                    {t(`listingEditor.categoryTitle.${sellerType}`)}
                  </Text>
                  {sellerType === 'shop' ? (
                    <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingEditor.shopAisles')}</Text>
                  ) : null}
                </View>
                <View accessibilityRole="radiogroup" style={styles.categoryGrid}>
                  {categoryChoices.map((category) => {
                    const on = categories.includes(category);
                    return (
                      <Pressable
                        key={category}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        onPress={() => selectCategory(category)}
                        style={[
                          styles.categoryOption,
                          {
                            borderRadius: theme.radii.lg,
                            borderColor: on ? theme.colors.text : theme.colors.border,
                            borderWidth: on ? 2 : 1,
                            backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
                          },
                        ]}>
                        {sellerType === 'shop' ? (
                          <View style={[styles.categoryDot, { backgroundColor: isNonFoodCategory(category) ? theme.colors.textMuted : theme.colors.accent }]} />
                        ) : null}
                        <Text
                          numberOfLines={2}
                          style={[styles.categoryText, { color: theme.colors.text, fontFamily: on ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>
                          {getCategoryLabel(category)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          ) : null}

          {step === 'photos' ? (
            <>
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                {t('listingWizard.photosCount', { count: photos.length, max: MAX_LISTING_PHOTOS })}
              </Text>
              {photos.length ? (
                <View style={styles.photoGrid} onLayout={(event) => setPhotoGridWidth(event.nativeEvent.layout.width)}>
                  {photos.map((item, index) => (
                    <View key={item.key} style={[styles.photoTile, { width: photoTileSize, height: photoTileSize, borderRadius: theme.radii.md, backgroundColor: theme.colors.imagePlaceholder }]}>
                      <Image contentFit="cover" source={{ uri: item.local?.uri ?? item.media?.url }} style={StyleSheet.absoluteFillObject} />
                      {index === 0 ? (
                        <View style={[styles.coverBadge, { backgroundColor: theme.colors.accent }]}>
                          <Text style={[styles.coverBadgeText, { color: theme.colors.onAccent, fontFamily: theme.typography.micro.fontFamily }]}>
                            {t('listingWizard.cover')}
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t('listingWizard.makeCover')}
                          onPress={() => setPhotos((current) => [item, ...current.filter((other) => other.key !== item.key)])}
                          style={[styles.coverBadge, { backgroundColor: onPhoto.chip }]}>
                          <Text style={[styles.coverBadgeText, { color: onPhoto.text, fontFamily: theme.typography.micro.fontFamily }]}>
                            {t('listingWizard.makeCover')}
                          </Text>
                        </Pressable>
                      )}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('listingWizard.removePhoto')}
                        hitSlop={8}
                        onPress={() => setPhotos((current) => current.filter((other) => other.key !== item.key))}
                        style={[styles.removePhoto, { backgroundColor: onPhoto.chip }]}>
                        <SymbolView tintColor={onPhoto.text} size={14} name={{ ios: 'xmark', android: 'close', web: 'close' }} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={[styles.photoEmpty, { borderColor: theme.colors.borderStrong, borderRadius: theme.radii.lg }]}>
                  <SymbolView tintColor={theme.colors.textMuted} size={32} name={{ ios: 'photo.on.rectangle', android: 'add_photo_alternate', web: 'add_photo_alternate' }} />
                  <Text style={[styles.hint, { color: theme.colors.textMuted, textAlign: 'center' }]}>{t('listingWizard.noPhotoHint')}</Text>
                </View>
              )}
              {photos.length < MAX_LISTING_PHOTOS ? (
                <AppButton label={t('listingWizard.addPhotos')} variant="secondary" onPress={() => void handleAddPhotos()} />
              ) : null}
            </>
          ) : null}

          {step === 'price' ? (
            <>
              <AppInput
                label={t('listingWizard.priceLabel')}
                value={priceInput}
                onChangeText={setPriceInput}
                placeholder={t('listingWizard.pricePlaceholder')}
                inputMode="decimal"
                keyboardType="decimal-pad"
                valid={priceCents !== null && priceCents > 0}
                validMessage={priceCents ? formatMoney({ amountCents: priceCents, currency: 'EUR' }) : undefined}
              />
              {type === 'product' && product.variants.length ? (
                <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('product.priceFromVariants')}</Text>
              ) : null}

              <View style={styles.block}>
                <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                  {t(isMeal ? 'listingWizard.portionsTitle' : 'listingWizard.stockTitle')}
                </Text>
                {isMeal ? <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingWizard.portionsHint')}</Text> : null}
                <View style={styles.row}>
                  <AppButton
                    label={t(isMeal ? 'listingWizard.portionsUnlimited' : 'listingWizard.stockUnlimited')}
                    variant={!isLimited ? 'secondary' : 'ghost'}
                    onPress={() => setIsLimited(false)}
                  />
                  <AppButton
                    label={t(isMeal ? 'listingWizard.portionsLimited' : 'listingWizard.stockLimited')}
                    variant={isLimited ? 'secondary' : 'ghost'}
                    onPress={() => setIsLimited(true)}
                  />
                </View>
                {isLimited ? (
                  <AppInput
                    label={t(isMeal ? 'listingWizard.portionsLabel' : 'listingWizard.stockLabel')}
                    value={limitInput}
                    onChangeText={(value) => setLimitInput(value.replace(/[^0-9]/g, ''))}
                    placeholder={isMeal ? '20' : '10'}
                    inputMode="numeric"
                    keyboardType="number-pad"
                  />
                ) : null}
              </View>

              {isMeal ? <OptionGroupsEditor value={options} onChange={setOptions} /> : null}
            </>
          ) : null}

          {step === 'details' ? (
            <>
              {needsFood ? <FoodDeclarationEditor value={food} onChange={setFood} /> : null}
              {type === 'product' ? <ProductDetailsEditor value={product} onChange={setProduct} priceCents={priceCents ?? 0} title={title} /> : null}
            </>
          ) : null}

          {step === 'availability' ? (
            <>
              {isMeal ? <AvailabilityEditor value={availability} onChange={setAvailability} /> : null}
              <View style={styles.block}>
                <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                  {t('sellerProfileScreen.delivery')}
                </Text>
                <View style={styles.row}>
                  {deliveryModes.map((option) => (
                    <AppButton key={option} label={getDeliveryModeLabel(option)} variant={deliveryMode === option ? 'secondary' : 'ghost'} onPress={() => setDeliveryMode(option)} />
                  ))}
                </View>
              </View>
              {isMeal ? (
                <View style={styles.block}>
                  <AppInput
                    label={t(deliveryMode === 'aosell' ? 'listingWizard.handoverCourier' : 'listingWizard.handoverSeller')}
                    value={handoverInput}
                    onChangeText={setHandoverInput}
                    placeholder="12:00"
                    keyboardType="numbers-and-punctuation"
                  />
                  <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingWizard.handoverHint')}</Text>
                </View>
              ) : null}
              <View style={styles.row}>
                <View style={styles.grow}>
                  <AppInput label={t('common.city')} value={city} onChangeText={setCity} />
                </View>
                <View style={styles.countryField}>
                  <AppInput label={t('common.countryCode')} value={countryCode} onChangeText={setCountryCode} autoCapitalize="characters" />
                </View>
              </View>
              <AppInput label={t('common.tags')} value={tags} onChangeText={setTags} placeholder={t('listingEditor.tagsPlaceholder')} />
              <AppButton
                label={hasVideo ? t('listingEditor.videoIncluded') : t('listingEditor.addOptionalVideo')}
                variant={hasVideo ? 'secondary' : 'ghost'}
                onPress={() => setHasVideo((current) => !current)}
              />
            </>
          ) : null}

          {step === 'publish' ? (
            <>
              <View style={[styles.summary, { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
                {photos[0] ? (
                  <Image
                    contentFit="cover"
                    source={{ uri: photos[0].local?.uri ?? photos[0].media?.url }}
                    style={[styles.summaryImage, { borderRadius: theme.radii.md }]}
                  />
                ) : null}
                <View style={styles.summaryCopy}>
                  <Text style={[styles.summaryTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]} numberOfLines={2}>
                    {title}
                  </Text>
                  <Text style={[styles.summaryPrice, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                    {formatMoney({ amountCents: priceCents ?? 0, currency: 'EUR' })}
                  </Text>
                  <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                    {[
                      t('listingWizard.summaryPhotos', { count: photos.length }),
                      isLimited
                        ? t(isMeal ? 'listingWizard.summaryPortions' : 'listingWizard.summaryStock', { count: Number(limitInput) || 0 })
                        : t(isMeal ? 'listingWizard.summaryUnlimited' : 'listingWizard.stockUnlimited'),
                      categories[0] ? getCategoryLabel(categories[0]) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </View>

              <View style={styles.summarySteps}>
                {steps.slice(0, -1).map((key, index) => {
                  const problem = publishProblem(key);
                  return (
                  <Pressable key={key} accessibilityRole="button" onPress={() => goTo(index)} style={[styles.summaryStep, { borderBottomColor: theme.colors.border }]}>
                    {problem ? (
                      <SymbolView tintColor={theme.colors.error} size={16} name={{ ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' }} />
                    ) : (
                      <SymbolView tintColor={theme.colors.success} size={16} name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} />
                    )}
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.summaryStepText, { flex: 0, color: theme.colors.text }]}>{stepTitle(key)}</Text>
                      {problem ? <Text style={[styles.hint, { color: theme.colors.error }]}>{problem}</Text> : null}
                    </View>
                    <Text style={[styles.summaryEdit, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>
                      {t('listingWizard.edit')}
                    </Text>
                  </Pressable>
                  );
                })}
              </View>

              {needsFood && allergensKnown(food) ? (
                <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingWizard.allergenConfirmNote')}</Text>
              ) : null}

              <View style={styles.block}>
                {canPublish ? (
                  <AppButton
                    label={t('listingWizard.publishNow')}
                    variant={status === 'active' ? 'secondary' : 'ghost'}
                    onPress={() => setStatus('active')}
                  />
                ) : null}
                <AppButton label={t('listingWizard.keepDraft')} variant={status === 'draft' ? 'secondary' : 'ghost'} onPress={() => setStatus('draft')} />
                {existing ? (
                  <>
                    <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingWizard.otherStatuses')}</Text>
                    <View style={styles.row}>
                      {statusOptions
                        .filter((option) => option !== 'active' && option !== 'draft')
                        .map((option) => (
                          <AppButton key={option} label={getListingStatusLabel(option)} variant={status === option ? 'secondary' : 'ghost'} onPress={() => setStatus(option)} />
                        ))}
                    </View>
                  </>
                ) : null}
                {!canPublish ? (
                  <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingEditor.pendingReviewHint')}</Text>
                ) : null}
              </View>
            </>
          ) : null}

          {error ? (
            <Text accessibilityRole="alert" style={[styles.error, { color: theme.colors.error }]}>
              {error}
            </Text>
          ) : null}
        </View>

        {/* Navigation */}
        <View style={styles.nav}>
          {stepIndex > 0 ? (
            <View style={styles.navButton}>
              <AppButton fullWidth label={t('listingWizard.back')} variant="ghost" onPress={() => goTo(stepIndex - 1)} />
            </View>
          ) : null}
          <View style={styles.navButton}>
            {isLastStep ? (
              <AppButton
                fullWidth
                loading={isSubmitting}
                loadingLabel={isUploading ? t('listingWizard.uploadingPhotos') : undefined}
                disabled={isSubmitting}
                label={existing ? t('listingEditor.saveChanges') : status === 'active' ? t('listingEditor.publishListing') : t('listingWizard.keepDraft')}
                onPress={() => void handleSave()}
              />
            ) : (
              <AppButton fullWidth label={t('listingWizard.next')} onPress={handleNext} />
            )}
          </View>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  draftBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  draftText: { flex: 1, fontSize: 13, lineHeight: 18 },
  draftAction: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  scroll: { gap: 16 },
  progressBlock: { gap: 8 },
  eyebrow: { fontSize: 11, lineHeight: 14, letterSpacing: 0.4 },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 6 },
  stepTitle: { fontSize: 22, lineHeight: 28, marginTop: 4 },
  stepIntro: { fontSize: 14, lineHeight: 20 },
  panel: { borderWidth: 1, padding: 20, gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  grow: { flex: 1, minWidth: 160 },
  countryField: { width: 110 },
  dishSection: { borderWidth: 1, padding: 16, gap: 16 },
  block: { gap: 10 },
  blockHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryOption: { flexBasis: '47%', flexGrow: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  categoryText: { flex: 1, fontSize: 13, lineHeight: 17 },
  label: { fontSize: 14, lineHeight: 19 },
  hint: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 13, lineHeight: 18 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: PHOTO_GAP },
  photoTile: { overflow: 'hidden' },
  coverBadge: { position: 'absolute', left: 6, bottom: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  coverBadgeText: { fontSize: 11, lineHeight: 14 },
  removePhoto: { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  photoEmpty: { borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: 32, paddingHorizontal: 16, alignItems: 'center', gap: 10 },
  summary: { borderWidth: 1, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' },
  summaryImage: { width: 72, height: 72 },
  summaryCopy: { flex: 1, gap: 2 },
  summaryTitle: { fontSize: 16, lineHeight: 22 },
  summaryPrice: { fontSize: 15, lineHeight: 20 },
  summarySteps: { gap: 0 },
  summaryStep: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  summaryStepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  summaryEdit: { fontSize: 13, lineHeight: 18 },
  nav: { flexDirection: 'row', gap: 12 },
  navButton: { flex: 1 },
});
