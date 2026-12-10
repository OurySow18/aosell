import { LegalPage } from '@/components/legal/legal-page';
import { IMPRESSUM, IMPRESSUM_LAST_UPDATED } from '@/lib/legal/impressum';

export default function ImpressumScreen() {
  return <LegalPage documents={IMPRESSUM} lastUpdated={IMPRESSUM_LAST_UPDATED} />;
}
