import * as Location from 'expo-location';
import { lazy, Suspense, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sellerTraderStatus } from '@aosell/core/legal';
import { SellerRepository } from '@aosell/core/repositories/seller-repository';
import { GERMANY_VIEW, isInGermany, publicSellerLocation } from '@aosell/core/seller-location';
import type { GeoPoint, SellerProfile } from '@aosell/core/types';
import { FormGroup } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { MapErrorBoundary } from '@/components/ui/map-error-boundary';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';

const LiveMap = lazy(() => import('@/components/map/live-map'));

type Status = 'idle' | 'locating' | 'saving' | 'saved' | 'failed' | 'denied' | 'outside';

/**
 * Where the seller appears on the buyers' map and where couriers are sent
 * from. Tap the map or use the device position; private cooks are snapped to
 * about 500 m (packages/core/seller-location.ts).
 */
export function SellerLocationEditor({ seller }: { seller: Pick<SellerProfile, 'id' | 'type' | 'business' | 'location' | 'brandName'> }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const [point, setPoint] = useState<GeoPoint | undefined>(seller.location);
  const [status, setStatus] = useState<Status>('idle');
  const isPrivate = sellerTraderStatus(seller) === 'private';

  function choose(next: GeoPoint) {
    if (!isInGermany(next)) {
      setStatus('outside');
      return;
    }
    setPoint(publicSellerLocation(next, seller));
    setStatus('idle');
  }

  async function useDevicePosition() {
    setStatus('locating');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setStatus('denied');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      choose({ lat: position.coords.latitude, lng: position.coords.longitude });
    } catch (error) {
      console.warn('[location] could not read the device position', error);
      setStatus('failed');
    }
  }

  async function save() {
    if (!point) return;
    setStatus('saving');
    try {
      await SellerRepository.updateLocation(seller, point);
      setStatus('saved');
    } catch (error) {
      console.warn('[location] could not save the shop position', error);
      setStatus('failed');
    }
  }

  const messageTone = status === 'saved' ? theme.colors.success : theme.colors.error;
  const message =
    status === 'saved' || status === 'failed' || status === 'denied' || status === 'outside' ? t(`sellerLocation.status.${status}`) : '';

  return (
    <FormGroup title={t('sellerLocation.title')} hint={t(isPrivate ? 'sellerLocation.hintPrivate' : 'sellerLocation.hintBusiness')}>
      <MapErrorBoundary>
        <Suspense fallback={null}>
          <LiveMap
            height={240}
            markers={point ? [{ id: 'seller', kind: 'seller', lat: point.lat, lng: point.lng, label: seller.brandName }] : []}
            emptyView={GERMANY_VIEW}
            onMapPress={choose}
            accessibilityLabel={t('sellerLocation.mapLabel')}
          />
        </Suspense>
      </MapErrorBoundary>
      <Text style={[styles.message, { color: theme.colors.textMuted }]}>{t('sellerLocation.tapHint')}</Text>
      {message ? <Text style={[styles.message, { color: messageTone }]}>{message}</Text> : null}
      <View style={styles.actions}>
        <AppButton
          label={t('sellerLocation.useMyPosition')}
          variant="ghost"
          loading={status === 'locating'}
          loadingLabel={t('sellerLocation.locating')}
          disabled={status === 'locating' || status === 'saving'}
          onPress={() => void useDevicePosition()}
        />
        <AppButton
          label={t('sellerLocation.save')}
          variant="secondary"
          loading={status === 'saving'}
          loadingLabel={t('sellerLocation.saving')}
          disabled={!point || status === 'saving'}
          onPress={() => void save()}
        />
      </View>
    </FormGroup>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
