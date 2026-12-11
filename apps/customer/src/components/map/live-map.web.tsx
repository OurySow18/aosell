import { createElement, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';

import { buildMapHtml, markerKey, type MapCommand, type MapEvent } from './map-html';
import type { LiveMapProps } from './live-map';

// Web: the same Leaflet page as on iOS and Android (map-html.ts), in an
// iframe. Leaflet is served by the site itself (public/vendor).
export default function LiveMap({ markers, height, onMarkerPress, onMapPress, emptyView, accessibilityLabel }: LiveMapProps) {
  const theme = useAppTheme();
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const lastKey = useRef('');
  const latest = useRef({ markers, onMarkerPress, onMapPress, emptyView });
  // A srcdoc page resolves relative URLs against the site, so Leaflet loads
  // from /vendor; the same string on the server render and in the browser.
  const origin = '';
  const html = useMemo(
    () => buildMapHtml(origin, { ink: theme.colors.text, surface: theme.colors.surface, accent: theme.colors.accent, onAccent: theme.colors.onAccent }),
    [origin, theme.colors.text, theme.colors.surface, theme.colors.accent, theme.colors.onAccent]
  );

  function push() {
    const target = frame.current?.contentWindow;
    if (!ready.current || !target) return;
    const key = markerKey(latest.current.markers);
    const command: MapCommand = {
      source: 'aosell-host',
      type: 'markers',
      markers: latest.current.markers,
      fit: key !== lastKey.current,
      empty: latest.current.emptyView,
    };
    lastKey.current = key;
    target.postMessage(JSON.stringify(command), '*');
  }

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Only our own iframe may talk to us.
      if (!frame.current || event.source !== frame.current.contentWindow || typeof event.data !== 'string') return;
      let message: MapEvent;
      try {
        message = JSON.parse(event.data) as MapEvent;
      } catch {
        return;
      }
      if (message.source !== 'aosell-map') return;
      if (message.type === 'ready') {
        ready.current = true;
        lastKey.current = '';
        push();
      } else if (message.type === 'press') {
        latest.current.onMarkerPress?.(message.id);
      } else if (message.type === 'pick') {
        latest.current.onMapPress?.({ lat: message.lat, lng: message.lng });
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    latest.current = { markers, onMarkerPress, onMapPress, emptyView };
    push();
  });

  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.wrap, { height, borderRadius: theme.radii.xl }]}>
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: accessibilityLabel ?? 'Map',
        // Scripts only: the map page gets an opaque origin and cannot reach the app.
        sandbox: 'allow-scripts',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
