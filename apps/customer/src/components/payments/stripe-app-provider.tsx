import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import * as Linking from 'expo-linking';
import { useEffect, type ReactElement } from 'react';

import { stripeConfig } from '@/lib/stripe';

// Native-only: @stripe/stripe-react-native ships no web build, so this file
// is loaded via React.lazy() from _layout.tsx and never touches the web bundle.
export default function StripeAppProvider({ children }: { children: ReactElement }) {
  return (
    <StripeProvider publishableKey={stripeConfig.publishableKey} merchantIdentifier={stripeConfig.merchantIdentifier} urlScheme="aosell">
      <>
        <StripeRedirectHandler />
        {children}
      </>
    </StripeProvider>
  );
}

// PayPal and other redirect methods come back to aosell://stripe-redirect;
// Stripe must see that URL to finish the payment sheet.
function StripeRedirectHandler() {
  const { handleURLCallback } = useStripe();
  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (url.includes('stripe-redirect')) void handleURLCallback(url);
    });
    return () => subscription.remove();
  }, [handleURLCallback]);
  return null;
}
