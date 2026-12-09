import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { normalizeListingCode } from '@aosell/core/listing-codes';
import { ListingCodeRepository, type ListingCodeTarget } from '@aosell/core/repositories/listing-code-repository';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';

/** Shown under the search field when the query is a listing code ("dgt8mh"). */
export function ListingCodeJump({ query }: { query: string }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const code = normalizeListingCode(query);
  const [target, setTarget] = useState<ListingCodeTarget | null>(null);

  useEffect(() => {
    setTarget(null);
    if (!code) return;
    let active = true;
    void ListingCodeRepository.resolve(code).then((found) => {
      if (active) setTarget(found);
    });
    return () => {
      active = false;
    };
  }, [code]);

  if (!target) return null;

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/listing/${target.listingId}`)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.accentTintBorder, borderRadius: theme.radii.lg, opacity: pressed ? 0.85 : 1 },
      ]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
          {t('listingCode.searchJump', { title: target.title || target.code })}
        </Text>
        <Text style={[styles.sub, { color: theme.colors.textMuted }]}>{t('listingCode.searchJumpSub', { code: target.code })}</Text>
      </View>
      <Text style={[styles.arrow, { color: theme.colors.text }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 13 },
  arrow: { fontSize: 24, lineHeight: 26 },
});
