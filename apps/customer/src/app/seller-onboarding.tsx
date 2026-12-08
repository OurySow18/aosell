import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { MaxContentWidth } from '@/constants/theme';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { cuisinesByRegion, REGION_LABELS, type AfricanRegion } from '@aosell/core/culinary/cuisines';
import { getCuisineLabel, getDeliveryModeLabel, getI18nLocale } from '@/lib/i18n';
import { categoryOptions, getCategoryLabel, SELLER_TYPE_ICONS, SELLER_TYPE_ORDER, SELLER_TYPE_RULES } from '@/lib/seller-types';
import { useLocale } from '@/hooks/use-locale';
import { sellerProfileSchema } from '@/lib/validations/seller-profile';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';
import type { Cuisine, DeliveryMode, SellerType } from '@/types/domain';

type AppTheme = ReturnType<typeof useAppTheme>;
type Step = 'type' | 'details' | 'submitted';

const deliveryModes = ['aosell', 'seller'] as const;
const CUISINE_REGION_ORDER: readonly AfricanRegion[] = ['west', 'central', 'east', 'north', 'southern', 'indianOcean', 'diaspora'];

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
  const insets = useSafeAreaInsets();
  const { currentUser, currentSellerProfile, createSellerProfile } = useAosell();

  // Someone already posting as an individual can only upgrade to a business.
  const isUpgrade = currentSellerProfile?.type === 'individual';
  const offeredTypes = isUpgrade ? SELLER_TYPE_ORDER.filter((option) => option !== 'individual') : SELLER_TYPE_ORDER;

  const [step, setStep] = useState<Step>('type');
  const [type, setType] = useState<SellerType>(offeredTypes[0]);
  const [brandName, setBrandName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState(currentSellerProfile?.city ?? DEFAULT_CITY);
  const [countryCode, setCountryCode] = useState(currentSellerProfile?.countryCode ?? DEFAULT_COUNTRY_CODE);
  const [selectedDeliveryModes, setSelectedDeliveryModes] = useState<DeliveryMode[]>(currentSellerProfile?.deliveryModes ?? ['aosell']);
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

  // The confirmation step runs after the profile became a business, so it
  // must be checked before the "already a business" guard.
  if (currentSellerProfile && !isUpgrade && step !== 'submitted') {
    return (
      <AppScreen>
        <EmptyState title={t('sellerOnboarding.alreadyBusinessTitle')} description={t('sellerOnboarding.alreadyBusinessDescription')} />
        <AppButton label={t('profileScreen.openSellerSpace')} onPress={() => router.replace('/seller-center')} />
      </AppScreen>
    );
  }

  const rules = SELLER_TYPE_RULES[type];
  const sellsFood = rules.listingTypes.includes('meal');

  function toggleDeliveryMode(mode: DeliveryMode) {
    setSelectedDeliveryModes((current) => (current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode]));
  }

  function toggleCuisine(cuisine: Cuisine) {
    setCuisineSpecialties((current) => (current.includes(cuisine) ? current.filter((item) => item !== cuisine) : [...current, cuisine]));
  }

  function goBack() {
    if (step === 'details') {
      setStep('type');
      setError('');
      return;
    }
    router.back();
  }

  async function handleSubmit() {
    const parsed = sellerProfileSchema.safeParse({
      type,
      brandName: brandName.trim(),
      description: description.trim(),
      city: city.trim(),
      countryCode: countryCode.trim(),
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
      if (!profile) {
        setError(t('sellerOnboarding.invalid'));
      } else if (rules.requiresApproval) {
        setStep('submitted');
      } else {
        router.replace('/seller-center');
      }
    } catch (nextError) {
      setError(getFriendlyAuthError(nextError));
    } finally {
      setIsSubmitting(false);
    }
  }

  const stepIndex = step === 'type' ? 1 : step === 'details' ? 2 : 3;
  const footer =
    step === 'type' ? (
      <PrimaryButton
        label={t('sellerOnboarding.continueWith', { type: t(`sellerOnboarding.types.${type}.title`) })}
        onPress={() => setStep('details')}
        theme={theme}
      />
    ) : step === 'details' ? (
      <>
        {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}
        <PrimaryButton
          disabled={isSubmitting}
          label={t(rules.requiresApproval ? 'sellerOnboarding.submitForReview' : 'sellerOnboarding.startSelling')}
          onPress={() => void handleSubmit()}
          theme={theme}
        />
      </>
    ) : (
      <>
        <PrimaryButton label={t(`sellerOnboarding.types.${type}.prepareCta`)} onPress={() => router.replace('/listing/edit/new')} theme={theme} />
        <Pressable accessibilityRole="link" onPress={() => router.replace('/seller-center')} style={styles.secondaryLink}>
          <Text style={[styles.secondaryLinkText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerOnboarding.goToSellerSpace')}
          </Text>
        </Pressable>
      </>
    );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
        <View style={[styles.topBar, styles.centered]}>
          {step !== 'submitted' ? (
            <Pressable
              accessibilityLabel={t('common.back')}
              onPress={goBack}
              style={[styles.roundButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <SymbolView tintColor={theme.colors.text} size={20} name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} />
            </Pressable>
          ) : null}
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 1, max: 3, now: stepIndex }}
            style={styles.progress}>
            {[1, 2, 3].map((index) => (
              <View
                key={index}
                style={[styles.progressSegment, { backgroundColor: index <= stepIndex ? theme.colors.accent : theme.colors.border }]}
              />
            ))}
          </View>
          <Text style={[styles.stepCount, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
            {t('sellerOnboarding.stepCount', { current: stepIndex, total: 3 })}
          </Text>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={[styles.content, styles.centered]}>
            {step === 'type' ? (
              <TypeStep
                isUpgrade={isUpgrade}
                offeredTypes={offeredTypes}
                selected={type}
                onSelect={setType}
                theme={theme}
                t={t}
              />
            ) : step === 'details' ? (
              <DetailsStep
                type={type}
                sellsFood={sellsFood}
                requiresApproval={rules.requiresApproval}
                brandName={brandName}
                setBrandName={setBrandName}
                description={description}
                setDescription={setDescription}
                city={city}
                setCity={setCity}
                countryCode={countryCode}
                setCountryCode={setCountryCode}
                cuisineSpecialties={cuisineSpecialties}
                toggleCuisine={toggleCuisine}
                selectedDeliveryModes={selectedDeliveryModes}
                toggleDeliveryMode={toggleDeliveryMode}
                theme={theme}
                t={t}
              />
            ) : (
              <SubmittedStep brandName={brandName.trim()} type={type} theme={theme} t={t} />
            )}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border, paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}>
          <View style={[styles.footerInner, styles.centered]}>{footer}</View>
        </View>
      </SafeAreaView>
    </View>
  );
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

function TypeStep({
  isUpgrade,
  offeredTypes,
  selected,
  onSelect,
  theme,
  t,
}: {
  isUpgrade: boolean;
  offeredTypes: readonly SellerType[];
  selected: SellerType;
  onSelect: (type: SellerType) => void;
  theme: AppTheme;
  t: Translate;
}) {
  return (
    <>
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
          {t(isUpgrade ? 'sellerOnboarding.upgradeTitle' : 'sellerOnboarding.title')}
        </Text>
        <Text style={[styles.lead, { color: theme.colors.textMuted }]}>
          {t(isUpgrade ? 'sellerOnboarding.upgradeDescription' : 'sellerOnboarding.description')}
        </Text>
      </View>

      <View accessibilityRole="radiogroup" style={styles.typeList}>
        {offeredTypes.map((option) => {
          const isSelected = option === selected;
          const needsReview = SELLER_TYPE_RULES[option].requiresApproval;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(option)}
              style={[
                styles.typeCard,
                isSelected ? theme.shadows.md : null,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: isSelected ? theme.colors.text : theme.colors.border,
                  borderWidth: isSelected ? 2 : 1,
                  borderRadius: theme.radii.sheet,
                },
              ]}>
              <View style={styles.typeRow}>
                <View
                  style={[
                    styles.typeIcon,
                    { backgroundColor: isSelected ? theme.colors.text : theme.colors.surfaceMuted, borderRadius: theme.radii.lg },
                  ]}>
                  <SymbolView
                    tintColor={isSelected ? theme.colors.accent : theme.colors.text}
                    size={24}
                    name={SELLER_TYPE_ICONS[option]}
                  />
                </View>
                <View style={styles.typeCopy}>
                  <Text style={[styles.typeTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                    {t(`sellerOnboarding.types.${option}.title`)}
                  </Text>
                  <Text style={[styles.body, { color: theme.colors.textMuted }]}>{t(`sellerOnboarding.types.${option}.description`)}</Text>
                  <Badge
                    label={t(needsReview ? 'sellerOnboarding.badgeReviewed' : 'sellerOnboarding.badgeInstant')}
                    tone={needsReview ? 'warning' : 'success'}
                    theme={theme}
                  />
                </View>
                <View style={[styles.radio, { borderColor: isSelected ? theme.colors.text : theme.colors.borderStrong, borderWidth: isSelected ? 7 : 2 }]} />
              </View>

              {isSelected ? (
                <View style={[styles.typeCategories, { borderTopColor: theme.colors.surfaceMuted }]}>
                  <Text style={[styles.overline, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
                    {t('sellerOnboarding.youCanSell')}
                  </Text>
                  <View style={styles.wrap}>
                    {categoryOptions(option).map((category) => (
                      <View key={category} style={[styles.chip, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.pill }]}>
                        <Text style={[styles.chipText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                          {getCategoryLabel(category)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function DetailsStep(props: {
  type: SellerType;
  sellsFood: boolean;
  requiresApproval: boolean;
  brandName: string;
  setBrandName: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  city: string;
  setCity: (value: string) => void;
  countryCode: string;
  setCountryCode: (value: string) => void;
  cuisineSpecialties: Cuisine[];
  toggleCuisine: (cuisine: Cuisine) => void;
  selectedDeliveryModes: DeliveryMode[];
  toggleDeliveryMode: (mode: DeliveryMode) => void;
  theme: AppTheme;
  t: Translate;
}) {
  const { type, theme, t } = props;
  const sectionStyle = [styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.sheet }];
  const sectionTitleStyle = [styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }];

  return (
    <>
      <View style={styles.titleBlock}>
        <View style={[styles.typePill, { backgroundColor: theme.colors.text, borderRadius: theme.radii.pill }]}>
          <SymbolView tintColor={theme.colors.accent} size={14} name={SELLER_TYPE_ICONS[type]} />
          <Text style={[styles.typePillText, { color: theme.colors.accent, fontFamily: theme.typography.label.fontFamily }]}>
            {t(`sellerOnboarding.types.${type}.title`)}
          </Text>
        </View>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
          {t(`sellerOnboarding.types.${type}.detailsTitle`)}
        </Text>
      </View>

      <View style={sectionStyle}>
        <Field
          label={t(`sellerOnboarding.types.${type}.nameLabel`)}
          value={props.brandName}
          onChangeText={props.setBrandName}
          placeholder={t(`sellerOnboarding.types.${type}.namePlaceholder`)}
          theme={theme}
        />
        <Field
          label={t('sellerOnboarding.descriptionLabel')}
          value={props.description}
          onChangeText={props.setDescription}
          placeholder={t(`sellerOnboarding.types.${type}.descriptionPlaceholder`)}
          multiline
          theme={theme}
        />
        <View style={styles.fieldRow}>
          <View style={styles.fieldWide}>
            <Field label={t('common.city')} value={props.city} onChangeText={props.setCity} theme={theme} />
          </View>
          <View style={styles.fieldNarrow}>
            <Field label={t('common.countryCode')} value={props.countryCode} onChangeText={props.setCountryCode} autoCapitalize="characters" maxLength={2} theme={theme} />
          </View>
        </View>
      </View>

      {props.sellsFood ? (
        <View style={sectionStyle}>
          <View style={styles.sectionHeader}>
            <Text style={sectionTitleStyle}>{t('sellerOnboarding.cuisineSpecialtiesTitle')}</Text>
            <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('sellerOnboarding.optional')}</Text>
          </View>
          {CUISINE_REGION_ORDER.map((region) => (
          <View key={region} style={{ gap: 8 }}>
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{REGION_LABELS[region][getI18nLocale()]}</Text>
          <View style={styles.wrap}>
            {cuisinesByRegion(region).map((cuisine) => {
              const on = props.cuisineSpecialties.includes(cuisine);
              return (
                <Pressable
                  key={cuisine}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => props.toggleCuisine(cuisine)}
                  style={[
                    styles.toggleChip,
                    {
                      borderRadius: theme.radii.pill,
                      backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
                      borderColor: on ? theme.colors.accent : theme.colors.border,
                    },
                  ]}>
                  <Text style={[styles.toggleChipText, { color: theme.colors.text, fontFamily: on ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>
                    {getCuisineLabel(cuisine)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          </View>
          ))}
        </View>
      ) : null}

      <View style={sectionStyle}>
        <Text style={sectionTitleStyle}>{t('sellerOnboarding.deliveryTitle')}</Text>
        <View style={styles.fieldRow}>
          {deliveryModes.map((mode) => {
            const on = props.selectedDeliveryModes.includes(mode);
            return (
              <Pressable
                key={mode}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => props.toggleDeliveryMode(mode)}
                style={[
                  styles.deliveryCard,
                  {
                    borderRadius: theme.radii.lg,
                    borderColor: on ? theme.colors.text : theme.colors.border,
                    borderWidth: on ? 2 : 1,
                    backgroundColor: theme.colors.surface,
                  },
                ]}>
                <Text style={[styles.deliveryTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                  {getDeliveryModeLabel(mode)}
                </Text>
                <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t(`sellerOnboarding.deliveryHint.${mode}`)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {props.requiresApproval ? (
        <View style={[styles.notice, { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.accent, borderRadius: theme.radii.xl }]}>
          <SymbolView tintColor={theme.colors.text} size={22} name={{ ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' }} />
          <View style={styles.noticeCopy}>
            <Text style={[styles.noticeTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
              {t('sellerOnboarding.reviewNoticeTitle')}
            </Text>
            <Text style={[styles.body, { color: theme.colors.text }]}>{t('sellerOnboarding.reviewNotice')}</Text>
          </View>
        </View>
      ) : null}
    </>
  );
}

function SubmittedStep({ brandName, type, theme, t }: { brandName: string; type: SellerType; theme: AppTheme; t: Translate }) {
  const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date());
  const steps = [
    { state: 'done', title: t('sellerOnboarding.timeline.sent'), sub: t('sellerOnboarding.timeline.sentAt', { time }) },
    { state: 'current', title: t('sellerOnboarding.timeline.review'), sub: t('sellerOnboarding.timeline.reviewSub') },
    { state: 'todo', title: t(`sellerOnboarding.types.${type}.liveTitle`), sub: t('sellerOnboarding.timeline.liveSub') },
  ] as const;

  return (
    <>
      <View style={styles.submittedHero}>
        <View style={[styles.heroHalo, { backgroundColor: theme.colors.accentTint }]}>
          <View style={[styles.heroCircle, { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.background }]}>
            <SymbolView tintColor={theme.colors.text} size={44} name={{ ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' }} />
          </View>
        </View>
        <Text style={[styles.title, styles.textCenter, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
          {t('sellerOnboarding.submittedTitle')}
        </Text>
        <Text style={[styles.lead, styles.textCenter, { color: theme.colors.textMuted }]}>
          {t('sellerOnboarding.submittedDescription', { name: brandName })}
        </Text>
      </View>

      <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.sheet, gap: 0 }]}>
        {steps.map((item, index) => {
          const isLast = index === steps.length - 1;
          const dot =
            item.state === 'done'
              ? { bg: theme.colors.success, border: theme.colors.success, fg: '#FFFFFF' }
              : item.state === 'current'
                ? { bg: theme.colors.accent, border: theme.colors.accent, fg: theme.colors.onAccent }
                : { bg: theme.colors.surface, border: theme.colors.borderStrong, fg: theme.colors.textMuted };
          return (
            <View key={item.title} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, { backgroundColor: dot.bg, borderColor: dot.border }]}>
                  {item.state === 'done' ? (
                    <SymbolView tintColor={dot.fg} size={14} name={{ ios: 'checkmark', android: 'check', web: 'check' }} />
                  ) : (
                    <Text style={[styles.timelineNumber, { color: dot.fg, fontFamily: theme.typography.label.fontFamily }]}>{index + 1}</Text>
                  )}
                </View>
                {!isLast ? (
                  <View style={[styles.timelineLine, { backgroundColor: item.state === 'done' ? theme.colors.success : theme.colors.border }]} />
                ) : null}
              </View>
              <View style={[styles.timelineCopy, !isLast && styles.timelineCopySpaced]}>
                <Text
                  style={[
                    styles.timelineTitle,
                    { color: item.state === 'todo' ? theme.colors.textMuted : theme.colors.text, fontFamily: theme.typography.label.fontFamily },
                  ]}>
                  {item.title}
                </Text>
                <Text style={[styles.small, { color: theme.colors.textMuted }]}>{item.sub}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}

function Field({
  label,
  theme,
  multiline,
  ...inputProps
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  theme: AppTheme;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        multiline={multiline}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderColor: focused ? theme.colors.text : theme.colors.borderStrong,
            borderWidth: focused ? 2 : 1,
            borderRadius: theme.radii.lg,
            fontFamily: theme.typography.body.fontFamily,
          },
        ]}
      />
    </View>
  );
}

function Badge({ label, tone, theme }: { label: string; tone: 'success' | 'warning'; theme: AppTheme }) {
  const colors =
    tone === 'success'
      ? { bg: theme.colors.successTint, fg: theme.colors.success }
      : { bg: theme.colors.accentTint, fg: theme.dark ? theme.colors.accent : theme.colors.warning };
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg, borderRadius: theme.radii.pill }]}>
      <View style={[styles.badgeDot, { backgroundColor: colors.fg }]} />
      <Text style={[styles.badgeText, { color: colors.fg, fontFamily: theme.typography.label.fontFamily }]}>{label}</Text>
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled, theme }: { label: string; onPress: () => void; disabled?: boolean; theme: AppTheme }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: theme.colors.accent, borderRadius: theme.radii.xl, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}>
      <Text style={[styles.primaryButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.heading.fontFamily }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  roundButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 6, borderRadius: 3 },
  stepCount: { fontSize: 13 },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  content: { gap: 18 },
  titleBlock: { gap: 8 },
  title: { fontSize: 26, lineHeight: 32 },
  lead: { fontSize: 15, lineHeight: 22 },
  textCenter: { textAlign: 'center' },
  body: { fontSize: 13, lineHeight: 18 },
  small: { fontSize: 12, lineHeight: 16 },
  typeList: { gap: 10 },
  typeCard: { padding: 16, gap: 12 },
  typeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  typeIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  typeCopy: { flex: 1, gap: 4, minWidth: 0 },
  typeTitle: { fontSize: 17, lineHeight: 22 },
  radio: { width: 24, height: 24, borderRadius: 12 },
  typeCategories: { gap: 8, paddingTop: 12, borderTopWidth: 1 },
  overline: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 12, lineHeight: 16 },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, paddingHorizontal: 10, paddingVertical: 4 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, lineHeight: 16 },
  typePill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  typePillText: { fontSize: 12, lineHeight: 16 },
  section: { borderWidth: 1, padding: 16, gap: 14 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { fontSize: 16, lineHeight: 21 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13, lineHeight: 18 },
  fieldRow: { flexDirection: 'row', gap: 10 },
  fieldWide: { flex: 2 },
  fieldNarrow: { flex: 1 },
  input: { minHeight: 50, paddingHorizontal: 14, fontSize: 15 },
  inputMultiline: { minHeight: 92, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  toggleChip: { height: 36, paddingHorizontal: 14, borderWidth: 1, justifyContent: 'center' },
  toggleChipText: { fontSize: 13 },
  deliveryCard: { flex: 1, padding: 12, gap: 2 },
  deliveryTitle: { fontSize: 14, lineHeight: 19 },
  notice: { flexDirection: 'row', gap: 12, padding: 14, borderWidth: 1 },
  noticeCopy: { flex: 1, gap: 2 },
  noticeTitle: { fontSize: 14, lineHeight: 19 },
  submittedHero: { alignItems: 'center', gap: 14, paddingTop: 18 },
  heroHalo: { width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center', opacity: 1 },
  heroCircle: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  timelineRow: { flexDirection: 'row', gap: 14 },
  timelineRail: { alignItems: 'center' },
  timelineDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  timelineNumber: { fontSize: 13 },
  timelineLine: { width: 2, flex: 1, minHeight: 22 },
  timelineCopy: { flex: 1, gap: 2, paddingTop: 3 },
  timelineCopySpaced: { paddingBottom: 18 },
  timelineTitle: { fontSize: 15, lineHeight: 20 },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12 },
  footerInner: { gap: 8 },
  primaryButton: { height: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryButtonText: { fontSize: 16 },
  secondaryLink: { height: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryLinkText: { fontSize: 15, textDecorationLine: 'underline' },
  error: { fontSize: 13, lineHeight: 18 },
});
