import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ALLERGEN_INFO,
  ALLERGENS,
  DIET_LABELS,
  DIET_TAGS,
  SPICE_LABELS,
  SPICE_LEVELS,
  type Allergen,
  type DietTag,
  type SpiceLevel,
} from '@aosell/core/culinary';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { useAosell } from '@/providers/aosell-provider';

type AppTheme = ReturnType<typeof useAppTheme>;

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

/** Buyer's own allergies, diets and spice tolerance — private to them. */
export default function DietaryPreferencesScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { currentUser, dietaryPreferences, saveDietaryPreferences } = useAosell();

  const [avoid, setAvoid] = useState<Allergen[]>(dietaryPreferences?.avoidAllergens ?? []);
  const [diets, setDiets] = useState<DietTag[]>(dietaryPreferences?.requiredDiets ?? []);
  const [maxSpice, setMaxSpice] = useState<SpiceLevel | undefined>(dietaryPreferences?.maxSpiceLevel);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // The private document can arrive after the screen opens.
  useEffect(() => {
    setAvoid(dietaryPreferences?.avoidAllergens ?? []);
    setDiets(dietaryPreferences?.requiredDiets ?? []);
    setMaxSpice(dietaryPreferences?.maxSpiceLevel);
  }, [dietaryPreferences]);

  if (!currentUser) {
    return (
      <AppScreen>
        <EmptyState title={t('dietary.signedOutTitle')} description={t('dietary.signedOutDescription')} />
      </AppScreen>
    );
  }

  async function persist(next: Parameters<typeof saveDietaryPreferences>[0]) {
    setError('');
    setIsSaving(true);
    try {
      await saveDietaryPreferences(next);
      router.back();
    } catch (saveError) {
      setError(getFriendlyAuthError(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  const hasSaved = Boolean(dietaryPreferences);

  return (
    <AppScreen>
      <SectionTitle eyebrow={t('dietary.eyebrow')} title={t('dietary.title')} description={t('dietary.description')} />

      <View style={[styles.privacy, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
        <Text style={[styles.small, { color: theme.colors.text }]}>{t('dietary.privacy')}</Text>
      </View>

      <Section title={t('dietary.allergiesTitle')} hint={t('dietary.allergiesHint')} theme={theme}>
        <View style={styles.list}>
          {ALLERGENS.map((allergen) => {
            const on = avoid.includes(allergen);
            const info = ALLERGEN_INFO[allergen];
            return (
              <Pressable
                key={allergen}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => setAvoid((current) => toggle(current, allergen))}
                style={[
                  styles.allergenRow,
                  {
                    borderRadius: theme.radii.md,
                    borderColor: on ? theme.colors.accent : theme.colors.border,
                    backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
                  },
                ]}>
                <View style={[styles.code, { backgroundColor: on ? theme.colors.accent : theme.colors.surfaceMuted }]}>
                  <Text style={[styles.codeText, { color: on ? theme.colors.onAccent : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                    {info.menuCode}
                  </Text>
                </View>
                <View style={styles.grow}>
                  <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{info.label[locale]}</Text>
                  <Text style={[styles.small, { color: theme.colors.textMuted }]} numberOfLines={2}>
                    {info.hint[locale]}
                  </Text>
                </View>
                <View style={[styles.checkBox, { borderColor: on ? theme.colors.accent : theme.colors.border, backgroundColor: on ? theme.colors.accent : 'transparent' }]}>
                  {on ? <Text style={[styles.checkMark, { color: theme.colors.onAccent }]}>✓</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title={t('dietary.dietsTitle')} theme={theme}>
        <View style={styles.wrap}>
          {DIET_TAGS.map((diet) => (
            <Chip key={diet} label={DIET_LABELS[diet][locale]} on={diets.includes(diet)} onPress={() => setDiets((current) => toggle(current, diet))} theme={theme} />
          ))}
        </View>
      </Section>

      <Section title={t('dietary.spiceTitle')} hint={t('dietary.spiceHint')} theme={theme}>
        <View accessibilityRole="radiogroup" style={styles.wrap}>
          <Chip label={t('dietary.noSpiceLimit')} on={maxSpice === undefined} onPress={() => setMaxSpice(undefined)} theme={theme} />
          {SPICE_LEVELS.map((level) => (
            <Chip key={level} label={`${'🌶'.repeat(level) || '○'} ${SPICE_LABELS[level][locale]}`} on={maxSpice === level} onPress={() => setMaxSpice(level)} theme={theme} />
          ))}
        </View>
      </Section>

      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('dietary.disclaimer')}</Text>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.colors.errorTint, borderRadius: theme.radii.md }]}>
          <Text style={[styles.small, { color: theme.colors.error }]}>{error}</Text>
        </View>
      ) : null}

      <AppButton
        disabled={isSaving}
        fullWidth
        label={t('dietary.save')}
        loading={isSaving}
        loadingLabel={t('dietary.saving')}
        onPress={() => void persist({ avoidAllergens: avoid, requiredDiets: diets, ...(maxSpice !== undefined && { maxSpiceLevel: maxSpice }) })}
      />
      {hasSaved ? (
        <AppButton disabled={isSaving} fullWidth variant="ghost" label={t('dietary.deleteAll')} onPress={() => void persist(null)} />
      ) : null}
    </AppScreen>
  );
}

function Section({ title, hint, theme, children }: { title: string; hint?: string; theme: AppTheme; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{title}</Text>
      {hint ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function Chip({ label, on, onPress, theme }: { label: string; on: boolean; onPress: () => void; theme: AppTheme }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderRadius: theme.radii.pill,
          borderColor: on ? theme.colors.accent : theme.colors.border,
          backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
        },
      ]}>
      <Text style={[styles.body, { color: theme.colors.text, fontFamily: on ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  privacy: { padding: 12 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, lineHeight: 22 },
  list: { gap: 8 },
  allergenRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, padding: 12, minHeight: 56 },
  grow: { flex: 1, gap: 2 },
  code: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  codeText: { fontSize: 12, lineHeight: 15 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkMark: { fontSize: 14, lineHeight: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, minHeight: 38, justifyContent: 'center' },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  errorBox: { padding: 12 },
});
