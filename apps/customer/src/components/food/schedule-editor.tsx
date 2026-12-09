import { Pressable, StyleSheet, Text, View } from 'react-native';

import { WEEKDAYS, WEEKDAY_LABELS, isValidTime, type OpeningSlot, type Weekday } from '@aosell/core/culinary';
import { TextField, formStyles } from '@/components/food/form-controls';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';

const DEFAULT_SLOT = { opensAt: '11:30', closesAt: '21:00' };

/** Weekly opening hours, one slot per day; tap a day to open or close it. */
export function ScheduleEditor({
  value,
  onChange,
  defaultSlot = DEFAULT_SLOT,
}: {
  value: OpeningSlot[];
  onChange: (next: OpeningSlot[]) => void;
  defaultSlot?: { opensAt: string; closesAt: string };
}) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();

  const slotFor = (day: Weekday) => value.find((slot) => slot.day === day);
  function setSlot(day: Weekday, patch?: Partial<{ opensAt: string; closesAt: string }>) {
    const others = value.filter((slot) => slot.day !== day);
    if (!patch) return onChange(others);
    const current = slotFor(day) ?? { day, ...defaultSlot };
    onChange([...others, { ...current, ...patch }].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day)));
  }

  return (
    <>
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
                <TextField value={slot.opensAt} onChangeText={(opensAt) => setSlot(day, { opensAt })} placeholder={defaultSlot.opensAt} accessibilityLabel={t('cookProfile.opensAt')} />
                <TextField value={slot.closesAt} onChangeText={(closesAt) => setSlot(day, { closesAt })} placeholder={defaultSlot.closesAt} accessibilityLabel={t('cookProfile.closesAt')} />
              </View>
            ) : (
              <Text style={[styles.small, styles.grow, { color: theme.colors.textMuted }]}>{t('cookProfile.closed')}</Text>
            )}
            {invalid ? <Text style={[styles.small, { color: theme.colors.error }]}>!</Text> : null}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  small: { fontSize: 12, lineHeight: 17 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayToggle: { width: 56, minHeight: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 14, lineHeight: 18 },
});
