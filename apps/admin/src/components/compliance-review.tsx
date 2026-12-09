import {
  COMPLIANCE_DOCUMENT_LABELS,
  COMPLIANCE_STATE_LABELS,
  ComplianceAdminRepository,
  KITCHEN_TYPE_LABELS,
  checkCompliance,
  complianceDueDate,
  complianceState,
  isBriefingValidForStart,
} from '@aosell/core';
import type { ComplianceCheck, ComplianceDocument, KitchenType, SellerProfile } from '@aosell/core';
import { useState } from 'react';
import { Linking, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AppTheme } from '@/hooks/use-theme';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';

function kitchenTypeOf(seller: SellerProfile): KitchenType {
  return seller.cook?.kitchenType ?? (seller.type === 'restaurant' ? 'professional' : 'home');
}

function day(iso?: string) {
  return iso ? iso.slice(0, 10) : '—';
}

function toneColor(state: ComplianceCheck['state'], theme: AppTheme) {
  if (state === 'ok') return theme.colors.success;
  if (state === 'pendingReview' || state === 'expiringSoon') return theme.colors.warning;
  if (state === 'missing') return theme.colors.textMuted;
  return theme.colors.error;
}

/**
 * Proof documents of cooks (home cooks and restaurants), sellers with
 * documents waiting for review first.
 */
export function ComplianceReview({ sellers, documents, pendingOnly }: { sellers: SellerProfile[]; documents: ComplianceDocument[]; pendingOnly: boolean }) {
  const theme = useAppTheme();
  const { t } = useLocale();

  const bySeller = new Map<string, ComplianceDocument[]>();
  documents.forEach((document) => bySeller.set(document.sellerId, [...(bySeller.get(document.sellerId) ?? []), document]));
  const hasPending = (seller: SellerProfile) => (bySeller.get(seller.id) ?? []).some((document) => document.status === 'submitted');

  const cooks = sellers
    .filter((seller) => seller.type !== 'shop')
    .filter((seller) => !pendingOnly || hasPending(seller))
    .sort((a, b) => Number(hasPending(b)) - Number(hasPending(a)) || a.brandName.localeCompare(b.brandName));

  if (!cooks.length) {
    return <Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('compliance.empty')}</Text>;
  }

  return (
    <View style={styles.list}>
      {cooks.map((seller) => (
        <SellerBlock key={seller.id} seller={seller} documents={bySeller.get(seller.id) ?? []} />
      ))}
    </View>
  );
}

function SellerBlock({ seller, documents }: { seller: SellerProfile; documents: ComplianceDocument[] }) {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const kitchenType = kitchenTypeOf(seller);
  const checks = checkCompliance({ kitchenType, documents });
  const missing = checks.filter((check) => check.state !== 'ok' && check.state !== 'expiringSoon' && check.state !== 'pendingReview').length;
  const requiredTypes = new Set(checks.map((check) => check.type));
  const extra = documents.filter((document) => !requiredTypes.has(document.type));

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: theme.colors.text }]}>{seller.brandName}</Text>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            {t(`domain.sellerType.${seller.type}`)} · {KITCHEN_TYPE_LABELS[kitchenType][locale]} · {seller.city}
          </Text>
        </View>
        <Text style={[styles.summary, { color: missing ? theme.colors.error : theme.colors.success }]}>
          {missing ? t('compliance.missingCount', { count: missing }) : t('compliance.complete')}
        </Text>
      </View>
      {checks.map((check) => (
        <DocumentLine key={check.type} type={check.type} document={documents.find((document) => document.type === check.type)} sellerId={seller.id} required />
      ))}
      {extra.map((document) => (
        <DocumentLine key={document.type} type={document.type} document={document} sellerId={seller.id} />
      ))}
    </View>
  );
}

