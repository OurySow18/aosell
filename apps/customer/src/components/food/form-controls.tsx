import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';

// Small form primitives shared by the food/cook screens (allergen
// declaration, "my allergies", cook profile) so they look and behave alike.

export function FormGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{title}</Text>
      {hint ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{hint}</Text> : null}
      {children}
    </View>
  );
}

/** A titled card, for top-level sections of a long form. */
export function FormCard({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{title}</Text>
        {hint ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export function ChipRow({ children, radio }: { children: ReactNode; radio?: boolean }) {
  return (
    <View accessibilityRole={radio ? 'radiogroup' : undefined} style={styles.wrap}>
      {children}
    </View>
  );
}

export function Chip({
  label,
  code,
  note,
  on,
  disabled,
  onPress,
  radio,
}: {
  label: string;
  /** Letter badge, e.g. the allergen menu code A–N. */
  code?: string;
  note?: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
  radio?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={radio ? { selected: on, disabled } : { checked: on, disabled }}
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

export function RemovableChip({ label, onRemove, removeLabel }: { label: string; onRemove: () => void; removeLabel: string }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.chip, { borderRadius: theme.radii.pill, borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.chipText, { color: theme.colors.text }]}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={removeLabel} hitSlop={8} onPress={onRemove}>
        <Text style={[styles.chipText, { color: theme.colors.textMuted }]}>✕</Text>
      </Pressable>
    </View>
  );
}

export function CheckRow({ label, checked, onPress, strong }: { label: string; checked: boolean; onPress: () => void; strong?: boolean }) {
  const theme = useAppTheme();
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

export function TextField({ label, style, ...props }: TextInputProps & { label?: string }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.field, props.multiline ? null : styles.fieldInline]}>
      {label ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={theme.colors.textMuted}
        {...props}
        style={[
          styles.input,
          props.multiline ? styles.multiline : null,
          { borderColor: theme.colors.border, borderRadius: theme.radii.md, backgroundColor: theme.colors.surface, color: theme.colors.text },
          style,
        ]}
      />
    </View>
  );
}

/** Whole-number field; empty means "not set". */
export function NumberField({ label, value, onChange, placeholder }: { label: string; value?: number; onChange: (next?: number) => void; placeholder?: string }) {
  return (
    <TextField
      label={label}
      value={value === undefined ? '' : String(value)}
      placeholder={placeholder}
      keyboardType="number-pad"
      onChangeText={(text) => {
        const digits = text.replace(/\D/g, '');
        onChange(digits ? Number(digits) : undefined);
      }}
    />
  );
}

/**
 * Decimal field (comma or dot); empty means "not set". Keeps what is typed
 * so "0," or "5.5" can be entered without being reformatted mid-way.
 */
export function DecimalField({
  label,
  value,
  onChange,
  placeholder,
  accessibilityLabel,
}: {
  label?: string;
  value?: number;
  onChange: (next?: number) => void;
  placeholder?: string;
  accessibilityLabel?: string;
}) {
  const [text, setText] = useState(value === undefined ? '' : String(value).replace('.', ','));
  return (
    <TextField
      label={label}
      accessibilityLabel={accessibilityLabel ?? label}
      value={text}
      placeholder={placeholder}
      keyboardType="decimal-pad"
      onChangeText={(next) => {
        const cleaned = next.replace(/[^\d.,]/g, '');
        setText(cleaned);
        const parsed = Number(cleaned.replace(',', '.'));
        onChange(cleaned && Number.isFinite(parsed) ? parsed : undefined);
      }}
    />
  );
}

export const formStyles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

const styles = StyleSheet.create({
  group: { gap: 8 },
  groupTitle: { fontSize: 14, lineHeight: 19 },
  card: { borderWidth: 1, padding: 16, gap: 16 },
  cardHeader: { gap: 4 },
  cardTitle: { fontSize: 17, lineHeight: 22 },
  small: { fontSize: 12, lineHeight: 17 },
  body: { fontSize: 14, lineHeight: 20 },
  grow: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, minHeight: 36 },
  chipText: { fontSize: 13, lineHeight: 18 },
  chipNote: { fontSize: 11, lineHeight: 14 },
  code: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  codeText: { fontSize: 11, lineHeight: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkMark: { fontSize: 14, lineHeight: 16 },
  field: { gap: 4 },
  fieldInline: { flexBasis: 140, flexGrow: 1 },
  input: { borderWidth: 1, minHeight: 44, paddingHorizontal: 12, fontSize: 14 },
  multiline: { minHeight: 88, paddingTop: 10, textAlignVertical: 'top' },
});
