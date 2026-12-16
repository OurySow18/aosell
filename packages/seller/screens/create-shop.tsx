import { useMemo, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { REGION_LABELS, cuisineLabels, cuisinesByRegion, type AfricanRegion, type Cuisine } from '@aosell/core/culinary/cuisines';
import {
  BRAND_NAME_MAX,
  BRAND_NAME_MIN,
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  emptyShopApplication,
  sellerCooks,
  validateShopApplication,
  validateShopDetails,
  type ShopApplication,
  type ShopApplicationIssue,
} from '@aosell/core/seller-onboarding';
import { findGermanCity, isGermanCity, searchGermanCities } from '@aosell/core/places';
import { SELLER_TYPE_RULES } from '@aosell/core/seller-types';
import type { DeliveryMode, SellerType } from '@aosell/core/types';

import { useSellerUi } from '../context';
import { intlLocale } from '../i18n';
import { Button, Chip, Icon, Muted, Title, fonts, useIsWide } from '../ui';

const INK_MUTED = '#C9CEDA';

type Step = 'type' | 'details' | 'delivery' | 'sent';
const FORM_STEPS = ['type', 'details', 'delivery'] as const;

const TYPES: { type: SellerType; emoji: string }[] = [
  { type: 'individual', emoji: '🍲' },
  { type: 'restaurant', emoji: '🍽️' },
  { type: 'shop', emoji: '🛒' },
];

const MODES: DeliveryMode[] = ['aosell', 'seller'];

const REGIONS = Object.keys(REGION_LABELS) as AfricanRegion[];

/**
 * "Create my shop": what an account without a seller profile sees in the
 * seller app. Same fields and rules as "Become a seller" in the customer app.
 * Restaurants and shops end on "application sent"; home cooks go straight in.
 */
export function CreateShopScreen({
  email,
  languageSwitcher,
  onSignOut,
  onSubmit,
  onFinish,
}: {
  email: string;
  /** The app's language picker; `onDark` when drawn on the ink side panel. */
  languageSwitcher?: (onDark: boolean) => ReactNode;
  onSignOut: () => void;
  onSubmit: (application: ShopApplication) => Promise<unknown>;
  /** Leave the flow for the workspace. */
  onFinish: () => void;
}) {
  const { theme, t, locale } = useSellerUi();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('type');
  const [form, setForm] = useState<ShopApplication>(() => emptyShopApplication());
  const [showIssues, setShowIssues] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sentAt, setSentAt] = useState<Date | null>(null);

  const needsReview = SELLER_TYPE_RULES[form.type].requiresApproval;
  const stepIndex = step === 'sent' ? FORM_STEPS.length : FORM_STEPS.indexOf(step);
  const issues = step === 'details' ? validateShopDetails(form) : step === 'delivery' ? validateShopApplication(form) : [];
  const typeLabel = t(`create.type.${form.type}`);

  const update = (patch: Partial<ShopApplication>) => setForm((current) => ({ ...current, ...patch }));

  function goBack() {
    setShowIssues(false);
    setFailed(false);
    setStep(FORM_STEPS[Math.max(0, stepIndex - 1)]);
  }

  async function next() {
    if (issues.length) return setShowIssues(true);
    setShowIssues(false);
    if (step === 'type') return setStep('details');
    if (step === 'details') return setStep('delivery');
    setBusy(true);
    setFailed(false);
    try {
      await onSubmit(form);
      if (!needsReview) return onFinish();
      setSentAt(new Date());
      setStep('sent');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const issueText = (issue: ShopApplicationIssue) =>
    t(`create.issue.${issue}`, { min: issue.startsWith('brand') ? BRAND_NAME_MIN : DESCRIPTION_MIN, max: issue.startsWith('brand') ? BRAND_NAME_MAX : DESCRIPTION_MAX });
  const fieldIssue = (...candidates: ShopApplicationIssue[]) => {
    if (!showIssues) return undefined;
    const found = candidates.find((issue) => issues.includes(issue));
    return found ? issueText(found) : undefined;
  };

  const primaryLabel =
    step === 'sent' ? t('create.goToShop') : step === 'delivery' ? t(needsReview ? 'create.submitReview' : 'create.submitDirect') : t('create.continue');
  const primaryAction = step === 'sent' ? onFinish : () => void next();

  const body = (
    <>
      {step === 'type' ? (
        <TypeStep
          email={email}
          selected={form.type}
          wide={wide}
          onSelect={(type) => update({ type, cuisineSpecialties: sellerCooks(type) ? form.cuisineSpecialties : [] })}
        />
      ) : null}
      {step === 'details' ? <DetailsStep form={form} update={update} fieldIssue={fieldIssue} /> : null}
      {step === 'delivery' ? (
        <DeliveryStep
          form={form}
          typeLabel={typeLabel}
          needsReview={needsReview}
          issue={fieldIssue('deliveryRequired')}
          onToggle={(mode) =>
            update({ deliveryModes: form.deliveryModes.includes(mode) ? form.deliveryModes.filter((m) => m !== mode) : [...form.deliveryModes, mode] })
          }
        />
      ) : null}
      {step === 'sent' ? <SentStep name={form.brandName.trim()} sentAt={sentAt ?? new Date()} timeLocale={intlLocale(locale)} /> : null}
      {failed ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.colors.error }]}>
          {t('create.issue.failed')}
        </Text>
      ) : null}
    </>
  );

  const stepHeader =
    step === 'sent' ? null : (
      <Text style={[styles.eyebrow, { color: theme.colors.textMuted }]}>
        {t('create.stepOf', { step: stepIndex + 1, total: FORM_STEPS.length })}
        {step !== 'type' ? ` · ${typeLabel}` : ''}
      </Text>
    );

  const primary = <Button label={primaryLabel} onPress={primaryAction} busy={busy} flex={wide ? undefined : 1} />;

  if (wide) {
    return (
      <View style={[styles.wideRoot, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.aside, { backgroundColor: theme.colors.inverse, paddingTop: 32 + insets.top, paddingBottom: 20 + insets.bottom }]}>
          <Text style={styles.asideBrand}>
            AoSell <Text style={{ color: theme.colors.accentOnInverse }}>{t('nav.brand')}</Text>
          </Text>
          <Text accessibilityRole="header" style={styles.asideTitle}>
            {t('create.asideTitle')}
          </Text>
          <Text style={styles.asideBody}>{t('create.asideBody')}</Text>
          <View style={styles.asideSteps}>
            {FORM_STEPS.map((id, index) => {
              const current = index === stepIndex;
              const done = index < stepIndex;
              return (
                <View key={id} style={[styles.asideStep, current && { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                  <View style={[styles.asideDot, { backgroundColor: done ? theme.colors.success : current ? theme.colors.accent : 'rgba(255,255,255,0.15)' }]}>
                    {done ? <Icon name="check" size={14} color={theme.colors.onStatus} /> : <Text style={[styles.asideDotText, { color: current ? theme.colors.onAccent : INK_MUTED }]}>{index + 1}</Text>}
                  </View>
                  <Text style={[styles.asideStepText, { color: current ? '#FFFFFF' : INK_MUTED, fontFamily: current ? fonts.bold : fonts.semi }]}>
                    {t(`create.steps.${id}`)}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={{ flex: 1 }} />
          <Text style={styles.asideEmail} numberOfLines={1}>
            {email}
          </Text>
          {languageSwitcher?.(true)}
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={[styles.wideScroll, { paddingTop: 40 + insets.top }]} keyboardShouldPersistTaps="handled">
            <View style={styles.wideContent}>
              {stepHeader}
              {body}
              <View style={styles.wideActions}>
                {step === 'type' ? (
                  <TextAction label={t('create.signOut')} onPress={onSignOut} />
                ) : step === 'sent' ? (
                  <View />
                ) : (
                  <TextAction label={t('create.back')} onPress={goBack} disabled={busy} />
                )}
                <View style={{ minWidth: 220 }}>{primary}</View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={[styles.narrowRoot, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        {step === 'details' || step === 'delivery' ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('create.back')} disabled={busy} onPress={goBack} style={styles.backButton}>
            <Icon name="chevronLeft" color={theme.colors.text} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>{stepHeader}</View>
        {step === 'type' ? languageSwitcher?.(false) : null}
      </View>
      {step !== 'sent' ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: FORM_STEPS.length, now: stepIndex + 1 }}
          style={[styles.progress, { backgroundColor: theme.colors.border }]}>
          <View style={[styles.progressFill, { backgroundColor: theme.colors.accent, width: `${((stepIndex + 1) / FORM_STEPS.length) * 100}%` }]} />
        </View>
      ) : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.narrowScroll} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
        <View style={[styles.narrowActions, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.surface, paddingBottom: 12 + insets.bottom }]}>
          <View style={{ flexDirection: 'row' }}>{primary}</View>
          {step === 'type' ? <TextAction label={t('create.signOut')} onPress={onSignOut} centered /> : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function TextAction({ label, onPress, disabled, centered }: { label: string; onPress: () => void; disabled?: boolean; centered?: boolean }) {
  const { theme } = useSellerUi();
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.textAction, centered && { alignSelf: 'center' }]}>
      <Text style={[styles.textActionLabel, { color: theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function TypeStep({ email, selected, wide, onSelect }: { email: string; selected: SellerType; wide: boolean; onSelect: (type: SellerType) => void }) {
  const { theme, t } = useSellerUi();
  return (
    <View style={styles.section}>
      <Title size={wide ? 26 : 24}>{t('create.typeTitle')}</Title>
      <Muted>{t('create.signedInAs', { email })}</Muted>
      <View accessibilityRole="radiogroup" style={[styles.typeList, wide && { flexDirection: 'row' }]}>
        {TYPES.map(({ type, emoji }) => {
          const on = type === selected;
          const review = SELLER_TYPE_RULES[type].requiresApproval;
          return (
            <Pressable
              key={type}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onSelect(type)}
              style={[
                styles.typeCard,
                wide && { flex: 1, flexDirection: 'column', alignItems: 'flex-start' },
                { backgroundColor: theme.colors.surface, borderColor: on ? theme.colors.text : theme.colors.border, borderWidth: on ? 2 : 1 },
              ]}>
              <View style={[styles.typeIcon, { backgroundColor: on ? theme.colors.accentTint : theme.colors.surfaceMuted }]}>
                <Text style={styles.typeEmoji}>{emoji}</Text>
              </View>
              <View style={{ flex: wide ? undefined : 1, gap: 3 }}>
                <Text style={[styles.typeTitle, { color: theme.colors.text }]}>{t(`create.type.${type}`)}</Text>
                <Muted>{t(`create.type.${type}Body`)}</Muted>
                <Text style={[styles.typeNote, { color: review ? theme.colors.warning : theme.colors.success }]}>
                  {t(review ? 'create.type.noteReview' : 'create.type.noteDirect')}
                </Text>
              </View>
              {!wide ? (
                <View style={[styles.radio, { borderColor: on ? theme.colors.text : theme.colors.borderStrong }]}>
                  {on ? <View style={[styles.radioDot, { backgroundColor: theme.colors.text }]} /> : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  hint,
  multiline,
  maxLength,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  multiline?: boolean;
  maxLength?: number;
  autoCapitalize?: 'none' | 'characters' | 'words' | 'sentences';
}) {
  const { theme } = useSellerUi();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChange}
        style={[
          styles.input,
          multiline && styles.textarea,
          { backgroundColor: theme.colors.surface, color: theme.colors.text, borderColor: error ? theme.colors.error : theme.colors.border },
        ]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
      {error ? <Text style={[styles.fieldError, { color: theme.colors.error }]}>{error}</Text> : hint ? <Muted>{hint}</Muted> : null}
    </View>
  );
}

/**
 * City picked from the German big-city list (packages/core/places.ts): typing
 * filters the list, a tap fills the official spelling. The list stays open
 * until the value is a city from it (no blur logic: on the web, blur fires
 * before the tap on a suggestion).
 */
export function CityField({ value, onChange, error }: { value: string; onChange: (city: string) => void; error?: string }) {
  const { theme, t } = useSellerUi();
  const picked = isGermanCity(value);
  const suggestions = picked ? [] : searchGermanCities(value, 6);
  const label = t('create.city');
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      <View
        style={[
          styles.input,
          styles.cityInput,
          { backgroundColor: theme.colors.surface, borderColor: error ? theme.colors.error : picked ? theme.colors.success : theme.colors.border },
        ]}>
        <Icon name="search" size={18} color={theme.colors.textMuted} />
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? t('create.cityHint')}
          autoCapitalize="words"
          autoCorrect={false}
          onBlur={() => {
            const found = findGermanCity(value);
            if (found && found !== value) onChange(found);
          }}
          onChangeText={onChange}
          placeholder={t('create.cityPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          style={[styles.cityText, { color: theme.colors.text }]}
          value={value}
        />
        {picked ? <Icon name="check" size={18} color={theme.colors.success} /> : null}
      </View>
      {suggestions.length ? (
        <View style={[styles.suggestions, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          {suggestions.map((city, index) => (
            <Pressable
              key={city}
              accessibilityRole="button"
              onPress={() => onChange(city)}
              style={({ pressed }) => [
                styles.suggestion,
                index > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.surfaceMuted },
                pressed && { backgroundColor: theme.colors.surfaceMuted },
              ]}>
              <Text style={[styles.suggestionText, { color: theme.colors.text }]}>{city}</Text>
            </Pressable>
          ))}
        </View>
      ) : value.trim() && !picked ? (
        <Muted>{t('create.cityNoMatch')}</Muted>
      ) : null}
      {error ? <Text style={[styles.fieldError, { color: theme.colors.error }]}>{error}</Text> : <Muted>{t('create.cityHint')}</Muted>}
    </View>
  );
}

function DetailsStep({
  form,
  update,
  fieldIssue,
}: {
  form: ShopApplication;
  update: (patch: Partial<ShopApplication>) => void;
  fieldIssue: (...issues: ShopApplicationIssue[]) => string | undefined;
}) {
  const { theme, t, locale } = useSellerUi();
  const labels = useMemo(() => cuisineLabels(locale), [locale]);
  const toggleCuisine = (cuisine: Cuisine) =>
    update({
      cuisineSpecialties: form.cuisineSpecialties.includes(cuisine)
        ? form.cuisineSpecialties.filter((c) => c !== cuisine)
        : [...form.cuisineSpecialties, cuisine],
    });
  const descriptionLength = form.description.trim().length;

  return (
    <View style={styles.section}>
      <Title>{t(`create.detailsTitle.${form.type}`)}</Title>
      <Field
        label={t('create.brandName')}
        value={form.brandName}
        onChange={(brandName) => update({ brandName })}
        maxLength={BRAND_NAME_MAX}
        autoCapitalize="words"
        error={fieldIssue('brandTooShort', 'brandTooLong')}
      />
      <Field
        label={t('create.description')}
        value={form.description}
        onChange={(description) => update({ description })}
        multiline
        maxLength={DESCRIPTION_MAX}
        hint={`${t('create.descriptionHint')} ${t('create.characters', { count: descriptionLength, max: DESCRIPTION_MAX })}`}
        error={fieldIssue('descriptionTooShort', 'descriptionTooLong')}
      />
      <CityField value={form.city} onChange={(city) => update({ city })} error={fieldIssue('cityTooShort', 'cityUnknown')} />
      {sellerCooks(form.type) ? (
        <View style={{ gap: 10 }}>
          <Text style={[styles.label, { color: theme.colors.text }]}>{t('create.cuisines')}</Text>
          {REGIONS.map((region) => (
            <View key={region} style={{ gap: 6 }}>
              <Text style={[styles.region, { color: theme.colors.textMuted }]}>{REGION_LABELS[region][locale]}</Text>
              <View style={styles.chips}>
                {cuisinesByRegion(region).map((cuisine) => (
                  <Chip key={cuisine} label={labels[cuisine]} selected={form.cuisineSpecialties.includes(cuisine)} onPress={() => toggleCuisine(cuisine)} />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function DeliveryStep({
  form,
  typeLabel,
  needsReview,
  issue,
  onToggle,
}: {
  form: ShopApplication;
  typeLabel: string;
  needsReview: boolean;
  issue?: string;
  onToggle: (mode: DeliveryMode) => void;
}) {
  const { theme, t } = useSellerUi();
  const summary: [string, string][] = [
    [t('create.summaryType'), typeLabel],
    [t('create.summaryName'), form.brandName.trim()],
    [t('create.summaryCity'), `${findGermanCity(form.city) ?? form.city.trim()}, ${t('create.countryName')}`],
  ];
  return (
    <View style={styles.section}>
      <Title>{t('create.deliveryTitle')}</Title>
      <Muted>{t('create.deliveryBody')}</Muted>
      <View style={{ gap: 10 }}>
        {MODES.map((mode) => {
          const on = form.deliveryModes.includes(mode);
          return (
            <Pressable
              key={mode}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => onToggle(mode)}
              style={[styles.modeCard, { backgroundColor: theme.colors.surface, borderColor: on ? theme.colors.text : theme.colors.border, borderWidth: on ? 2 : 1 }]}>
              <View style={[styles.checkbox, { borderColor: on ? theme.colors.text : theme.colors.borderStrong, backgroundColor: on ? theme.colors.text : theme.colors.surface }]}>
                {on ? <Icon name="check" size={14} color={theme.colors.background} /> : null}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.typeTitle, { color: theme.colors.text }]}>{t(`create.mode.${mode}`)}</Text>
                <Muted>{t(`create.mode.${mode}Body`)}</Muted>
              </View>
            </Pressable>
          );
        })}
      </View>
      {issue ? <Text style={[styles.fieldError, { color: theme.colors.error }]}>{issue}</Text> : null}

      <View style={[styles.summary, { backgroundColor: theme.colors.surfaceMuted }]}>
        <Text style={[styles.summaryTitle, { color: theme.colors.textMuted }]}>{t('create.summary').toUpperCase()}</Text>
        {summary.map(([label, value]) => (
          <View key={label} style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>{label}</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.text }]} numberOfLines={2}>
              {value}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.notice, { backgroundColor: needsReview ? theme.colors.warningTint : theme.colors.successTint }]}>
        <Icon name={needsReview ? 'clock' : 'check'} size={18} color={needsReview ? theme.colors.warning : theme.colors.success} />
        <Text style={[styles.noticeText, { color: theme.colors.text }]}>{t(needsReview ? 'create.reviewNotice' : 'create.directNotice')}</Text>
      </View>
    </View>
  );
}

function SentStep({ name, sentAt, timeLocale }: { name: string; sentAt: Date; timeLocale: string }) {
  const { theme, t } = useSellerUi();
  const time = new Intl.DateTimeFormat(timeLocale, { hour: '2-digit', minute: '2-digit' }).format(sentAt);
  const timeline: { title: string; sub: string; state: 'done' | 'now' | 'later' }[] = [
    { title: t('create.timeline.sent'), sub: t('create.timeline.sentSub', { time }), state: 'done' },
    { title: t('create.timeline.review'), sub: t('create.timeline.reviewSub'), state: 'now' },
    { title: t('create.timeline.live'), sub: t('create.timeline.liveSub'), state: 'later' },
  ];
  return (
    <View style={styles.section}>
      <View style={[styles.sentIcon, { backgroundColor: theme.colors.successTint }]}>
        <Icon name="check" size={28} color={theme.colors.success} />
      </View>
      <Title>{t('create.sentTitle')}</Title>
      <Muted style={{ fontSize: 15, lineHeight: 22 }}>{t('create.sentBody', { name })}</Muted>
      <View style={{ marginTop: 8 }}>
        {timeline.map((item, index) => {
          const dot = item.state === 'done' ? theme.colors.success : item.state === 'now' ? theme.colors.accent : theme.colors.surface;
          const ring = item.state === 'later' ? theme.colors.borderStrong : dot;
          return (
            <View key={item.title} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, { backgroundColor: dot, borderColor: ring }]} />
                {index < timeline.length - 1 ? (
                  <View style={[styles.timelineLine, { backgroundColor: item.state === 'done' ? theme.colors.success : theme.colors.border }]} />
                ) : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 18 }}>
                <Text style={[styles.typeTitle, { color: item.state === 'later' ? theme.colors.textMuted : theme.colors.text }]}>{item.title}</Text>
                <Muted>{item.sub}</Muted>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wideRoot: { flex: 1, flexDirection: 'row' },
  aside: { width: 340, paddingHorizontal: 28, gap: 12 },
  asideBrand: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 26, color: '#FFFFFF', marginBottom: 28 },
  asideTitle: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 34, color: '#FFFFFF' },
  asideBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: INK_MUTED },
  asideSteps: { gap: 4, marginTop: 20 },
  asideStep: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, borderRadius: 12, paddingHorizontal: 12 },
  asideDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  asideDotText: { fontFamily: fonts.bold, fontSize: 13 },
  asideStepText: { fontSize: 15, lineHeight: 20 },
  asideEmail: { fontFamily: fonts.medium, fontSize: 13, color: INK_MUTED },
  wideScroll: { flexGrow: 1, paddingHorizontal: 48, paddingBottom: 40 },
  wideContent: { width: '100%', maxWidth: 760, gap: 14 },
  wideActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
  narrowRoot: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 52 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  progress: { height: 4, marginHorizontal: 20, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  narrowScroll: { padding: 20, paddingBottom: 32, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  narrowActions: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, gap: 2 },
  eyebrow: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  section: { gap: 14 },
  typeList: { gap: 12 },
  typeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 16 },
  typeIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  typeEmoji: { fontSize: 24 },
  typeTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  typeNote: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 17, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  field: { gap: 6 },
  label: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 16 },
  textarea: { minHeight: 110, paddingTop: 12, paddingBottom: 12 },
  fieldError: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  cityInput: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cityText: { flex: 1, minHeight: 50, fontFamily: fonts.body, fontSize: 16 },
  suggestions: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  suggestion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  suggestionText: { fontFamily: fonts.medium, fontSize: 15 },
  region: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, borderRadius: 16, padding: 16 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  summary: { borderRadius: 14, padding: 14, gap: 8 },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryLabel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, width: 70 },
  summaryValue: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, flex: 1 },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 14, padding: 14, alignItems: 'flex-start' },
  noticeText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  error: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  textAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  textActionLabel: { fontFamily: fonts.semi, fontSize: 14, textDecorationLine: 'underline' },
  sentIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineRail: { alignItems: 'center', width: 18 },
  timelineDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, marginTop: 2 },
  timelineLine: { width: 2, flex: 1, marginVertical: 2 },
});