function DocumentLine({
  type,
  document,
  sellerId,
  required,
}: {
  type: ComplianceDocument['type'];
  document?: ComplianceDocument;
  sellerId: string;
  required?: boolean;
}) {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const [reason, setReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [error, setError] = useState('');
  const state = complianceState(document);
  const dueAt = document ? complianceDueDate(document) : undefined;
  // § 43 IfSG: flag a first briefing that was already > 3 months old when submitted.
  const briefingTooOld =
    type === 'infectionProtectionBriefing' &&
    document?.issuedAt &&
    !document.refreshedAt &&
    !isBriefingValidForStart(document.issuedAt, new Date(document.submittedAt ?? Date.now()));

  async function openFile() {
    if (!document?.filePath) return;
    try {
      await Linking.openURL(await ComplianceAdminRepository.fileUrl(document.filePath));
    } catch {
      setError(t('compliance.fileError'));
    }
  }

  async function reject() {
    if (!reason.trim()) {
      setError(t('compliance.reasonRequired'));
      return;
    }
    setError('');
    await ComplianceAdminRepository.reject(sellerId, type, reason.trim());
    setIsRejecting(false);
    setReason('');
  }

  return (
    <View style={[styles.line, { borderTopColor: theme.colors.border }]}>
      <View style={styles.lineHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.docName, { color: theme.colors.text }]}>
            {COMPLIANCE_DOCUMENT_LABELS[type][locale]}
            {required ? '' : ` (${t('compliance.optional')})`}
          </Text>
          {document ? (
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              {t('compliance.issued')} {day(document.issuedAt)}
              {document.refreshedAt ? ` · ${t('compliance.refreshed')} ${day(document.refreshedAt)}` : ''}
              {dueAt ? ` · ${t('compliance.due')} ${day(dueAt)}` : ''}
              {document.reference ? ` · ${t('compliance.reference')} ${document.reference}` : ''}
              {document.submittedAt ? ` · ${t('compliance.submitted')} ${day(document.submittedAt)}` : ''}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.state, { color: toneColor(state, theme), borderColor: toneColor(state, theme), borderRadius: theme.radii.pill }]}>
          {COMPLIANCE_STATE_LABELS[state][locale]}
        </Text>
      </View>

      {briefingTooOld ? <Text style={[styles.meta, { color: theme.colors.warning }]}>{t('compliance.briefingTooOld')}</Text> : null}
      {document?.status === 'rejected' && document.rejectionReason ? (
        <Text style={[styles.meta, { color: theme.colors.error }]}>{document.rejectionReason}</Text>
      ) : null}

      {document ? (
        <View style={styles.actions}>
          {document.filePath ? (
            <Text accessibilityRole="link" onPress={() => void openFile()} style={[styles.link, { color: theme.colors.text }]}>
              {t('compliance.openFile')}
              {document.fileName ? ` (${document.fileName})` : ''}
            </Text>
          ) : null}
          {document.status !== 'verified' ? (
            <Text
              accessibilityRole="button"
              onPress={() => void ComplianceAdminRepository.verify(sellerId, type)}
              style={[styles.button, { backgroundColor: theme.colors.accent, color: theme.colors.onAccent, borderRadius: theme.radii.md }]}>
              {t('compliance.verify')}
            </Text>
          ) : null}
          {document.status !== 'rejected' ? (
            <Text accessibilityRole="button" onPress={() => setIsRejecting((open) => !open)} style={[styles.link, { color: theme.colors.error }]}>
              {document.status === 'verified' ? t('compliance.revoke') : t('compliance.reject')}
            </Text>
          ) : null}
        </View>
      ) : null}

      {isRejecting ? (
        <View style={styles.rejectRow}>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder={t('compliance.reasonPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text, borderRadius: theme.radii.md }]}
          />
          <Text
            accessibilityRole="button"
            onPress={() => void reject()}
            style={[styles.button, { borderWidth: 1, borderColor: theme.colors.error, color: theme.colors.error, borderRadius: theme.radii.md }]}>
            {t('compliance.confirmReject')}
          </Text>
        </View>
      ) : null}
      {error ? <Text style={[styles.meta, { color: theme.colors.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  empty: { fontSize: 14, textAlign: 'center' },
  card: { borderWidth: 1, padding: 20, gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 8 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  summary: { fontSize: 13, fontWeight: '700' },
  line: { borderTopWidth: 1, paddingVertical: 12, gap: 8 },
  lineHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  docName: { fontSize: 14, fontWeight: '600' },
  state: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 },
  link: { fontSize: 13, fontWeight: '700' },
  button: { fontSize: 13, fontWeight: '700', paddingHorizontal: 14, paddingVertical: 8, overflow: 'hidden' },
  rejectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderWidth: 1, minHeight: 40, paddingHorizontal: 12, fontSize: 13 },
});
