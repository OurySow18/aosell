import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';

const LINKS = [
  { href: '/impressum', key: 'legalUi.impressum' },
  { href: '/terms', key: 'legalUi.terms' },
  { href: '/privacy', key: 'legalUi.privacy' },
  { href: '/withdrawal-policy', key: 'legalUi.withdrawalPolicy' },
] as const;

/** Impressum, terms, privacy and withdrawal policy, reachable from every screen that needs them. */
export function LegalLinks({ only, align = 'left' }: { only?: readonly (typeof LINKS)[number]['href'][]; align?: 'left' | 'center' }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const links = only ? LINKS.filter((link) => only.includes(link.href)) : LINKS;

  return (
    <View style={[styles.row, align === 'center' && styles.center]}>
      {links.map((link) => (
        <Pressable accessibilityRole="link" key={link.href} onPress={() => router.push(link.href as never)} hitSlop={6}>
          <Text style={[styles.link, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>{t(link.key)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6 },
  center: { justifyContent: 'center' },
  link: { fontSize: 12, lineHeight: 17, textDecorationLine: 'underline' },
});
