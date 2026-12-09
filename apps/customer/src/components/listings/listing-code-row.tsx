import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';

/** The listing's public code ("DGT8MH"), to quote in a post. */
export function ListingCodeRow({ code }: { code: string }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <View style={[styles.row, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.code, { color: theme.colors.text }]} selectable>
          {t('listingCode.label')} {code}
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('listingCode.hint')}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('listingCode.copy')} ${code}`}
        onPress={() => {
          void Clipboard.setStringAsync(code).then(() => setCopied(true));
        }}
        style={[styles.button, { borderColor: theme.colors.borderStrong, backgroundColor: theme.colors.surface }]}>
        <Text accessibilityLiveRegion="polite" style={[styles.buttonText, { color: theme.colors.text }]}>
          {copied ? t('listingCode.copied') : t('listingCode.copy')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginTop: 4 },
  code: { fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  hint: { fontSize: 13, lineHeight: 18 },
  button: { minHeight: 44, minWidth: 88, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, fontWeight: '600' },
});
