import {
  REPORT_REASON_LABELS,
  REPORT_REASONS,
  REPORT_TARGET_LABELS,
  validateReport,
  type ReportIssue,
  type ReportReason,
  type ReportTargetType,
} from '@aosell/core/legal';
import { ReportRepository } from '@aosell/core/repositories/report-repository';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LegalLinks } from '@/components/legal/legal-links';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppScreen } from '@/components/ui/app-screen';
import { SectionTitle } from '@/components/ui/section-title';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { useAosell } from '@/providers/aosell-provider';

const TARGET_TYPES: readonly ReportTargetType[] = ['post', 'comment', 'listing', 'seller'];

function param(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

// Notice of illegal content (Digital Services Act Art. 16): reason,
// explanation, the reporter's contact and a good-faith statement. The content
// itself is identified by the route params (type + id). Works signed out too.
export default function ReportScreen() {
  const params = useLocalSearchParams<{ type?: string; id?: string; parentId?: string; sellerId?: string }>();
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const { currentUser, userProfile } = useAosell();
  const type = param(params.type) as ReportTargetType;
  const targetId = param(params.id);

  const [reason, setReason] = useState<ReportReason>('illegalProduct');
  const [explanation, setExplanation] = useState('');
  const [name, setName] = useState(userProfile?.displayName ?? '');
  const [email, setEmail] = useState('');
  const [goodFaith, setGoodFaith] = useState(false);
  const [issues, setIssues] = useState<ReportIssue[]>([]);
  const [submitError, setSubmitError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!TARGET_TYPES.includes(type) || !targetId) {
    return (
      <AppScreen>
        <SectionTitle eyebrow={t('legalUi.report')} title={t('legalUi.reportTitle')} />
      </AppScreen>
    );
  }

  if (sent) {
    return (
      <AppScreen>
        <SectionTitle eyebrow={t('legalUi.report')} title={t('legalUi.reportSentTitle')} description={t('legalUi.reportSentBody')} />
      </AppScreen>
    );
  }

  async function handleSubmit() {
    const signedIn = Boolean(currentUser);
    const nextIssues = validateReport({ explanation, email, signedIn, goodFaith });
    setIssues(nextIssues);
    setSubmitError('');
    if (nextIssues.length) return;
    setIsSending(true);
    try {
      await ReportRepository.create({
        targetType: type,
        targetId,
        parentId: param(params.parentId) || undefined,
        sellerId: param(params.sellerId) || undefined,
        reason,
        explanation,
        reporterUserId: currentUser?.id,
        reporterName: name || undefined,
        reporterEmail: email || undefined,
      });
      setSent(true);
    } catch {
      setSubmitError(t('legalUi.reportSubmitError'));
    } finally {
      setIsSending(false);
    }
  }

  const issueText = (issue: ReportIssue) => (issues.includes(issue) ? t(`legalUi.reportIssue.${issue}`) : undefined);

  return (
    <AppScreen>
      <SectionTitle
        eyebrow={`${t('legalUi.report')} · ${REPORT_TARGET_LABELS[type][locale]}`}
        title={t('legalUi.reportTitle')}
        description={t('legalUi.reportDescription')}
      />

      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
        <Text style={[styles.label, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('legalUi.reportReason')}</Text>
        <View style={styles.chips}>
          {REPORT_REASONS.map((value) => {
            const on = value === reason;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                key={value}
                onPress={() => setReason(value)}
                style={[styles.chip, { borderColor: on ? theme.colors.text : theme.colors.border, backgroundColor: on ? theme.colors.text : 'transparent', borderRadius: theme.radii.pill }]}>
                <Text style={[styles.chipText, { color: on ? theme.colors.background : theme.colors.text }]}>{REPORT_REASON_LABELS[value][locale]}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <AppInput label={t('legalUi.reportExplanation')} value={explanation} onChangeText={setExplanation} multiline error={issueText('explanationTooShort') ?? issueText('explanationTooLong')} />
      <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('legalUi.reportExplanationHint')}</Text>

      <AppInput label={t('legalUi.reportName')} value={name} onChangeText={setName} autoCapitalize="words" />
      <AppInput
        label={t('legalUi.reportEmail')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        error={issueText('emailInvalid')}
      />
      <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('legalUi.reportEmailHint')}</Text>

      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: goodFaith }} onPress={() => setGoodFaith((value) => !value)} style={styles.checkRow}>
        <View style={[styles.box, { borderColor: theme.colors.text, backgroundColor: goodFaith ? theme.colors.text : 'transparent', borderRadius: theme.radii.sm }]} />
        <Text style={[styles.checkText, { color: theme.colors.text }]}>{t('legalUi.reportGoodFaith')}</Text>
      </Pressable>
      {issueText('goodFaithMissing') ? <Text style={[styles.error, { color: theme.colors.error }]}>{issueText('goodFaithMissing')}</Text> : null}

      {submitError ? (
        <View style={[styles.errorBox, { backgroundColor: theme.colors.errorTint, borderRadius: theme.radii.md }]}>
          <Text style={[styles.error, { color: theme.colors.error }]}>{submitError}</Text>
        </View>
      ) : null}

      <AppButton fullWidth label={t('legalUi.reportSubmit')} loading={isSending} onPress={() => void handleSubmit()} />
      <LegalLinks only={['/terms', '/privacy']} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 13, lineHeight: 18 },
  hint: { fontSize: 12, lineHeight: 17, marginTop: -6 },
  checkRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  box: { width: 20, height: 20, borderWidth: 1.5, marginTop: 1 },
  checkText: { flex: 1, fontSize: 13, lineHeight: 19 },
  error: { fontSize: 13, lineHeight: 18 },
  errorBox: { padding: 12 },
});
