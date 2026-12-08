import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getCuisineLabel, getDeliveryModeLabel } from '@/lib/i18n';
import { categoryOptions, getCategoryLabel, SELLER_TYPE_ORDER, SELLER_TYPE_RULES } from '@/lib/seller-types';
import { useLocale } from '@/hooks/use-locale';
import { cuisineOptions, sellerProfileSchema } from '@/lib/validations/seller-profile';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';
import type { Cuisine, SellerType } from '@/types/domain';

const deliveryModes = ['aosell', 'seller'] as const;

const TYPE_ICONS = {
  individual: { ios: 'house', android: 'home', web: 'home' },
  restaurant: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  shop: { ios: 'storefront', android: 'storefront', web: 'storefront' },
} as const satisfies Record<SellerType, unknown>;

const FIELD_ERRORS: Record<string, string> = {
  brandName: 'sellerOnboarding.errors.brandTooShort',
  description: 'sellerOnboarding.errors.descriptionTooShort',
  city: 'sellerOnboarding.errors.cityTooShort',
  countryCode: 'sellerOnboarding.errors.countryCodeInvalid',
  deliveryModes: 'sellerOnboarding.errors.deliveryRequired',
};

export default function SellerOnboardingScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { currentUser, currentSellerProfile, createSellerProfile } = useAosell();

  // Someone already posting as an individual can only upgrade to a business.
  const isUpgrade = currentSellerProfile?.type === 'individual';
  const offeredTypes = isUpgrade ? SELLER_TYPE_ORDER.filter((option) => option !== 'individual') : SELLER_TYPE_ORDER;

  const [type, setType] = useState<SellerType>(offeredTypes[0]);
  const [brandName, setBrandName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState(currentSellerProfile?.city ?? DEFAULT_CITY);
  const [countryCode, setCountryCode] = useState(currentSellerProfile?.countryCode ?? DEFAULT_COUNTRY_CODE);
  const [selectedDeliveryModes, setSelectedDeliveryModes] = useState<string[]>(currentSellerProfile?.deliveryModes ?? ['aosell']);
  const [cuisineSpecialties, setCuisineSpecialties] = useState<Cuisine[]>(currentSellerProfile?.cuisineSpecialties ?? []);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!currentUser) {
    return (
      <AppScreen>
        <EmptyState title={t('sellerOnboarding.noAccountTitle')} description={t('sellerOnboarding.noAccountDescription')} />
        <AppButton
          label={t('common.createSellerAccount')}
          onPress={() =>
            router.replace({ pathname: '/auth', params: { mode: 'signup', role: 'seller', returnTo: '/seller-onboarding' } })
          }
        />
      </AppScreen>
    );
  }

  if (currentSellerProfile && !isUpgrade) {
    return (
      <AppScreen>
        <EmptyState title={t('sellerOnboarding.alreadyBusinessTitle')} description={t('sellerOnboarding.alreadyBusinessDescription')} />
        <AppButton label={t('profileScreen.openSellerSpace')} onPress={() => router.replace('/seller-center')} />
      </AppScreen>
    );
  }

  const rules = SELLER_TYPE_RULES[type];
  const sellsFood = rules.listingTypes.includes('meal');

  function toggleDeliveryMode(mode: string) {
    setSelectedDeliveryModes((current) => (current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode]));
  }

  function toggleCuisine(cuisine: Cuisine) {
    setCuisineSpecialties((current) => (current.includes(cuisine) ? current.filter((item) => item !== cuisine) : [...current, cuisine]));
  }

  async function handleSubmit() {
    const parsed = sellerProfileSchema.safeParse({
      type,
      brandName,
      description,
      city,
      countryCode,
      deliveryModes: selectedDeliveryModes,
      // Cuisine origins only make sense for sellers who cook.
      cuisineSpecialties: sellsFood ? cuisineSpecialties : [],
    });

    if (!parsed.success) {
      const field = String(parsed.error.issues[0]?.path[0] ?? '');
      setError(t(FIELD_ERRORS[field] ?? 'sellerOnboarding.invalid'));
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const profile = await createSellerProfile(parsed.data);
      if (profile) {
        router.replace('/seller-center');
      } else {
        setError(t('sellerOnboarding.invalid'));
      }
    } catch (nextError) {
      setError(getFriendlyAuthError(nextError));
    } finally {
      setIsSubmitting(false);
    }
  }

  const panelStyle = [styles.panel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }];
  const headingStyle = [styles.heading, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }];

  return (
    <AppScreen>
      <SectionTitle
        eyebrow={t('sellerOnboarding.eyebrow')}
        title={t(isUpgrade ? 'sellerOnboarding.upgradeTitle' : 'sellerOnboarding.title')}
        description={t(isUpgrade ? 'sellerOnboarding.upgradeDescription' : 'sellerOnboarding.description')}
      />

      <View style={styles.typeList}>
        {offeredTypes.map((option) => {
          const selected = option === type;
          const needsReview = SELLER_TYPE_RULES[option].requiresApproval;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                setType(option);
                setError('');
              }}
              style={[
                styles.typeCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: selected ? theme.colors.text : theme.colors.border,
                  borderWidth: selected ? 2 : 1,
                  borderRadius: theme.radii.lg,
                },
              ]}>
              <View style={[styles.typeIcon, { backgroundColor: selected ? theme.colors.text : theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
                <SymbolView tintColor={selected ? theme.colors.background : theme.colors.text} size={22} name={TYPE_ICONS[option]} />
              </View>
              <View style={styles.typeCopy}>
                <Text style={[styles.typeTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                  {t(`sellerOnboarding.types.${option}.title`)}
                </Text>
                <Text style={[styles.bodySmall, { color: theme.colors.textMuted }]}>{t(`sellerOnboarding.types.${option}.description`)}</Text>
                <Text
                  style={[
                    styles.typeBadge,
                    { color: needsReview ? theme.colors.warning : theme.colors.success, fontFamily: theme.typography.label.fontFamily },
                  ]}>
                  {t(needsReview ? 'sellerOnboarding.badgeReviewed' : 'sellerOnboarding.badgeInstant')}
                </Text>
              </View>
              <View style={[styles.radio, { borderColor: selected ? theme.colors.text : theme.colors.borderStrong }]}>
                {selected ? <View style={[styles.radioDot, { backgroundColor: theme.colors.text }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={panelStyle}>
        <Text style={headingStyle}>{t('sellerOnboarding.youCanSell')}</Text>
        <View style={styles.row}>
          {categoryOptions(type).map((category) => (
            <View key={category} style={[styles.chip, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.pill }]}>
              <Text style={[styles.chipText, { color: theme.colors.text }]}>{getCategoryLabel(category)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={panelStyle}>
        <AppInput
          label={t(`sellerOnboarding.types.${type}.nameLabel`)}
          value={brandName}
          onChangeText={setBrandName}
          placeholder={t(`sellerOnboarding.types.${type}.namePlaceholder`)}
        />
        <AppInput
          label={t('sellerOnboarding.descriptionLabel')}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder={t(`sellerOnboarding.types.${type}.descriptionPlaceholder`)}
        />

        {sellsFood ? (
          <View style={styles.block}>
            <Text style={headingStyle}>{t('sellerOnboarding.cuisineSpecialtiesTitle')}</Text>
            <Text style={[styles.bodySmall, { color: theme.colors.textMuted }]}>{t('sellerOnboarding.cuisineSpecialtiesHint')}</Text>
            <View style={styles.row}>
              {cuisineOptions.map((cuisine) => (
                <AppButton
                  key={cuisine}
                  label={getCuisineLabel(cuisine)}
                  variant={cuisineSpecialties.includes(cuisine) ? 'secondary' : 'ghost'}
                  onPress={() => toggleCuisine(cuisine)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.row}>
          <AppInput label={t('common.city')} value={city} onChangeText={setCity} />
          <AppInput label={t('common.countryCode')} value={countryCode} onChangeText={setCountryCode} />
        </View>

        <View style={styles.block}>
          <Text style={headingStyle}>{t('sellerOnboarding.deliveryTitle')}</Text>
          <View style={styles.row}>
            {deliveryModes.map((mode) => (
              <AppButton
                key={mode}
                label={getDeliveryModeLabel(mode)}
                variant={selectedDeliveryModes.includes(mode) ? 'secondary' : 'ghost'}
                onPress={() => toggleDeliveryMode(mode)}
              />
            ))}
          </View>
        </View>

        {rules.requiresApproval ? (
          <View style={[styles.notice, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
            <SymbolView tintColor={theme.colors.warning} size={18} name={{ ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' }} />
            <Text style={[styles.bodySmall, styles.noticeText, { color: theme.colors.text }]}>{t('sellerOnboarding.reviewNotice')}</Text>
          </View>
        ) : null}

        {error ? <Text style={[styles.bodySmall, { color: theme.colors.error }]}>{error}</Text> : null}
        <AppButton
          fullWidth
          disabled={isSubmitting}
          label={t(rules.requiresApproval ? 'sellerOnboarding.submitForReview' : 'sellerOnboarding.startSelling')}
          onPress={() => {
            void handleSubmit();
          }}
        />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  typeList: { gap: 12 },
  typeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  typeIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  typeCopy: { flex: 1, gap: 4 },
  typeTitle: { fontSize: 16, lineHeight: 21 },
  typeBadge: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  panel: { borderWidth: 1, padding: 20, gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, lineHeight: 18 },
  block: { gap: 8 },
  heading: { fontSize: 17, lineHeight: 22 },
  bodySmall: { fontSize: 13, lineHeight: 18 },
  notice: { flexDirection: 'row', gap: 10, padding: 12, alignItems: 'flex-start' },
  noticeText: { flex: 1 },
});
