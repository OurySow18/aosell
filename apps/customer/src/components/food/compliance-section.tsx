import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  COMPLIANCE_DOCUMENT_LABELS,
  COMPLIANCE_DOCUMENT_TYPES,
  COMPLIANCE_EXPIRING_TYPES,
  COMPLIANCE_STATE_LABELS,
  REQUIRED_COMPLIANCE,
  complianceDueDate,
  complianceState,
  isBriefingValidForStart,
  type ComplianceCheck,
  type ComplianceDocument,
  type ComplianceDocumentType,
  type KitchenType,
} from '@aosell/core/culinary';
import { FormCard, TextField, formStyles } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { formatDate } from '@/lib/utils/format';
import type { ComplianceSubmission } from '@/repositories/compliance-repository';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toIsoDate(value: string) {
  return DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(value)) ? `${value}T00:00:00.000Z` : undefined;
}

function toInputDate(iso?: string) {
  return iso ? iso.slice(0, 10) : '';
}

type Props = {
  kitchenType: KitchenType;
  documents: ComplianceDocument[];
  onSubmit: (input: ComplianceSubmission) => Promise<void>;
};

/**
 * Proof documents a cook must hold in Germany. Each one is uploaded
 * separately, goes to "under review", and only an admin can verify it.
 */
export function ComplianceSection({ kitchenType, documents, onSubmit }: Props) {
  const { t } = useLocale();
  const required = REQUIRED_COMPLIANCE[kitchenType];
  const optional = COMPLIANCE_DOCUMENT_TYPES.filter((type) => !required.includes(type));
  const [showOptional, setShowOptional] = useState(optional.some((type) => documents.some((document) => document.type === type)));

  return (
    <FormCard title={t('cookProfile.complianceTitle')} hint={t('cookProfile.complianceHint')}>
      {required.map((type) => (
        <DocumentRow key={type} type={type} required document={documents.find((document) => document.type === type)} onSubmit={onSubmit} />
      ))}
      {showOptional ? (
        optional.map((type) => <DocumentRow key={type} type={type} document={documents.find((document) => document.type === type)} onSubmit={onSubmit} />)
      ) : (
        <AppButton variant="ghost" label={t('cookProfile.showOptionalDocuments')} onPress={() => setShowOptional(true)} />
      )}
    </FormCard>
  );
}

const STATE_TONE: Record<ComplianceCheck['state'], 'success' | 'warning' | 'error' | 'muted'> = {
  ok: 'success',
  expiringSoon: 'warning',
  pendingReview: 'warning',
  missing: 'muted',
  expired: 'error',
  rejected: 'error',
};

