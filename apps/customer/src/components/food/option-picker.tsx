import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALLERGEN_INFO, choiceAllergens, toggleChoice, type OptionGroup, type OptionSelection, type SelectionIssue } from '@aosell/core/culinary';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils/format';

/** Buyer-side choice of a meal's options, before adding to cart. */
export function OptionPicker({
  groups,
  selection,
  onChange,
  issues,
}: {
  groups: OptionGroup[];
  selection: OptionSelection;
  onChange: (next: OptionSelection) => void;
  /** Shown only after a failed add-to-cart. */
  issues?: SelectionIssue[];
}) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();

  return (
    <View style={styles.root}>
      {groups.map((group) => {
        const picked = selection[group.id] ?? [];
        const single = group.maxSelect === 1;
        const rule =
          group.minSelect > 0
            ? group.minSelect === group.maxSelect
              ? t('options.pickExactly', { count: group.minSelect })
              : t('options.pickBetween', { min: group.minSelect, max: group.maxSelect })
            : t('options.pickUpTo', { count: group.maxSelect });
        const groupIssue = issues?.find((issue) => issue.groupId === group.id);
        return (
          <View
            key={group.id}
            accessibilityRole={single ? 'radiogroup' : undefined}
            style={[
              styles.group,
              {
                borderColor: groupIssue ? theme.colors.error : theme.colors.border,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radii.lg,
              },
            ]}>
            <View style={styles.groupHead}>
              <Text style={[styles.groupTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{group.label}</Text>
              <Text style={[styles.badge, { color: group.minSelect > 0 ? theme.colors.text : theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
                {group.minSelect > 0 ? t('options.required') : t('options.optional')} · {rule}
              </Text>
            </View>
            {group.choices.map((choice) => {
              const on = picked.includes(choice.id);
              const allergens = choiceAllergens(choice);
              return (
                <Pressable
                  key={choice.id}
                  accessibilityRole={single ? 'radio' : 'checkbox'}
                  accessibilityState={single ? { selected: on, disabled: !choice.available } : { checked: on, disabled: !choice.available }}
                  disabled={!choice.available}
                  onPress={() => onChange(toggleChoice(group, selection, choice.id))}
                  style={[styles.choice, { borderTopColor: theme.colors.border, opacity: choice.available ? 1 : theme.motion.disabledOpacity }]}>
                  <View
                    style={[
                      single ? styles.radio : styles.check,
                      { borderColor: on ? theme.colors.accent : theme.colors.border, backgroundColor: on ? theme.colors.accent : 'transparent' },
                    ]}>
                    {on ? <Text style={[styles.mark, { color: theme.colors.onAccent }]}>{single ? '●' : '✓'}</Text> : null}
                  </View>
                  <View style={styles.grow}>
                    <Text style={[styles.body, { color: theme.colors.text, fontFamily: on ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>
                      {choice.label}
                      {choice.available ? '' : ` · ${t('options.soldOut')}`}
                    </Text>
                    {allergens.length ? (
                      <Text style={[styles.small, { color: theme.colors.textMuted }]}>
                        {t('food.contains')}: {allergens.map((allergen) => ALLERGEN_INFO[allergen].label[locale]).join(', ')}
                      </Text>
                    ) : null}
                  </View>
                  {choice.priceDeltaCents ? (
                    <Text style={[styles.body, { color: theme.colors.text }]}>+{formatMoney({ amountCents: choice.priceDeltaCents, currency: 'EUR' })}</Text>
                  ) : null}
                </Pressable>
              );
            })}
            {groupIssue ? <Text style={[styles.small, { color: theme.colors.error }]}>{t(`options.selectionIssue.${groupIssue.code}`)}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  group: { borderWidth: 1, padding: 14, gap: 4 },
  groupHead: { gap: 2, paddingBottom: 6 },
  groupTitle: { fontSize: 16, lineHeight: 21 },
  badge: { fontSize: 12, lineHeight: 16 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingVertical: 12, minHeight: 48 },
  grow: { flex: 1, gap: 2 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  mark: { fontSize: 12, lineHeight: 14 },
});
