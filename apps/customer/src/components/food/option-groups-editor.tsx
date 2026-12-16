import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ALLERGEN_INFO,
  ALLERGENS,
  MAX_OPTION_CHOICES,
  MAX_OPTION_GROUPS,
  OPTION_TEMPLATES,
  OPTION_TEMPLATE_KEYS,
  WEEKDAYS,
  WEEKDAY_LABELS,
  choiceAllergens,
  newOptionId,
  optionGroupFromTemplate,
  validateOptionGroups,
  type Allergen,
  type ListingAvailability,
  type OptionChoice,
  type OptionGroup,
} from '@aosell/core/culinary';
import { CheckRow, Chip, ChipRow, FormGroup, NumberField, TextField, formStyles } from '@/components/food/form-controls';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

function euros(cents: number) {
  return cents ? (cents / 100).toFixed(2).replace(/\.00$/, '') : '';
}

function parseEuros(text: string) {
  const normalized = text.replace(',', '.').replace(/[^\d.]/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

/** Seller-side editor for a meal's options (sides, sizes, extras…). */
export function OptionGroupsEditor({ value, onChange }: { value: OptionGroup[]; onChange: (next: OptionGroup[]) => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const issues = validateOptionGroups(value);

  function updateGroup(id: string, patch: Partial<OptionGroup>) {
    onChange(value.map((group) => (group.id === id ? { ...group, ...patch } : group)));
  }

  function updateChoice(group: OptionGroup, choiceId: string, patch: Partial<OptionChoice>) {
    updateGroup(group.id, { choices: group.choices.map((choice) => (choice.id === choiceId ? { ...choice, ...patch } : choice)) });
  }

  function addChoice(group: OptionGroup) {
    updateGroup(group.id, {
      choices: [...group.choices, { id: newOptionId('c'), label: '', priceDeltaCents: 0, allergens: [], available: true }],
    });
  }

  function moveGroup(index: number, delta: number) {
    const next = [...value];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <View style={[styles.root, { borderColor: theme.colors.border, borderRadius: theme.radii.lg, backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('options.title')}</Text>
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('options.hint')}</Text>
      </View>

      {value.map((group, index) => {
        const groupIssues = issues.filter((issue) => issue.groupId === group.id);
        const required = group.minSelect > 0;
        return (
          <View key={group.id} style={[styles.group, { borderColor: theme.colors.border, borderRadius: theme.radii.md, backgroundColor: theme.colors.surface }]}>
            <View style={styles.groupHead}>
              <TextField value={group.label} onChangeText={(label) => updateGroup(group.id, { label })} placeholder={t('options.groupLabelPlaceholder')} />
              <SmallButton label="↑" accessibilityLabel={t('options.moveUp')} onPress={() => moveGroup(index, -1)} />
              <SmallButton label="↓" accessibilityLabel={t('options.moveDown')} onPress={() => moveGroup(index, 1)} />
              <SmallButton label="✕" accessibilityLabel={t('options.removeGroup')} onPress={() => onChange(value.filter((entry) => entry.id !== group.id))} danger />
            </View>

            <ChipRow radio>
              <Chip radio label={t('options.required')} on={required} onPress={() => updateGroup(group.id, { minSelect: Math.max(1, group.minSelect) })} />
              <Chip radio label={t('options.optional')} on={!required} onPress={() => updateGroup(group.id, { minSelect: 0 })} />
            </ChipRow>
            <View style={formStyles.row}>
              {required ? <NumberField label={t('options.minSelect')} value={group.minSelect} onChange={(minSelect) => updateGroup(group.id, { minSelect: Math.max(1, minSelect ?? 1) })} /> : null}
              <NumberField label={t('options.maxSelect')} value={group.maxSelect} onChange={(maxSelect) => updateGroup(group.id, { maxSelect: Math.max(1, maxSelect ?? 1) })} />
            </View>

            {group.choices.map((choice) => {
              const derived = choiceAllergens({ ingredientKeys: choice.ingredientKeys, allergens: [] });
              return (
                <View key={choice.id} style={[styles.choice, { borderTopColor: theme.colors.border }]}>
                  <View style={formStyles.row}>
                    <TextField value={choice.label} onChangeText={(label) => updateChoice(group, choice.id, { label })} placeholder={t('options.choiceLabelPlaceholder')} />
                    <TextField
                      value={euros(choice.priceDeltaCents)}
                      onChangeText={(text) => updateChoice(group, choice.id, { priceDeltaCents: parseEuros(text) })}
                      placeholder={t('options.pricePlaceholder')}
                      keyboardType="decimal-pad"
                      style={styles.price}
                    />
                  </View>
                  <View style={styles.choiceMeta}>
                    <CheckRow label={t('options.available')} checked={choice.available} onPress={() => updateChoice(group, choice.id, { available: !choice.available })} />
                    <Pressable accessibilityRole="button" onPress={() => updateGroup(group.id, { choices: group.choices.filter((entry) => entry.id !== choice.id) })}>
                      <Text style={[styles.small, { color: theme.colors.error, fontFamily: theme.typography.label.fontFamily }]}>{t('options.removeChoice')}</Text>
                    </Pressable>
                  </View>
                  <FormGroup title={t('options.choiceAllergens')}>
                    <ChipRow>
                      {ALLERGENS.map((allergen: Allergen) => {
                        const locked = derived.includes(allergen);
                        return (
                          <Chip
                            key={allergen}
                            code={ALLERGEN_INFO[allergen].menuCode}
                            label={ALLERGEN_INFO[allergen].label[locale]}
                            on={locked || choice.allergens.includes(allergen)}
                            disabled={locked}
                            onPress={() => updateChoice(group, choice.id, { allergens: toggle(choice.allergens, allergen) })}
                          />
                        );
                      })}
                    </ChipRow>
                  </FormGroup>
                </View>
              );
            })}
            {group.choices.length < MAX_OPTION_CHOICES ? (
              <Pressable accessibilityRole="button" onPress={() => addChoice(group)}>
                <Text style={[styles.link, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>+ {t('options.addChoice')}</Text>
              </Pressable>
            ) : null}
            {groupIssues.map((issue) => (
              <Text key={issue.code} style={[styles.small, { color: theme.colors.error }]}>
                {t(`options.issue.${issue.code}`)}
              </Text>
            ))}
          </View>
        );
      })}

      {value.length < MAX_OPTION_GROUPS ? (
        <FormGroup title={t('options.addGroup')}>
          <ChipRow>
            {OPTION_TEMPLATE_KEYS.map((key) => (
              <Chip key={key} label={`+ ${OPTION_TEMPLATES[key].label[locale]}`} on={false} onPress={() => onChange([...value, optionGroupFromTemplate(key, locale)])} />
            ))}
            <Chip
              label={`+ ${t('options.customGroup')}`}
              on={false}
              onPress={() => onChange([...value, { id: newOptionId('g'), label: '', minSelect: 0, maxSelect: 1, choices: [] }])}
            />
          </ChipRow>
        </FormGroup>
      ) : null}
    </View>
  );
}

/** When the dish is served: days and an optional time window. */
export function AvailabilityEditor({ value, onChange }: { value?: ListingAvailability; onChange: (next?: ListingAvailability) => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const days = value?.days ?? [];

  function update(patch: Partial<ListingAvailability>) {
    const next = { ...value, ...patch };
    const empty = !next.days?.length && !next.from && !next.until;
    onChange(empty ? undefined : next);
  }

  return (
    <View style={[styles.root, { borderColor: theme.colors.border, borderRadius: theme.radii.lg, backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('options.availabilityTitle')}</Text>
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('options.availabilityHint')}</Text>
      </View>
      <ChipRow>
        {WEEKDAYS.map((day) => (
          <Chip key={day} label={WEEKDAY_LABELS[day][locale]} on={days.includes(day)} onPress={() => update({ days: toggle(days, day) })} />
        ))}
      </ChipRow>
      <View style={formStyles.row}>
        <TextField label={t('options.from')} value={value?.from ?? ''} placeholder="11:30" onChangeText={(from) => update({ from: from || undefined })} />
        <TextField label={t('options.until')} value={value?.until ?? ''} placeholder="15:00" onChangeText={(until) => update({ until: until || undefined })} />
      </View>
    </View>
  );
}

function SmallButton({ label, accessibilityLabel, onPress, danger }: { label: string; accessibilityLabel: string; onPress: () => void; danger?: boolean }) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={6}
      style={[styles.smallButton, { borderColor: danger ? theme.colors.error : theme.colors.border, borderRadius: theme.radii.md }]}>
      <Text style={[styles.body, { color: danger ? theme.colors.error : theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { borderWidth: 1, padding: 16, gap: 14 },
  header: { gap: 4 },
  title: { fontSize: 17, lineHeight: 22 },
  small: { fontSize: 12, lineHeight: 17 },
  body: { fontSize: 14, lineHeight: 20 },
  link: { fontSize: 14, lineHeight: 20 },
  group: { borderWidth: 1, padding: 12, gap: 10 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  choice: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  choiceMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  price: { maxWidth: 110 },
  smallButton: { width: 36, height: 36, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
