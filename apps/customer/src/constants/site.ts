// Public address of the web app. Replace with the custom domain once it is
// connected to Firebase Hosting (also PUBLIC_SITE_URL in functions/src/mail.ts).
export const SITE_URL = 'https://aosell-3f431.web.app';

// Map tiles. OpenStreetMap's own servers are for light use only
// (https://operations.osmfoundation.org/policies/tiles/): before real traffic,
// point EXPO_PUBLIC_MAP_TILE_URL at a tile provider or a self-hosted server.
export const MAP_TILE_URL = process.env.EXPO_PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION || '© OpenStreetMap contributors';

/** Leaflet is served from the site itself (public/vendor), never from a third-party CDN. */
export const LEAFLET_PATH = '/vendor/leaflet-1.9.4';
