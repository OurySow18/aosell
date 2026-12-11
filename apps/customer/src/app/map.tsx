import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { lazy, Suspense, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sellerOffersPickup } from '@aosell/core/fulfilment';
import { GERMANY_VIEW, sellersOnMap } from '@aosell/core/seller-location';
import type { MapMarker } from '@/components/map/map-html';
import { AppButton } from '@/components/ui/app-button';
import { MapErrorBoundary } from '@/components/ui/map-error-boundary';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { getSellerTypeLabel } from '@/lib/i18n';
import { useAosell } from '@/providers/aosell-provider';

const LiveMap = lazy(() => import('@/components/map/live-map'));

/** Sellers near you: everyone who placed their shop on the map (seller-location.ts). */
export default function SellerMapScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { height } = useWindowDimensions();
  const params = useLocalSearchParams<{ city?: string | string[] }>();
  const initialCity = Array.isArray(params.city) ? params.city[0] : params.city ?? '';
  const { sellers } = useAosell();
  const [city, setCity] = useState(initialCity);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const placed = sellersOnMap(sellers);
  const cities = [...new Set(placed.map((seller) => seller.city))].sort((a, b) => a.localeCompare(b));
  const visible = city ? placed.filter((seller) => seller.city === city) : placed;
  const selected = visible.find((seller) => seller.id === selectedId);
  const markers: MapMarker[] = visible.map((seller) => ({
    id: seller.id,
    kind: 'seller',
    lat: seller.location!.lat,
    lng: seller.location!.lng,
    label: seller.brandName,
  }));

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/search'))}
            style={[styles.roundButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SymbolView tintColor={theme.colors.text} size={20} name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>{t('sellerMap.title')}</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>{t('sellerMap.count', { count: visible.length })}</Text>
          </View>
        </View>
        {cities.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {['', ...cities].map((entry) => {
              const active = entry === city;
              return (
                <Pressable
                  key={entry || 'all'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setCity(entry);
                    setSelectedId(null);
                  }}
                  style={[styles.chip, active ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text } : { borderColor: theme.colors.border }]}>
                  <Text style={[styles.chipText, { color: active ? theme.colors.background : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                    {entry || t('common.all')}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </SafeAreaView>

      <View style={styles.mapArea}>
        <MapErrorBoundary>
          <Suspense fallback={null}>
            <LiveMap
              markers={markers}
              height={Math.max(320, height - 220)}
              emptyView={GERMANY_VIEW}
              onMarkerPress={setSelectedId}
              accessibilityLabel={t('sellerMap.title')}
            />
          </Suspense>
        </MapErrorBoundary>
        {!visible.length ? (
          <Text style={[styles.subtitle, { color: theme.colors.textMuted, textAlign: 'center' }]}>{t('sellerMap.empty')}</Text>
        ) : null}
      </View>

      {selected ? (
        <SafeAreaView edges={['bottom']} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{selected.brandName}</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            {[getSellerTypeLabel(selected.type), selected.city, sellerOffersPickup(selected) ? t('listingDetail.pickupAvailable') : '']
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <AppButton label={t('sellerMap.openShop')} onPress={() => router.push(`/seller/${selected.id}`)} />
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 },
  roundButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, lineHeight: 28 },
  subtitle: { fontSize: 13, lineHeight: 18 },
  chips: { gap: 8, paddingHorizontal: 20, paddingBottom: 10 },
  chip: { minHeight: 36, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
  chipText: { fontSize: 13, lineHeight: 18 },
  mapArea: { flex: 1, paddingHorizontal: 12, gap: 8 },
  card: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 8 },
  cardTitle: { fontSize: 18, lineHeight: 24 },
});
