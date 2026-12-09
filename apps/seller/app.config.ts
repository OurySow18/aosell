import type { ExpoConfig } from 'expo/config';

function readEnv(name: string, fallback = '') {
  return process.env[name] ?? fallback;
}

const googleIosUrlScheme = readEnv('EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME');
// Set after `eas init` in this folder; the seller app is its own EAS project.
const easProjectId = readEnv('EAS_PROJECT_ID_SELLER');

const config: ExpoConfig = {
  name: 'AoSell Vendeurs',
  slug: 'aosell-seller',
  version: '0.1.0',
  // Counter tablets run in landscape, phones in portrait.
  orientation: 'default',
  scheme: 'aosellseller',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'com.amasow.aosellseller',
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.amasow.aosellseller',
  },
  web: {
    output: 'single',
  },
  plugins: [
    'expo-router',
    'expo-apple-authentication',
    // Same deferred-plugin pattern as the other apps: this plugin throws at
    // config time if the iOS URL scheme isn't set, so it's omitted until it is.
    ...(googleIosUrlScheme
      ? [['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }] as [string, Record<string, string>]]
      : []),
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {},
    firebase: {
      apiKey: readEnv('EXPO_PUBLIC_FIREBASE_API_KEY'),
      authDomain: readEnv('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
      projectId: readEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
      storageBucket: readEnv('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
      messagingSenderId: readEnv('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
      appId: readEnv('EXPO_PUBLIC_FIREBASE_APP_ID'),
    },
    google: {
      webClientId: readEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID'),
      iosClientId: readEnv('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'),
    },
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
};

export default config;
