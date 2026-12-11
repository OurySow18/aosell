import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { SITE_URL } from '@/constants/site';
import { useAppTheme } from '@/hooks/use-theme';

import { buildMapHtml, markerKey, type MapCommand, type MapEvent, type MapMarker } from './map-html';

export type LiveMapProps = {
  markers: MapMarker[];
  height: number;
  onMarkerPress?: (id: string) => void;
  accessibilityLabel?: string;
};

// iOS and Android: the shared Leaflet page (map-html.ts) in a WebView. Loaded
// lazily by its callers, so a dev client built before react-native-webview
// was added degrades to "no map" behind an error boundary instead of crashing.
export default function LiveMap({ markers, height, onMarkerPress, accessibilityLabel }: LiveMapProps) {
  const theme = useAppTheme();
  const webView = useRef<WebView>(null);
  const ready = useRef(false);
  const lastKey = useRef('');
  const html = useMemo(
    () => buildMapHtml(SITE_URL, { ink: theme.colors.text, surface: theme.colors.surface, accent: theme.colors.accent, onAccent: theme.colors.onAccent }),
    [theme.colors.text, theme.colors.surface, theme.colors.accent, theme.colors.onAccent]
  );

  function push() {
    if (!ready.current) return;
    const key = markerKey(markers);
    const command: MapCommand = { source: 'aosell-host', type: 'markers', markers, fit: key !== lastKey.current };
    lastKey.current = key;
    webView.current?.injectJavaScript(`window.__aosellMap(${JSON.stringify(command)}); true;`);
  }

  useEffect(push);

  function handleMessage(event: WebViewMessageEvent) {
    let message: MapEvent;
    try {
      message = JSON.parse(event.nativeEvent.data) as MapEvent;
    } catch {
      return;
    }
    if (message.source !== 'aosell-map') return;
    if (message.type === 'ready') {
      ready.current = true;
      lastKey.current = '';
      push();
    } else if (message.type === 'press') {
      onMarkerPress?.(message.id);
    }
  }

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={[styles.wrap, { height, borderRadius: theme.radii.xl }]}>
      <WebView
        ref={webView}
        source={{ html, baseUrl: SITE_URL }}
        originWhitelist={['*']}
        onMessage={handleMessage}
        javaScriptEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
