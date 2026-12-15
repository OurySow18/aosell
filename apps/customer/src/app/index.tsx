import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { countActiveSellers, shouldOpenFeedFirst } from '@aosell/core/entry-page';
import { LandingPage } from '@/components/landing/landing-page';
import { useAosell } from '@/providers/aosell-provider';

// Remembers the last decision on this browser, so a visitor who already
// landed on the feed goes there at once next time instead of seeing the
// marketing page for the second it takes to load the catalogue.
const FEED_FIRST_KEY = 'aosell.feedFirst';

function readFeedFirst() {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(FEED_FIRST_KEY) === '1';
  } catch {
    return false;
  }
}

function writeFeedFirst(value: boolean) {
  try {
    if (typeof window !== 'undefined') window.localStorage?.setItem(FEED_FIRST_KEY, value ? '1' : '0');
  } catch {
    // Private mode or storage disabled: the decision is just made again next time.
  }
}

export default function IndexScreen() {
  const { currentUser, catalogReady, sellers, listings } = useAosell();

  if (currentUser) {
    return <Redirect href="/home" />;
  }

  // Native app installs go straight into the product (welcome screen first).
  if (Platform.OS !== 'web') {
    return <Redirect href="/welcome" />;
  }

  // Web, signed out: marketing page while the catalogue is thin, the feed once
  // enough sellers are active (packages/core/entry-page.ts). The static export
  // renders the marketing page, which search engines also find at /decouvrir.
  if (catalogReady) {
    const feedFirst = shouldOpenFeedFirst(countActiveSellers(sellers, listings));
    writeFeedFirst(feedFirst);
    return feedFirst ? <Redirect href="/home" /> : <LandingPage />;
  }

  return readFeedFirst() ? <Redirect href="/home" /> : <LandingPage />;
}
