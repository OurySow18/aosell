import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  ADDITIVE_DECLARATIONS,
  ADDITIVE_INFO,
  ALLERGEN_INFO,
  ALLERGENS,
  DIET_LABELS,
  DIET_TAGS,
  SPICE_LABELS,
  SPICE_LEVELS,
  applyDerivedFacts,
  deriveFromIngredients,
  foodDetailsFromDish,
  ingredientInfo,
  isDishKey,
  referenceDish,
  searchDishes,
  searchIngredients,
  validateFoodDetails,
  type AdditiveDeclaration,
  type Allergen,
  type DietTag,
  type FoodDetails,
  type FoodIssue,
  type IngredientKey,
} from '@aosell/core/culinary';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getCuisineLabel, getI18nLocale } from '@/lib/i18n';

type AppTheme = ReturnType<typeof useAppTheme>;

type Props = {
  value: FoodDetails;
  onChange: (next: FoodDetails) => void;
};

/** Diets the ingredients still allow; halal also needs no pork and no alcohol. */
function allowedDiets(ingredientKeys: readonly string[]): Set<DietTag> {
  const derived = new Set(deriveFromIngredients(ingredientKeys).diets);
  if (derived.has('noPork') && derived.has('alcoholFree')) derived.add('halal');
  return derived;
}

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

/**
 * Seller-side allergen & ingredient declaration for a food listing. Allergens
 * coming from catalog ingredients are locked on; any change to what the dish
 * contains clears the seller's confirmation so it is re-confirmed.
 */
