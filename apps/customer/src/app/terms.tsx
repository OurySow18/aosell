import { LegalPage } from '@/components/legal/legal-page';
import { TERMS, TERMS_LAST_UPDATED } from '@/lib/legal/terms';

export default function TermsScreen() {
  return <LegalPage documents={TERMS} lastUpdated={TERMS_LAST_UPDATED} />;
}
