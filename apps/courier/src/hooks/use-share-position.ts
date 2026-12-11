import {
  COURIER_POSITION_INTERVAL_MS,
  COURIER_POSITION_MIN_DISTANCE_M,
  OrderRepository,
  distanceMeters,
  shouldShareCourierPosition,
  type Order,
} from '@aosell/core';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

export type ShareState = 'idle' | 'sharing' | 'denied' | 'failed';

/**
 * While the courier has the order on the way, sends their position to the
 * order so the buyer sees it move (packages/core/tracking.ts). Foreground
 * only: it stops when this screen closes. Same code on iOS, Android and web
 * (expo-location uses the browser's geolocation there).
 */
export function useShareCourierPosition(order: Order | undefined | null): ShareState {
  const [state, setState] = useState<ShareState>('idle');
  const last = useRef<{ lat: number; lng: number; at: number } | null>(null);
  const orderId = order?.id;
  const active = Boolean(order && shouldShareCourierPosition(order));

  useEffect(() => {
    if (!active || !orderId) {
      setState('idle');
      return;
    }
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function start() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (!permission.granted) {
        setState('denied');
        return;
      }
      setState('sharing');
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: COURIER_POSITION_INTERVAL_MS, distanceInterval: COURIER_POSITION_MIN_DISTANCE_M },
        (location) => {
          const next = { lat: location.coords.latitude, lng: location.coords.longitude, at: Date.now() };
          const previous = last.current;
          // Writes at most every interval, and only after a real move.
          if (previous && next.at - previous.at < COURIER_POSITION_INTERVAL_MS) return;
          if (previous && distanceMeters(previous, next) < COURIER_POSITION_MIN_DISTANCE_M) return;
          last.current = next;
          OrderRepository.updateCourierPosition(orderId!, next).catch((error) => {
            console.warn('[courier] position update failed', error);
            setState('failed');
          });
        }
      );
      if (cancelled) subscription.remove();
    }

    start().catch((error) => {
      console.warn('[courier] could not start location updates', error);
      setState('failed');
    });
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [active, orderId]);

  return state;
}
