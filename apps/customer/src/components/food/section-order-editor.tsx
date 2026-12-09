import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getCategoryLabel } from '@/lib/seller-types';

/** Reorders menu sections or shop aisles with ↑/↓ buttons. */
export function SectionOrderEditor({ sections, onChange }: { sections: readonly string[]; onChange: (next: string[]) => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();

  function move(index: number, delta: -1 | 1) {
    const next = [...sections];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  }

  return (
    <>
      {sections.map((key, index) => (
        <View key={key} style={[styles.row, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}>
          <Text style={[styles.body, styles.grow, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{getCategoryLabel(key)}</Text>
          <MoveButton label="↑" accessibilityLabel={`${t('options.moveUp')}: ${getCategoryLabel(key)}`} disabled={index === 0} onPress={() => move(index, -1)} />
          <MoveButton
            label="↓"
            accessibilityLabel={`${t('options.moveDown')}: ${getCategoryLabel(key)}`}
            disabled={index === sections.length - 1}
            onPress={() => move(index, 1)}
          />
        </View>
      ))}
    </>
  );
}

function MoveButton({ label, accessibilityLabel, disabled, onPress }: { label: string; accessibilityLabel: string; disabled: boolean; onPress: () => void }) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.moveButton, { borderColor: theme.colors.border, borderRadius: theme.radii.md, opacity: disabled ? theme.motion.disabledOpacity : 1 }]}>
      <Text style={[styles.body, { color: theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, paddingLeft: 12, paddingVertical: 4, paddingRight: 4 },
  moveButton: { width: 44, height: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
