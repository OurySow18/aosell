import { LegalPage } from '@/components/legal/legal-page';
import { WITHDRAWAL_LAST_UPDATED, WITHDRAWAL_POLICY } from '@/lib/legal/withdrawal';

export default function WithdrawalPolicyScreen() {
  return <LegalPage documents={WITHDRAWAL_POLICY} lastUpdated={WITHDRAWAL_LAST_UPDATED} />;
}
