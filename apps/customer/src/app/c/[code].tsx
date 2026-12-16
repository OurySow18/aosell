import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCodeRepository } from '@aosell/core/repositories/listing-code-repository';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';

/** aosell://c/DGT8MH (or /c/DGT8MH on the web): opens the listing behind a code. */
export default function ListingCodeScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    setMissing(false);
    void ListingCodeRepository.resolve(String(code ?? '')).then((target) => {
      if (!active) return;
      if (target) router.replace(`/listing/${target.listingId}`);
      else setMissing(true);
    });
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {missing ? (
        <View style={styles.box}>
          <Text style={[styles.code, { color: theme.colors.text }]}>{String(code ?? '').toUpperCase()}</Text>
          <Text style={[styles.body, { color: theme.colors.textMuted }]}>{t('listingCode.notFound')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/')}
            style={[styles.button, { backgroundColor: theme.colors.accent }]}>
            <Text style={[styles.buttonText, { color: theme.colors.onAccent }]}>{t('listingCode.backHome')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.box} accessibilityLiveRegion="polite">
          <ActivityIndicator color={theme.colors.accentText} />
          <Text style={[styles.body, { color: theme.colors.textMuted }]}>{t('listingCode.opening')}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { alignItems: 'center', gap: 12, maxWidth: 420 },
  code: { fontSize: 24, fontWeight: '700', letterSpacing: 2 },
  body: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
});
