import { StyleSheet, Text, View } from 'react-native';

import {
  ALLERGEN_INFO,
  COOK_LANGUAGES,
  DIET_LABELS,
  KITCHEN_TYPE_LABELS,
  ORDERING_MODE_LABELS,
  WEEKDAYS,
  WEEKDAY_LABELS,
  isDishKey,
  referenceDish,
  type CookProfile,
} from '@aosell/core/culinary';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';

/** Public summary of a cook profile on the seller page. */
export function CookInfoPanel({ cook, showHours = true }: { cook: CookProfile; /** Home cooks have no opening hours. */ showHours?: boolean }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();

  const languages = cook.spokenLanguages.map((code) => COOK_LANGUAGES.find((language) => language.code === code)?.label ?? code);
  const signature = cook.signatureDishKeys.filter(isDishKey).map((key) => referenceDish(key).name[locale]);
  const hours = WEEKDAYS.map((day) => {
    const slot = cook.schedule.find((entry) => entry.day === day);
    return { day, text: slot ? `${slot.opensAt}–${slot.closesAt}` : t('cookProfile.closed') };
  });
  const { allergenHandling } = cook;

  const lines: { label: string; value: string }[] = [
    { label: t('cookProfile.kitchenType'), value: KITCHEN_TYPE_LABELS[cook.kitchenType][locale] },
    ...(signature.length ? [{ label: t('cookProfile.signatureDishes'), value: signature.join(', ') }] : []),
    ...(languages.length ? [{ label: t('cookProfile.languages'), value: languages.join(', ') }] : []),
    ...(cook.dietsOffered.length ? [{ label: t('cookProfile.dietsOffered'), value: cook.dietsOffered.map((diet) => DIET_LABELS[diet][locale]).join(', ') }] : []),
    { label: t('cookProfile.orderingMode'), value: ORDERING_MODE_LABELS[cook.ordering.mode][locale] },
    ...(cook.catering?.available ? [{ label: t('cookProfile.catering'), value: '✓' }] : []),
  ];

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
      <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('cookProfile.title')}</Text>
      {cook.bio ? <Text style={[styles.body, { color: theme.colors.textMuted }]}>{cook.bio}</Text> : null}

      {lines.map((line) => (
        <View key={line.label} style={styles.line}>
          <Text style={[styles.label, { color: theme.colors.textMuted }]}>{line.label}</Text>
          <Text style={[styles.value, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{line.value}</Text>
        </View>
      ))}

      {showHours && cook.schedule.length ? (
        <View style={styles.hours}>
          {hours.map((entry) => (
            <View key={entry.day} style={styles.hourCell}>
              <Text style={[styles.label, { color: theme.colors.textMuted }]}>{WEEKDAY_LABELS[entry.day][locale]}</Text>
              <Text style={[styles.small, { color: theme.colors.text }]}>{entry.text}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {allergenHandling.presentInKitchen.length || allergenHandling.notice ? (
        <View style={[styles.allergens, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
          <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('cookProfile.allergensTitle')}</Text>
          {allergenHandling.presentInKitchen.length ? (
            <Text style={[styles.small, { color: theme.colors.text }]}>
              {t('cookProfile.presentInKitchen')}: {allergenHandling.presentInKitchen.map((allergen) => ALLERGEN_INFO[allergen].label[locale]).join(', ')}
            </Text>
          ) : null}
          {allergenHandling.canPrepareWithout.length ? (
            <Text style={[styles.small, { color: theme.colors.text }]}>
              {t('cookProfile.canPrepareWithout')}: {allergenHandling.canPrepareWithout.map((allergen) => ALLERGEN_INFO[allergen].label[locale]).join(', ')}
            </Text>
          ) : null}
          {allergenHandling.notice ? <Text style={[styles.small, { color: theme.colors.text }]}>{allergenHandling.notice}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, gap: 10 },
  title: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 14, lineHeight: 20 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  label: { fontSize: 12, lineHeight: 17 },
  value: { fontSize: 13, lineHeight: 18, flexShrink: 1, textAlign: 'right' },
  small: { fontSize: 12, lineHeight: 17 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hourCell: { minWidth: 76, gap: 2 },
  allergens: { padding: 12, gap: 4 },
});
