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

function unique(list: Cuisine[]) {
  return Array.from(new Set(list));
}

/**
 * Choosing cuisines among ~50 without a wall of buttons. The cuisines that
 * matter are chips; a field opens a searchable checklist grouped by region,
 * confirmed with one button.
 *
 * - `multiple` (a shop's specialties): the chips are the picked cuisines;
 *   the checklist edits that list.
 * - single (the cuisine of a dish): the chips are the seller's specialties,
 *   one is picked. The checklist adds cuisines to the chips (and, through
 *   `onAddSuggestions`, to the specialties) and picks the first one added.
 */
export function CuisinePicker({
  label,
  value,
  onChange,
  multiple = false,
  suggestions = [],
  onAddSuggestions,
  error,
}: {
  label: string;
  value: Cuisine[];
  onChange: (next: Cuisine[]) => void;
  multiple?: boolean;
  /** Single mode: the seller's specialties, shown as chips. */
  suggestions?: Cuisine[];
  /** Single mode: called with the cuisines ticked in the list. */
  onAddSuggestions?: (added: Cuisine[]) => void;
  error?: string;
}) {
  const { theme, t, locale } = useSellerUi();
  const labels = useMemo(() => cuisineLabels(locale), [locale]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Cuisine[]>([]);
  // Added in this form, before the specialties come back from the server.
  const [added, setAdded] = useState<Cuisine[]>([]);

  const chips = useMemo(() => (multiple ? value : unique([...suggestions, ...added, ...value])), [multiple, value, suggestions, added]);

  const sections = useMemo(() => {
    const needle = normalize(query);
    // In single mode the list only offers cuisines that are not chips yet.
    const offered = (cuisine: Cuisine) => (multiple || !chips.includes(cuisine)) && (!needle || normalize(labels[cuisine]).includes(needle));
    return REGION_ORDER.map((region) => ({
      key: region,
      title: REGION_LABELS[region][locale],
      data: cuisinesByRegion(region)
        .filter(offered)
        .sort((a, b) => labels[a].localeCompare(labels[b], locale)),
    })).filter((section) => section.data.length);
  }, [query, multiple, chips, labels, locale]);

  function openList() {
    setDraft(multiple ? value : []);
    setQuery('');
    setOpen(true);
  }

  function closeList() {
    setOpen(false);
    setQuery('');
  }

  function toggleDraft(cuisine: Cuisine) {
    setDraft((current) => (current.includes(cuisine) ? current.filter((item) => item !== cuisine) : [...current, cuisine]));
  }

  function confirm() {
    if (multiple) {
      onChange(draft);
    } else if (draft.length) {
      setAdded((current) => unique([...current, ...draft]));
      onAddSuggestions?.(draft);
      onChange([draft[0]]);
    }
    closeList();
  }

  function pressChip(cuisine: Cuisine) {
    if (multiple) onChange(value.filter((item) => item !== cuisine));
    else onChange([cuisine]);
  }

  const fieldText = multiple ? t('cuisinePicker.add') : chips.length ? t('cuisinePicker.addMore') : t('cuisinePicker.choose');
  const confirmLabel = multiple ? t('cuisinePicker.confirm', { count: draft.length }) : t('cuisinePicker.addCount', { count: draft.length });
  const canConfirm = multiple || draft.length > 0;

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
                onPress={() => pressChip(cuisine)}
                style={[
                  styles.chip,
                  on
                    ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text }
                    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}>
                {on && !multiple ? <Icon name="check" size={14} color={theme.colors.background} /> : null}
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
        onPress={openList}
        style={[styles.field, { borderColor: error ? theme.colors.error : theme.colors.borderStrong, backgroundColor: theme.colors.surface }]}>
        <Icon name="search" size={18} color={theme.colors.textMuted} />
        <Text numberOfLines={1} style={[styles.fieldText, { color: theme.colors.textMuted }]}>
          {fieldText}
        </Text>
        <Icon name="chevronDown" size={18} color={theme.colors.textMuted} />
      </Pressable>
      {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined} onRequestClose={closeList}>
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={[styles.sheet, { backgroundColor: theme.colors.background }]}>
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text accessibilityRole="header" style={[styles.sheetTitle, { color: theme.colors.text }]}>
                {multiple ? label : t('cuisinePicker.addTitle')}
              </Text>
              {!multiple && onAddSuggestions ? (
                <Text style={[styles.sheetHint, { color: theme.colors.textMuted }]}>{t('cuisinePicker.addHint')}</Text>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={t('cuisinePicker.close')} hitSlop={10} onPress={closeList}>
              <Icon name="close" size={22} color={theme.colors.text} />
            </Pressable>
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
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled
            contentContainerStyle={styles.listContent}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.sectionHeader, { color: theme.colors.textMuted, backgroundColor: theme.colors.background }]}>
                {section.title.toUpperCase()}
              </Text>
            )}
            renderItem={({ item }) => {
              const on = draft.includes(item);
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleDraft(item)}
                  style={({ pressed }) => [styles.row, { borderBottomColor: theme.colors.border }, pressed && { backgroundColor: theme.colors.surfaceMuted }]}>
                  <Text style={[styles.rowText, { color: theme.colors.text, fontFamily: on ? fonts.semi : fonts.body }]}>{labels[item]}</Text>
                  <View
                    style={[
                      styles.box,
                      on ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text } : { borderColor: theme.colors.borderStrong },
                    ]}>
                    {on ? <Icon name="check" size={14} color={theme.colors.background} /> : null}
                  </View>
                </Pressable>
              );
            }}
            ListEmptyComponent={<Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('cuisinePicker.noMatch')}</Text>}
          />
          <View style={[styles.footer, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canConfirm }}
              disabled={!canConfirm}
              onPress={confirm}
              style={[styles.confirm, { backgroundColor: canConfirm ? theme.colors.accent : theme.colors.surfaceMuted }]}>
              <Text style={[styles.confirmText, { color: canConfirm ? theme.colors.onAccent : theme.colors.textMuted }]}>{confirmLabel}</Text>
            </Pressable>
          </View>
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
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  sheetTitle: { fontFamily: fonts.headingSemi, fontSize: 18, lineHeight: 24 },
  sheetHint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  search: { marginHorizontal: 20, marginBottom: 8, borderWidth: 1, borderRadius: 14, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 15, paddingVertical: 10 },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  sectionHeader: { fontFamily: fonts.semi, fontSize: 11, lineHeight: 14, letterSpacing: 0.4, paddingTop: 18, paddingBottom: 6 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { flex: 1, fontSize: 15, lineHeight: 20 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, paddingTop: 24, textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth },
  confirm: { minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  confirmText: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 21 },
});
