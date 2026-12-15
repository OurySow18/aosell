import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';

/** Shown on the feed to signed-out visitors: what AoSell is, in one line. */
export function GuestWelcomeBanner() {
  const theme = useAppTheme();
  const { t } = useLocale();

  return (
    <View style={[styles.banner, { backgroundColor: theme.colors.accentTint, borderRadius: theme.radii.lg }]}>
      <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('feed.guestBanner.title')}</Text>
      <Text style={[styles.body, { color: theme.colors.text }]}>{t('feed.guestBanner.body')}</Text>
      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push('/auth')}
          style={[styles.button, { backgroundColor: theme.colors.text, borderRadius: theme.radii.md }]}>
          <Text style={[styles.buttonText, { color: theme.colors.background, fontFamily: theme.typography.label.fontFamily }]}>
            {t('feed.guestBanner.signIn')}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push('/decouvrir')} style={[styles.button, styles.outline, { borderColor: theme.colors.text, borderRadius: theme.radii.md }]}>
          <Text style={[styles.buttonText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {t('feed.guestBanner.discover')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 16, gap: 6, marginBottom: 12 },
  title: { fontSize: 16, lineHeight: 22 },
  body: { fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  button: { height: 40, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  buttonText: { fontSize: 14, lineHeight: 19 },
});
