import { router } from 'expo-router';
import { useEffect } from 'react';

// Return address of PayPal and other redirect payment methods on iOS and
// Android (aosell://stripe-redirect, see stripe-app-provider.tsx). The payment
// sheet finishes on its own; this screen only steps back to where the buyer was.
export default function StripeRedirectScreen() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/orders');
  }, []);
  return null;
}
