import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ACCENT_IDS, ACCENTS, buildTheme, type AccentId, type ThemeBase } from '@/constants/theme';
import { useAppTheme, useThemeMode, type ThemeMode } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';

const MODES: { value: ThemeMode; labelKey: string; hintKey?: string }[] = [
  { value: 'system', labelKey: 'profileScreen.appearanceSystem', hintKey: 'profileScreen.appearanceSystemHint' },
  { value: 'light', labelKey: 'profileScreen.appearanceLight' },
  { value: 'dark', labelKey: 'profileScreen.appearanceDark' },
  { value: 'sepia', labelKey: 'profileScreen.appearanceSepia', hintKey: 'profileScreen.appearanceSepiaHint' },
  { value: 'contrast', labelKey: 'profileScreen.appearanceContrast', hintKey: 'profileScreen.appearanceContrastHint' },
];

const ACCENT_LABEL_KEYS: Record<AccentId, string> = {
  mangue: 'profileScreen.accentMangue',
  bissap: 'profileScreen.accentBissap',
  baobab: 'profileScreen.accentBaobab',
  indigo: 'profileScreen.accentIndigo',
};

/** Theme (system, light, dark, sepia, high contrast) and accent color, each tile previewing its own colors. */
export function AppearancePicker() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { themeMode, setThemeMode, accent, setAccent } = useThemeMode();

  return (
    <View style={styles.root}>
      <Text style={[styles.groupLabel, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
        {t('profileScreen.appearanceThemeLabel')}
      </Text>
      <View accessibilityRole="radiogroup" style={styles.modeGrid}>
        {MODES.map((mode) => {
          const selected = themeMode === mode.value;
          return (
            <Pressable
              key={mode.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(mode.labelKey)}
              onPress={() => void setThemeMode(mode.value)}
              style={[
                styles.modeTile,
                {
                  borderRadius: theme.radii.md,
                  borderColor: selected ? theme.colors.accentText : theme.colors.border,
                  borderWidth: selected ? 2 : 1,
                  backgroundColor: theme.colors.surface,
                },
              ]}>
              <ModePreview mode={mode.value} accent={accent} radius={theme.radii.sm} />
              <View style={styles.modeCopy}>
                <Text numberOfLines={1} style={[styles.modeLabel, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                  {t(mode.labelKey)}
                </Text>
                {mode.hintKey ? (
                  <Text numberOfLines={2} style={[styles.modeHint, { color: theme.colors.textMuted, fontFamily: theme.typography.caption.fontFamily }]}>
                    {t(mode.hintKey)}
                  </Text>
                ) : null}
              </View>
              {selected ? (
                <View style={[styles.check, { backgroundColor: theme.colors.accent }]}>
                  <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={12} tintColor={theme.colors.onAccent} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.groupLabel, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
        {t('profileScreen.appearanceAccentLabel')}
      </Text>
      <View accessibilityRole="radiogroup" style={styles.accentRow}>
        {ACCENT_IDS.map((id) => {
          const selected = accent === id;
          const tones = ACCENTS[id][theme.dark ? 'dark' : 'light'];
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(ACCENT_LABEL_KEYS[id])}
              onPress={() => void setAccent(id)}
              style={styles.accentItem}>
              <View
                style={[
                  styles.accentRing,
                  { borderColor: selected ? theme.colors.text : 'transparent' },
                ]}>
                <View style={[styles.accentSwatch, { backgroundColor: tones.accent }]}>
                  {selected ? (
                    <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} tintColor={tones.onAccent} />
                  ) : null}
                </View>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.accentLabel,
                  {
                    color: selected ? theme.colors.text : theme.colors.textMuted,
                    fontFamily: selected ? theme.typography.label.fontFamily : theme.typography.caption.fontFamily,
                  },
                ]}>
                {t(ACCENT_LABEL_KEYS[id])}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** A tiny page drawn in the mode's own colors; "system" shows light and dark side by side. */
function ModePreview({ mode, accent, radius }: { mode: ThemeMode; accent: AccentId; radius: number }) {
  if (mode === 'system') {
    return (
      <View style={[styles.preview, styles.previewSplit, { borderRadius: radius }]}>
        <MiniPage base="light" accent={accent} half />
        <MiniPage base="dark" accent={accent} half />
      </View>
    );
  }
  return (
    <View style={[styles.preview, { borderRadius: radius }]}>
      <MiniPage base={mode} accent={accent} />
    </View>
  );
}

function MiniPage({ base, accent, half }: { base: ThemeBase; accent: AccentId; half?: boolean }) {
  const { colors } = buildTheme(base, accent);
  return (
    <View style={[styles.miniPage, { backgroundColor: colors.background, flex: half ? 1 : undefined }]}>
      <View style={[styles.miniCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.miniLine, { backgroundColor: colors.text, width: '70%' }]} />
        <View style={[styles.miniLine, { backgroundColor: colors.textMuted, width: '45%' }]} />
      </View>
      <View style={[styles.miniButton, { backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  groupLabel: { fontSize: 13, lineHeight: 18 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  modeTile: { flexGrow: 1, flexBasis: 140, maxWidth: 220, padding: 8, gap: 8 },
  modeCopy: { gap: 2, paddingHorizontal: 2, paddingBottom: 2 },
  modeLabel: { fontSize: 14, lineHeight: 19 },
  modeHint: { fontSize: 12, lineHeight: 16 },
  check: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  preview: { height: 64, overflow: 'hidden' },
  previewSplit: { flexDirection: 'row' },
  miniPage: { flexGrow: 1, height: '100%', padding: 8, gap: 6 },
  miniCard: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 4, padding: 6, gap: 4 },
  miniLine: { height: 4, borderRadius: 2 },
  miniButton: { height: 10, width: '50%', borderRadius: 5 },
  accentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  accentItem: { alignItems: 'center', gap: 6, minWidth: 64 },
  accentRing: { padding: 3, borderRadius: 999, borderWidth: 2 },
  accentSwatch: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  accentLabel: { fontSize: 12, lineHeight: 16 },
});
