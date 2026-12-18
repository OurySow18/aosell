import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { REGION_LABELS, cuisineLabels, cuisinesByRegion, type AfricanRegion, type Cuisine } from '@aosell/core/culinary/cuisines';

import { useSellerUi } from './context';
import { Icon, fonts } from './ui';

const REGION_ORDER: readonly AfricanRegion[] = ['west', 'central', 'east', 'north', 'southern', 'indianOcean', 'diaspora'];

function normalize(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Choosing cuisines among ~50 without a wall of buttons: the seller's own
 * specialties as one-tap chips, then a field that opens a searchable list
 * grouped by region. `multiple` picks several (a shop's specialties), else
 * one (the cuisine of a dish). Used by the customer and seller apps alike.
 */
export function CuisinePicker({
  label,
  value,
  onChange,
  multiple = false,
  suggestions = [],
  error,
}: {
  label: string;
  value: Cuisine[];
  onChange: (next: Cuisine[]) => void;
  multiple?: boolean;
  /** Shown as one-tap chips above the field (the seller's specialties). */
  suggestions?: Cuisine[];
  error?: string;
}) {
  const { theme, t, locale } = useSellerUi();
  const labels = useMemo(() => cuisineLabels(locale), [locale]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const needle = normalize(query);
    const matches = (cuisine: Cuisine) => !needle || normalize(labels[cuisine]).includes(needle);
    const regions = REGION_ORDER.map((region) => ({
      key: region,
      title: REGION_LABELS[region][locale],
      data: cuisinesByRegion(region)
        .filter(matches)
        .sort((a, b) => labels[a].localeCompare(labels[b], locale)),
    })).filter((section) => section.data.length);
    const pinned = suggestions.filter(matches);
    return pinned.length && !needle ? [{ key: 'mine', title: t('cuisinePicker.yours'), data: pinned }, ...regions] : regions;
  }, [query, suggestions, labels, locale, t]);

  function toggle(cuisine: Cuisine) {
    if (!multiple) {
      onChange([cuisine]);
      setOpen(false);
      setQuery('');
      return;
    }
    onChange(value.includes(cuisine) ? value.filter((item) => item !== cuisine) : [...value, cuisine]);
  }

  // Chips: the suggestions (single) or what is already picked (multiple).
  const chips = multiple ? value : suggestions;
  const fieldShowsValue = !multiple && value[0] && !suggestions.includes(value[0]);
  const fieldText = multiple
    ? t('cuisinePicker.add')
    : fieldShowsValue
      ? labels[value[0]]
      : suggestions.length
        ? t('cuisinePicker.other')
        : t('cuisinePicker.choose');

  return (
    <View style={styles.root}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>

      {chips.length ? (
        <View accessibilityRole={multiple ? undefined : 'radiogroup'} style={styles.chips}>
          {chips.map((cuisine) => {
            const on = value.includes(cuisine);
            return (
              <Pressable
                key={cuisine}
                accessibilityRole={multiple ? 'button' : 'radio'}
                accessibilityState={multiple ? undefined : { checked: on }}
                accessibilityLabel={multiple ? t('cuisinePicker.remove', { name: labels[cuisine] }) : labels[cuisine]}
                onPress={() => toggle(cuisine)}
                style={[
                  styles.chip,
                  on
                    ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text }
                    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}>
                <Text style={[styles.chipText, { color: on ? theme.colors.background : theme.colors.text }]}>{labels[cuisine]}</Text>
                {multiple ? <Icon name="close" size={14} color={theme.colors.background} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${fieldText}`}
        accessibilityHint={t('cuisinePicker.openHint')}
        onPress={() => setOpen(true)}
        style={[styles.field, { borderColor: error ? theme.colors.error : theme.colors.borderStrong, backgroundColor: theme.colors.surface }]}>
        <Icon name="search" size={18} color={theme.colors.textMuted} />
        <Text numberOfLines={1} style={[styles.fieldText, { color: fieldShowsValue ? theme.colors.text : theme.colors.textMuted }]}>
          {fieldText}
        </Text>
        <Icon name="chevronDown" size={18} color={theme.colors.textMuted} />
      </Pressable>
      {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined} onRequestClose={() => setOpen(false)}>
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={[styles.sheet, { backgroundColor: theme.colors.background }]}>
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={[styles.sheetTitle, { color: theme.colors.text }]}>
                {label}
              </Text>
              {multiple ? (
                <Text style={[styles.sheetCount, { color: theme.colors.textMuted }]}>{t('cuisinePicker.selected', { count: value.length })}</Text>
              ) : null}
            </View>
            {multiple ? (
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={[styles.doneButton, { backgroundColor: theme.colors.accent }]}>
                <Text style={[styles.doneText, { color: theme.colors.onAccent }]}>{t('cuisinePicker.done')}</Text>
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel={t('cuisinePicker.close')} hitSlop={10} onPress={() => setOpen(false)}>
                <Icon name="close" size={22} color={theme.colors.text} />
              </Pressable>
            )}
          </View>
          <View style={[styles.search, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
            <Icon name="search" size={18} color={theme.colors.textMuted} />
            <TextInput
              accessibilityLabel={t('cuisinePicker.search')}
              autoCorrect={false}
              value={query}
              onChangeText={setQuery}
              placeholder={t('cuisinePicker.search')}
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.searchInput, { color: theme.colors.text }]}
            />
            {query ? (
              <Pressable accessibilityRole="button" accessibilityLabel={t('cuisinePicker.close')} hitSlop={8} onPress={() => setQuery('')}>
                <Icon name="close" size={16} color={theme.colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <SectionList
            sections={sections}
            keyExtractor={(item, index) => `${item}-${index}`}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled
            contentContainerStyle={styles.listContent}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.sectionHeader, { color: theme.colors.textMuted, backgroundColor: theme.colors.background }]}>
                {section.title.toUpperCase()}
              </Text>
            )}
            renderItem={({ item }) => {
              const on = value.includes(item);
              return (
                <Pressable
                  accessibilityRole={multiple ? 'checkbox' : 'radio'}
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(item)}
                  style={({ pressed }) => [styles.row, { borderBottomColor: theme.colors.border }, pressed && { backgroundColor: theme.colors.surfaceMuted }]}>
                  <Text style={[styles.rowText, { color: theme.colors.text, fontFamily: on ? fonts.semi : fonts.body }]}>{labels[item]}</Text>
                  {on ? <Icon name="check" size={18} color={theme.colors.success} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={<Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('cuisinePicker.noMatch')}</Text>}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  label: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1 },
  chipText: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  field: { minHeight: 50, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  fieldText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 20 },
  error: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  sheet: { flex: 1 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  sheetTitle: { fontFamily: fonts.headingSemi, fontSize: 18, lineHeight: 24 },
  sheetCount: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  doneButton: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  doneText: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20 },
  search: { marginHorizontal: 20, marginBottom: 8, borderWidth: 1, borderRadius: 14, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 15, paddingVertical: 10 },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  sectionHeader: { fontFamily: fonts.semi, fontSize: 11, lineHeight: 14, letterSpacing: 0.4, paddingTop: 18, paddingBottom: 6 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { fontSize: 15, lineHeight: 20 },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, paddingTop: 24, textAlign: 'center' },
});