export function FoodDeclarationEditor({ value, onChange }: Props) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const [dishQuery, setDishQuery] = useState('');
  const [ingredientQuery, setIngredientQuery] = useState('');
  const [extraIngredient, setExtraIngredient] = useState('');

  const derived = deriveFromIngredients(value.ingredientKeys);
  const dietsAllowed = allowedDiets(value.ingredientKeys);
  const issues = validateFoodDetails(value);
  const dishMatches = searchDishes(dishQuery).slice(0, 6);
  const ingredientMatches = searchIngredients(ingredientQuery, 8).filter((key) => !value.ingredientKeys.includes(key));
  const selectedDish = value.dishKey && isDishKey(value.dishKey) ? referenceDish(value.dishKey) : undefined;

  // Content changed → refresh derived facts, drop diets that no longer fit and
  // ask for a fresh confirmation.
  function changeContent(next: FoodDetails) {
    const withFacts = applyDerivedFacts(next);
    const fits = allowedDiets(withFacts.ingredientKeys);
    onChange({ ...withFacts, diets: withFacts.diets.filter((diet) => fits.has(diet)), allergensConfirmedAt: undefined });
  }

  function pickDish(key: string) {
    if (!isDishKey(key)) return;
    const fromDish = foodDetailsFromDish(key);
    setDishQuery('');
    changeContent({ ...fromDish, portion: value.portion, preparation: value.preparation, storage: value.storage });
  }

  function addIngredient(key: IngredientKey) {
    setIngredientQuery('');
    changeContent({ ...value, ingredientKeys: [...value.ingredientKeys, key] });
  }

  function removeIngredient(key: IngredientKey) {
    changeContent({ ...value, ingredientKeys: value.ingredientKeys.filter((entry) => entry !== key) });
  }

  function addExtraIngredient() {
    const name = extraIngredient.trim();
    if (!name || value.extraIngredients.includes(name)) return;
    setExtraIngredient('');
    changeContent({ ...value, extraIngredients: [...value.extraIngredients, name] });
  }

  function toggleAllergen(allergen: Allergen) {
    const allergens = toggle(value.allergens, allergen);
    changeContent({ ...value, allergens, mayContain: value.mayContain.filter((entry) => !allergens.includes(entry)) });
  }

  const textStyle = { color: theme.colors.text, fontFamily: theme.typography.body.fontFamily };
  const mutedStyle = { color: theme.colors.textMuted };
  const inputStyle = [
    styles.input,
    { borderColor: theme.colors.border, borderRadius: theme.radii.md, backgroundColor: theme.colors.surface, color: theme.colors.text },
  ];

  return (
    <View style={[styles.root, { borderColor: theme.colors.border, borderRadius: theme.radii.lg, backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('food.sectionTitle')}</Text>
        <Text style={[styles.hint, mutedStyle]}>{t('food.sectionHint')}</Text>
      </View>

      {/* Reference dish */}
      <Group title={t('food.referenceDish')} hint={selectedDish ? undefined : t('food.referenceDishHint')} theme={theme}>
        {selectedDish ? (
          <View style={styles.inline}>
            <Text style={[styles.body, textStyle]}>{t('food.referenceDishSelected', { dish: selectedDish.name[locale] })}</Text>
            <Pressable accessibilityRole="button" onPress={() => onChange({ ...value, dishKey: undefined })}>
              <Text style={[styles.link, { color: theme.colors.accent, fontFamily: theme.typography.label.fontFamily }]}>{t('food.clearReferenceDish')}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <TextInput value={dishQuery} onChangeText={setDishQuery} placeholder={t('food.searchDishPlaceholder')} placeholderTextColor={theme.colors.textMuted} style={inputStyle} />
            {dishMatches.map((key) => {
              const dish = referenceDish(key);
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  onPress={() => pickDish(key)}
                  style={[styles.resultRow, { borderColor: theme.colors.border, borderRadius: theme.radii.md, backgroundColor: theme.colors.surface }]}>
                  <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{dish.name[locale]}</Text>
                  <Text style={[styles.small, mutedStyle]} numberOfLines={1}>
                    {dish.cuisines.map((cuisine) => getCuisineLabel(cuisine)).join(' · ')}
                  </Text>
                </Pressable>
              );
            })}
          </>
        )}
      </Group>

      {/* Ingredients */}
      <Group title={t('food.ingredientsTitle')} theme={theme}>
        <View style={styles.wrap}>
          {value.ingredientKeys.map((key) => (
            <RemovableChip key={key} label={ingredientInfo(key).label[locale]} onRemove={() => removeIngredient(key)} removeLabel={t('food.remove', { item: ingredientInfo(key).label[locale] })} theme={theme} />
          ))}
          {value.extraIngredients.map((name) => (
            <RemovableChip
              key={`extra-${name}`}
              label={name}
              onRemove={() => changeContent({ ...value, extraIngredients: value.extraIngredients.filter((entry) => entry !== name) })}
              removeLabel={t('food.remove', { item: name })}
              theme={theme}
            />
          ))}
        </View>
        <TextInput value={ingredientQuery} onChangeText={setIngredientQuery} placeholder={t('food.ingredientSearchPlaceholder')} placeholderTextColor={theme.colors.textMuted} style={inputStyle} />
        {ingredientMatches.length ? (
          <View style={styles.wrap}>
            {ingredientMatches.map((key) => (
              <Chip key={key} label={`+ ${ingredientInfo(key).label[locale]}`} on={false} onPress={() => addIngredient(key)} theme={theme} />
            ))}
          </View>
        ) : null}
        <View style={styles.inline}>
          <TextInput
            value={extraIngredient}
            onChangeText={setExtraIngredient}
            onSubmitEditing={addExtraIngredient}
            placeholder={t('food.extraIngredientPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            style={[inputStyle, styles.grow]}
          />
          <Pressable accessibilityRole="button" onPress={addExtraIngredient} style={[styles.addButton, { borderColor: theme.colors.text, borderRadius: theme.radii.md }]}>
            <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('food.add')}</Text>
          </Pressable>
        </View>
      </Group>

      {/* Allergens */}
      <Group title={t('food.allergensTitle')} hint={t('food.allergensHint')} theme={theme}>
        <View style={styles.wrap}>
          {ALLERGENS.map((allergen) => {
            const locked = derived.allergens.includes(allergen);
            return (
              <Chip
                key={allergen}
                code={ALLERGEN_INFO[allergen].menuCode}
                label={ALLERGEN_INFO[allergen].label[locale]}
                note={locked ? t('food.fromIngredients') : undefined}
                on={value.allergens.includes(allergen)}
                disabled={locked}
                onPress={() => toggleAllergen(allergen)}
                theme={theme}
              />
            );
          })}
        </View>
      </Group>

      <Group title={t('food.mayContainTitle')} hint={t('food.mayContainHint')} theme={theme}>
        <View style={styles.wrap}>
          {ALLERGENS.filter((allergen) => !value.allergens.includes(allergen)).map((allergen) => (
            <Chip
              key={allergen}
              code={ALLERGEN_INFO[allergen].menuCode}
              label={ALLERGEN_INFO[allergen].label[locale]}
              on={value.mayContain.includes(allergen)}
              onPress={() => changeContent({ ...value, mayContain: toggle(value.mayContain, allergen) })}
              theme={theme}
            />
          ))}
        </View>
      </Group>

      <Group title={t('food.additivesTitle')} theme={theme}>
        <View style={styles.wrap}>
          {ADDITIVE_DECLARATIONS.map((additive: AdditiveDeclaration) => (
            <Chip
              key={additive}
              label={ADDITIVE_INFO[additive].label[locale]}
              on={value.additives.includes(additive)}
              onPress={() => onChange({ ...value, additives: toggle(value.additives, additive), allergensConfirmedAt: undefined })}
              theme={theme}
            />
          ))}
        </View>
      </Group>

      <Group title={t('food.dietsTitle')} hint={t('food.halalHint')} theme={theme}>
        <View style={styles.wrap}>
          {DIET_TAGS.map((diet) => (
            <Chip
              key={diet}
              label={DIET_LABELS[diet][locale]}
              on={value.diets.includes(diet)}
              disabled={!dietsAllowed.has(diet) && !value.diets.includes(diet)}
              onPress={() => onChange({ ...value, diets: toggle(value.diets, diet) })}
              theme={theme}
            />
          ))}
        </View>
      </Group>

      <Group title={t('food.spiceTitle')} theme={theme}>
        <View accessibilityRole="radiogroup" style={styles.wrap}>
          {SPICE_LEVELS.map((level) => (
            <Chip key={level} label={`${'🌶'.repeat(level) || '○'} ${SPICE_LABELS[level][locale]}`} on={value.spiceLevel === level} onPress={() => onChange({ ...value, spiceLevel: level })} theme={theme} />
          ))}
        </View>
        <CheckRow label={t('food.chiliOnSide')} checked={Boolean(value.chiliOnSide)} onPress={() => onChange({ ...value, chiliOnSide: !value.chiliOnSide })} theme={theme} />
      </Group>

      {issues.length ? <IssueList issues={issues} theme={theme} /> : null}

      <CheckRow
        label={t('food.confirm')}
        checked={Boolean(value.allergensConfirmedAt)}
        onPress={() => onChange({ ...value, allergensConfirmedAt: value.allergensConfirmedAt ? undefined : new Date().toISOString() })}
        theme={theme}
        strong
      />
    </View>
  );
}

function IssueList({ issues, theme }: { issues: FoodIssue[]; theme: AppTheme }) {
  const { t } = useLocale();
  const locale = getI18nLocale();
  return (
    <View style={styles.issues}>
      {issues.map((issue, index) => (
        <Text key={`${issue.code}-${index}`} style={[styles.small, { color: issue.severity === 'error' ? theme.colors.error : theme.colors.textMuted }]}>
          {issue.severity === 'error' ? '● ' : '○ '}
          {t(`food.issue.${issue.code}`, {
            allergen: issue.allergen ? ALLERGEN_INFO[issue.allergen].label[locale] : '',
            additive: issue.additive ? ADDITIVE_INFO[issue.additive].label[locale] : '',
            diet: issue.diet ? DIET_LABELS[issue.diet][locale] : '',
          })}
        </Text>
      ))}
    </View>
  );
}

function Group({ title, hint, theme, children }: { title: string; hint?: string; theme: AppTheme; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{title}</Text>
      {hint ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function Chip({
  label,
  code,
  note,
  on,
  disabled,
  onPress,
  theme,
}: {
  label: string;
  code?: string;
  note?: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
  theme: AppTheme;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderRadius: theme.radii.pill,
          borderColor: on ? theme.colors.accent : theme.colors.border,
          backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
          opacity: disabled && !on ? theme.motion.disabledOpacity : 1,
        },
      ]}>
      {code ? (
        <View style={[styles.code, { backgroundColor: on ? theme.colors.accent : theme.colors.surfaceMuted }]}>
          <Text style={[styles.codeText, { color: on ? theme.colors.onAccent : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{code}</Text>
        </View>
      ) : null}
      <Text style={[styles.chipText, { color: theme.colors.text, fontFamily: on ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>{label}</Text>
      {note ? <Text style={[styles.chipNote, { color: theme.colors.textMuted }]}>{note}</Text> : null}
    </Pressable>
  );
}

function RemovableChip({ label, onRemove, removeLabel, theme }: { label: string; onRemove: () => void; removeLabel: string; theme: AppTheme }) {
  return (
    <View style={[styles.chip, { borderRadius: theme.radii.pill, borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.chipText, { color: theme.colors.text }]}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={removeLabel} hitSlop={8} onPress={onRemove}>
        <Text style={[styles.chipText, { color: theme.colors.textMuted }]}>✕</Text>
      </Pressable>
    </View>
  );
}

function CheckRow({ label, checked, onPress, theme, strong }: { label: string; checked: boolean; onPress: () => void; theme: AppTheme; strong?: boolean }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onPress} style={styles.checkRow}>
      <View
        style={[
          styles.checkBox,
          { borderColor: checked ? theme.colors.accent : theme.colors.border, backgroundColor: checked ? theme.colors.accent : theme.colors.surface },
        ]}>
        {checked ? <Text style={[styles.checkMark, { color: theme.colors.onAccent }]}>✓</Text> : null}
      </View>
      <Text style={[styles.body, styles.grow, { color: theme.colors.text, fontFamily: strong ? theme.typography.label.fontFamily : theme.typography.body.fontFamily }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { borderWidth: 1, padding: 16, gap: 18 },
  header: { gap: 4 },
  title: { fontSize: 17, lineHeight: 22 },
  group: { gap: 8 },
  groupTitle: { fontSize: 14, lineHeight: 19 },
  hint: { fontSize: 13, lineHeight: 18 },
  small: { fontSize: 12, lineHeight: 17 },
  body: { fontSize: 14, lineHeight: 20 },
  link: { fontSize: 14, lineHeight: 20 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  grow: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, minHeight: 44, paddingHorizontal: 12, fontSize: 14 },
  resultRow: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  addButton: { borderWidth: 1.5, minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, minHeight: 36 },
  chipText: { fontSize: 13, lineHeight: 18 },
  chipNote: { fontSize: 11, lineHeight: 14 },
  code: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  codeText: { fontSize: 11, lineHeight: 14 },
  issues: { gap: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkMark: { fontSize: 14, lineHeight: 16 },
});