function DocumentRow({
  type,
  document,
  required,
  onSubmit,
}: {
  type: ComplianceDocumentType;
  document?: ComplianceDocument;
  required?: boolean;
  onSubmit: (input: ComplianceSubmission) => Promise<void>;
}) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const state = complianceState(document);
  const dueAt = document ? complianceDueDate(document) : undefined;
  const isBriefing = type === 'infectionProtectionBriefing';
  const expires = COMPLIANCE_EXPIRING_TYPES.includes(type);

  const [isOpen, setIsOpen] = useState(false);
  const [issuedAt, setIssuedAt] = useState(toInputDate(document?.issuedAt));
  const [refreshedAt, setRefreshedAt] = useState(toInputDate(document?.refreshedAt));
  const [expiresAt, setExpiresAt] = useState(toInputDate(document?.expiresAt));
  const [reference, setReference] = useState(document?.reference ?? '');
  const [file, setFile] = useState<ComplianceSubmission['file']>();
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const toneColor = {
    success: theme.colors.success,
    warning: theme.colors.warning,
    error: theme.colors.error,
    muted: theme.colors.textMuted,
  }[STATE_TONE[state]];

  // § 43 IfSG: a first briefing older than 3 months is not enough to start.
  const issuedIso = toIsoDate(issuedAt);
  const briefingTooOld = isBriefing && issuedIso && !refreshedAt && document?.status !== 'verified' && !isBriefingValidForStart(issuedIso);

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    const asset = result.assets[0];
    setFile({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? (asset.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg') });
  }

  async function submit() {
    setError('');
    if (issuedAt && !issuedIso) return setError(t('cookProfile.invalidDate'));
    if (refreshedAt && !toIsoDate(refreshedAt)) return setError(t('cookProfile.invalidDate'));
    if (expires && !toIsoDate(expiresAt)) return setError(t('cookProfile.expiryRequired'));
    if (isBriefing && !issuedIso) return setError(t('cookProfile.issuedRequired'));
    if (!file && !document?.filePath) return setError(t('cookProfile.fileRequired'));

    setIsSaving(true);
    try {
      await onSubmit({
        type,
        issuedAt: issuedIso,
        refreshedAt: toIsoDate(refreshedAt),
        expiresAt: toIsoDate(expiresAt),
        reference: reference.trim() || undefined,
        file,
      });
      setFile(undefined);
      setIsOpen(false);
    } catch (submitError) {
      setError(getFriendlyAuthError(submitError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={[styles.row, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setIsOpen((open) => !open)} style={styles.header}>
        <View style={styles.grow}>
          <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{COMPLIANCE_DOCUMENT_LABELS[type][locale]}</Text>
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>
            {required ? t('cookProfile.required') : t('cookProfile.optional')}
            {dueAt ? ` · ${t('cookProfile.validUntil', { date: formatDate(dueAt) })}` : ''}
          </Text>
        </View>
        <View style={[styles.pill, { borderColor: toneColor, borderRadius: theme.radii.pill }]}>
          <Text style={[styles.pillText, { color: toneColor, fontFamily: theme.typography.label.fontFamily }]}>{COMPLIANCE_STATE_LABELS[state][locale]}</Text>
        </View>
      </Pressable>

      {document?.status === 'rejected' && document.rejectionReason ? (
        <Text style={[styles.small, { color: theme.colors.error }]}>{t('cookProfile.rejectedBecause', { reason: document.rejectionReason })}</Text>
      ) : null}

      {isOpen ? (
        <View style={styles.form}>
          {isBriefing ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('cookProfile.briefingHint')}</Text> : null}
          <View style={formStyles.row}>
            <TextField label={isBriefing ? t('cookProfile.briefingDate') : t('cookProfile.issuedAt')} value={issuedAt} onChangeText={setIssuedAt} placeholder={t('cookProfile.datePlaceholder')} />
            {isBriefing ? <TextField label={t('cookProfile.refreshedAt')} value={refreshedAt} onChangeText={setRefreshedAt} placeholder={t('cookProfile.datePlaceholder')} /> : null}
            {expires ? <TextField label={t('cookProfile.expiresAt')} value={expiresAt} onChangeText={setExpiresAt} placeholder={t('cookProfile.datePlaceholder')} /> : null}
          </View>
          {briefingTooOld ? <Text style={[styles.small, { color: theme.colors.warning }]}>{t('cookProfile.briefingTooOld')}</Text> : null}
          <TextField label={t('cookProfile.reference')} value={reference} onChangeText={setReference} placeholder={t('cookProfile.referencePlaceholder')} />
          <View style={styles.fileRow}>
            <AppButton variant="ghost" label={file || document?.filePath ? t('cookProfile.replaceFile') : t('cookProfile.pickFile')} onPress={() => void pickFile()} />
            <Text style={[styles.small, styles.grow, { color: theme.colors.textMuted }]} numberOfLines={1}>
              {file?.name ?? document?.fileName ?? t('cookProfile.noFile')}
            </Text>
          </View>
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('cookProfile.filePrivacy')}</Text>
          {error ? <Text style={[styles.small, { color: theme.colors.error }]}>{error}</Text> : null}
          <AppButton disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.sending')} label={t('cookProfile.sendForReview')} onPress={() => void submit()} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: 1, padding: 12, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  pill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, lineHeight: 16 },
  form: { gap: 10 },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
