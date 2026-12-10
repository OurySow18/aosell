import { LegalPage } from '@/components/legal/legal-page';
import { PRIVACY, PRIVACY_LAST_UPDATED } from '@/lib/legal/privacy';

export default function PrivacyScreen() {
  return <LegalPage documents={PRIVACY} lastUpdated={PRIVACY_LAST_UPDATED} />;
}
