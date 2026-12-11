import { LEAFLET_PATH, MAP_ATTRIBUTION, MAP_TILE_URL } from '@/constants/site';

// One map page for every platform: an iframe on the web (live-map.web.tsx)
// and a WebView on iOS and Android (live-map.tsx). Leaflet with OpenStreetMap
// tiles, no Google Maps and no API key.

export type MapMarkerKind = 'seller' | 'home' | 'courier' | 'pickup';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  kind: MapMarkerKind;
  /** Short text inside the pin (two letters) and its tooltip. */
  label?: string;
}

export interface MapColors {
  ink: string;
  surface: string;
  accent: string;
  onAccent: string;
}

/** Messages the page sends back. */
export type MapEvent =
  | { source: 'aosell-map'; type: 'ready' }
  | { source: 'aosell-map'; type: 'press'; id: string }
  | { source: 'aosell-map'; type: 'pick'; lat: number; lng: number };

/** Messages the page accepts: replace all markers; refit the view when the set of ids changed. */
export type MapCommand = {
  source: 'aosell-host';
  type: 'markers';
  markers: MapMarker[];
  fit: boolean;
  /** View when there is no marker to fit. */
  empty?: { lat: number; lng: number; zoom: number };
};

export function buildMapHtml(baseUrl: string, colors: MapColors) {
  const leaflet = `${baseUrl}${LEAFLET_PATH}`;
  const config = JSON.stringify({ tileUrl: MAP_TILE_URL, attribution: MAP_ATTRIBUTION, colors });
  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<link rel="stylesheet" href="${leaflet}/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
  .pin { width: 32px; height: 32px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
         font: 700 12px -apple-system, system-ui, sans-serif; box-sizing: border-box; box-shadow: 0 1px 4px rgba(0,0,0,.3); }
  .pin.courier { width: 26px; height: 26px; border: 3px solid #fff; }
</style>
</head><body>
<div id="map"></div>
<script src="${leaflet}/leaflet.js"></script>
<script>
(function () {
  var config = ${config};
  var c = config.colors;
  var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([51.16, 10.45], 6);
  L.tileLayer(config.tileUrl, { maxZoom: 19, attribution: config.attribution }).addTo(map);
  var layer = L.layerGroup().addTo(map);

  function send(message) {
    message.source = 'aosell-map';
    var text = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
    else if (window.parent !== window) window.parent.postMessage(text, '*');
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function icon(marker) {
    var style = {
      seller: 'background:' + c.ink + ';color:#fff;',
      pickup: 'background:' + c.ink + ';color:#fff;',
      home: 'background:' + c.surface + ';color:' + c.ink + ';border:2px solid ' + c.ink + ';',
      courier: 'background:' + c.accent + ';color:' + c.onAccent + ';'
    }[marker.kind] || '';
    var text = marker.kind === 'home' ? '&#8962;' : marker.kind === 'courier' ? '' : escapeHtml((marker.label || '').slice(0, 2).toUpperCase());
    var size = marker.kind === 'courier' ? 26 : 32;
    return L.divIcon({ className: '', html: '<div class="pin ' + marker.kind + '" style="' + style + '">' + text + '</div>', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
  }

  map.on('click', function (event) { send({ type: 'pick', lat: event.latlng.lat, lng: event.latlng.lng }); });

  function setMarkers(markers, fit, empty) {
    layer.clearLayers();
    var points = [];
    markers.forEach(function (marker) {
      var m = L.marker([marker.lat, marker.lng], { icon: icon(marker), title: marker.label || '', keyboard: true, zIndexOffset: marker.kind === 'courier' ? 1000 : 0 });
      m.on('click', function () { send({ type: 'press', id: marker.id }); });
      m.addTo(layer);
      points.push([marker.lat, marker.lng]);
    });
    if (fit && !points.length && empty) map.setView([empty.lat, empty.lng], empty.zoom);
    else if (fit && points.length === 1) map.setView(points[0], 15);
    else if (fit && points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom: 16 });
  }

  function receive(event) {
    var data = event.data;
    try { if (typeof data === 'string') data = JSON.parse(data); } catch (e) { return; }
    if (!data || data.source !== 'aosell-host') return;
    if (data.type === 'markers') setMarkers(data.markers || [], data.fit, data.empty);
  }
  window.addEventListener('message', receive);
  document.addEventListener('message', receive);
  window.__aosellMap = function (data) { receive({ data: data }); };
  send({ type: 'ready' });
})();
</script>
</body></html>`;
}

/** The set of marker ids: the view is refitted only when it changes, not on every courier move. */
export function markerKey(markers: readonly MapMarker[]) {
  return markers
    .map((marker) => marker.id)
    .sort()
    .join('|');
}
