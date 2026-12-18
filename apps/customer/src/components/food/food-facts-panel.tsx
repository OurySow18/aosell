import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ADDITIVE_INFO,
  ALLERGEN_INFO,
  DIET_LABELS,
  SPICE_LABELS,
  foodFit,
  ingredientInfo,
  type Allergen,
  type DietaryPreferences,
  type FoodDetails,
} from '@aosell/core/culinary';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';
import { formatDate } from '@/lib/utils/format';

type AppTheme = ReturnType<typeof useAppTheme>;

/**
 * Buyer-facing allergen information, shown before purchase as required for
 * food sold online (Reg. 1169/2011 Art. 14). Allergenic ingredients are set
 * in bold in the ingredient list, as on a label.
 */
export function FoodFactsPanel({
  food,
  preferences,
  showPreferencesLink,
  optionAllergens = [],
}: {
  food?: FoodDetails;
  preferences?: DietaryPreferences;
  /** Signed-in buyer without saved allergies: offer to add them. */
  showPreferencesLink?: boolean;
  /** Allergens some menu option could add (sides, extras…). */
  optionAllergens?: Allergen[];
}) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const allergenLabel = (allergen: Allergen) => ALLERGEN_INFO[allergen].label[locale];

  const cardStyle = [styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }];
  const titleStyle = [styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }];

  if (!food) {
    return (
      <View style={cardStyle}>
        <Text style={titleStyle}>{t('food.detailTitle')}</Text>
        <Text style={[styles.body, { color: theme.colors.textMuted }]}>{t('food.notDeclared')}</Text>
      </View>
    );
  }

  const fit = preferences ? foodFit(food, preferences) : undefined;
  const avoided = preferences?.avoidAllergens ?? [];
  const fitMessages: string[] = [];
  if (fit?.allergens === 'contains') {
    fitMessages.push(t('food.fitContains', { allergens: food.allergens.filter((a) => avoided.includes(a)).map(allergenLabel).join(', ') }));
  } else if (fit?.allergens === 'unknown') {
    fitMessages.push(t('food.fitUnknown'));
  } else if (fit?.allergens === 'mayContain') {
    fitMessages.push(t('food.fitMayContain', { allergens: food.mayContain.filter((a) => avoided.includes(a)).map(allergenLabel).join(', ') }));
  }
  if (fit?.missingDiets.length) {
    fitMessages.push(t('food.fitDiets', { diets: fit.missingDiets.map((diet) => DIET_LABELS[diet][locale]).join(', ') }));
  }
  if (fit?.tooSpicy) fitMessages.push(t('food.fitSpicy'));

  return (
    <View style={cardStyle}>
      <Text style={titleStyle}>{t('food.detailTitle')}</Text>

      {fitMessages.length ? (
        <View
          accessibilityRole="alert"
          style={[styles.alert, { backgroundColor: fit?.allergens === 'contains' ? theme.colors.error : theme.colors.warning, borderRadius: theme.radii.md }]}>
          {fitMessages.map((message) => (
            <Text key={message} style={[styles.alertText, { color: theme.colors.onStatus, fontFamily: theme.typography.label.fontFamily }]}>
              {message}
            </Text>
          ))}
        </View>
      ) : null}

      {food.allergensUnknown && fit?.allergens !== 'unknown' ? (
        <View style={[styles.alert, { backgroundColor: theme.colors.warningTint, borderRadius: theme.radii.md }]}>
          <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('food.allergensUnknownBuyer')}</Text>
        </View>
      ) : null}

      <Section label={t(food.allergensUnknown ? 'food.containsAtLeast' : 'food.contains')} theme={theme}>
        {food.allergens.length ? (
          <View style={styles.wrap}>
            {food.allergens.map((allergen) => (
              <AllergenBadge key={allergen} code={ALLERGEN_INFO[allergen].menuCode} label={allergenLabel(allergen)} strong theme={theme} />
            ))}
          </View>
        ) : (
          <Text style={[styles.body, { color: theme.colors.text }]}>{t(food.allergensUnknown ? 'food.allergensNotGiven' : 'food.noAllergens')}</Text>
        )}
      </Section>

      {optionAllergens.filter((allergen) => !food.allergens.includes(allergen)).length ? (
        <Section label={t('food.optionsMayAdd')} theme={theme}>
          <View style={styles.wrap}>
            {optionAllergens
              .filter((allergen) => !food.allergens.includes(allergen))
              .map((allergen) => (
                <AllergenBadge key={allergen} code={ALLERGEN_INFO[allergen].menuCode} label={allergenLabel(allergen)} theme={theme} />
              ))}
          </View>
        </Section>
      ) : null}

      {food.mayContain.length ? (
        <Section label={t('food.mayContain')} theme={theme}>
          <View style={styles.wrap}>
            {food.mayContain.map((allergen) => (
              <AllergenBadge key={allergen} code={ALLERGEN_INFO[allergen].menuCode} label={allergenLabel(allergen)} theme={theme} />
            ))}
          </View>
        </Section>
      ) : null}

      {food.ingredientKeys.length || food.extraIngredients.length ? (
        <Section label={t('food.ingredients')} theme={theme}>
          <Text style={[styles.body, { color: theme.colors.text }]}>
            {[
              ...food.ingredientKeys.map((key) => {
                const info = ingredientInfo(key);
                return { label: info.label[locale], allergenic: Boolean(info.allergens?.length) };
              }),
              ...food.extraIngredients.map((label) => ({ label, allergenic: false })),
            ].map((entry, index, all) => (
              <Text key={`${entry.label}-${index}`} style={entry.allergenic ? { fontFamily: theme.typography.label.fontFamily, fontWeight: '700' } : undefined}>
                {entry.label}
                {index < all.length - 1 ? ', ' : ''}
              </Text>
            ))}
          </Text>
        </Section>
      ) : null}

      {food.additives.length ? (
        <Section label={t('food.additives')} theme={theme}>
          <Text style={[styles.body, { color: theme.colors.text }]}>{food.additives.map((additive) => ADDITIVE_INFO[additive].label[locale]).join(', ')}</Text>
        </Section>
      ) : null}

      <View style={styles.metaRow}>
        {food.diets.length ? (
          <Section label={t('food.diets')} theme={theme}>
            <Text style={[styles.body, { color: theme.colors.text }]}>{food.diets.map((diet) => DIET_LABELS[diet][locale]).join(' · ')}</Text>
          </Section>
        ) : null}
        <Section label={t('food.spice')} theme={theme}>
          <Text style={[styles.body, { color: theme.colors.text }]}>
            {`${'🌶'.repeat(food.spiceLevel)} ${SPICE_LABELS[food.spiceLevel][locale]}`.trim()}
            {food.chiliOnSide ? ` — ${t('food.chiliOnSideShort')}` : ''}
          </Text>
        </Section>
      </View>

      <View style={styles.footer}>
        {food.allergensConfirmedAt ? (
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('food.confirmedAt', { date: formatDate(food.allergensConfirmedAt) })}</Text>
        ) : null}
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('food.askSeller')}</Text>
        {showPreferencesLink ? (
          <Pressable accessibilityRole="link" onPress={() => router.push('/dietary-preferences')} hitSlop={6}>
            <Text style={[styles.link, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>{t('dietary.setPreferencesLink')} →</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Section({ label, theme, children }: { label: string; theme: AppTheme; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.label, { color: theme.colors.textMuted, fontFamily: theme.typography.micro.fontFamily }]}>{label}</Text>
      {children}
    </View>
  );
}

function AllergenBadge({ code, label, strong, theme }: { code: string; label: string; strong?: boolean; theme: AppTheme }) {
  return (
    <View
      style={[
        styles.badge,
        {
          borderRadius: theme.radii.pill,
          borderColor: strong ? theme.colors.text : theme.colors.border,
          backgroundColor: strong ? theme.colors.surfaceMuted : theme.colors.surface,
        },
      ]}>
      <View style={[styles.code, { backgroundColor: strong ? theme.colors.text : theme.colors.surfaceMuted }]}>
        <Text style={[styles.codeText, { color: strong ? theme.colors.surface : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{code}</Text>
      </View>
      <Text style={[styles.badgeText, { color: theme.colors.text, fontFamily: strong ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, gap: 14 },
  title: { fontSize: 17, lineHeight: 22 },
  alert: { padding: 12, gap: 4 },
  alertText: { fontSize: 14, lineHeight: 20 },
  section: { gap: 6, flexGrow: 1 },
  label: { fontSize: 11, lineHeight: 14, textTransform: 'uppercase', letterSpacing: 0.2 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  footer: { gap: 4 },
  link: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingLeft: 4, paddingRight: 10, paddingVertical: 4 },
  badgeText: { fontSize: 13, lineHeight: 18 },
  code: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  codeText: { fontSize: 11, lineHeight: 14 },
});
