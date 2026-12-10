import { REPORT_REASON_LABELS, REPORT_TARGET_LABELS, type ContentReport } from '@aosell/core/legal';
import { ReportRepository } from '@aosell/core/repositories/report-repository';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AdminScreen } from '@/components/admin-screen';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';
import { useAdminAuth } from '@/providers/admin-auth';

// Notices of illegal content (Digital Services Act Art. 16) filed from the
// apps, and the admin's decision with a statement of reasons (Art. 17). The
// Cloud Functions e-mail the reporter and notify the content owner.
const STATEMENT_MIN = 20;

export default function ModerationScreen() {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const { status, currentUser } = useAdminAuth();
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [showClosed, setShowClosed] = useState(false);

  useEffect(() => {
    if (status !== 'admin') return;
    return ReportRepository.subscribeAll(setReports);
  }, [status]);

  if (status !== 'admin') {
    return <Redirect href="/" />;
  }

  const open = reports.filter((report) => report.status === 'open');
  const shown = showClosed ? reports.filter((report) => report.status !== 'open') : open;

  return (
    <AdminScreen subtitle={t('moderation.subtitle', { count: open.length })} title={t('moderation.title')}>
      <View style={styles.tabs}>
        {[false, true].map((closed) => (
          <Pressable
            key={String(closed)}
            onPress={() => setShowClosed(closed)}
            style={[styles.tab, { borderColor: theme.colors.border, borderRadius: theme.radii.pill, backgroundColor: showClosed === closed ? theme.colors.text : 'transparent' }]}>
            <Text style={{ color: showClosed === closed ? theme.colors.background : theme.colors.text, fontWeight: '600', fontSize: 13 }}>
              {closed ? t('moderation.showClosed') : t('moderation.showOpen')}
            </Text>
          </Pressable>
        ))}
      </View>

      {!shown.length ? <Text style={{ color: theme.colors.textMuted }}>{t('moderation.empty')}</Text> : null}

      <View style={styles.grid}>
        {shown.map((report) => (
          <ReportCard key={report.id} report={report} adminUserId={currentUser?.id ?? 'admin'} locale={locale} />
        ))}
      </View>
    </AdminScreen>
  );
}

function ReportCard({ report, adminUserId, locale }: { report: ContentReport; adminUserId: string; locale: 'en' | 'fr' | 'de' }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const [statement, setStatement] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canRemove = report.targetType !== 'seller';
  const date = new Date(report.createdAt).toLocaleString(locale);

  async function decide(action: 'removed' | 'none') {
    if (statement.trim().length < STATEMENT_MIN) {
      setError(t('moderation.statementRequired'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ReportRepository.decide(report, action, statement, adminUserId);
    } catch (decideError) {
      console.warn('[admin] report decision failed', decideError);
      setError(t('moderation.failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
      <View style={styles.row}>
        <View style={[styles.pill, { backgroundColor: theme.colors.errorTint, borderRadius: theme.radii.pill }]}>
          <Text style={[styles.pillText, { color: theme.colors.error }]}>{REPORT_REASON_LABELS[report.reason][locale]}</Text>
        </View>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>{date}</Text>
      </View>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {t('moderation.target')}: {REPORT_TARGET_LABELS[report.targetType][locale]} · {report.targetId}
        {report.parentId ? ` (${report.parentId})` : ''}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {t('moderation.reporter')}: {[report.reporterName, report.reporterEmail].filter(Boolean).join(' · ') || (report.reporterUserId ?? t('moderation.anonymous'))}
      </Text>
      <Text style={[styles.label, { color: theme.colors.text }]}>{t('moderation.explanation')}</Text>
      <Text style={[styles.text, { color: theme.colors.text }]}>{report.explanation}</Text>

      {report.decision ? (
        <View style={[styles.done, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
          <Text style={[styles.text, { color: theme.colors.text, fontWeight: '600' }]}>
            {t('moderation.decided', {
              date: new Date(report.decision.decidedAt).toLocaleString(locale),
              action: report.decision.action === 'removed' ? t('moderation.actionRemoved') : t('moderation.actionNone'),
            })}
          </Text>
          <Text style={[styles.text, { color: theme.colors.textMuted }]}>{report.decision.statement}</Text>
        </View>
      ) : (
        <>
          <Text style={[styles.label, { color: theme.colors.text }]}>{t('moderation.statement')}</Text>
          <TextInput
            multiline
            value={statement}
            onChangeText={setStatement}
            style={[styles.input, { borderColor: theme.colors.border, borderRadius: theme.radii.md, color: theme.colors.text }]}
          />
          {!canRemove ? <Text style={[styles.meta, { color: theme.colors.textMuted }]}>{t('moderation.shopHint')}</Text> : null}
          {error ? <Text style={[styles.meta, { color: theme.colors.error }]}>{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable
              disabled={busy}
              onPress={() => void decide('none')}
              style={[styles.button, { borderColor: theme.colors.border, borderRadius: theme.radii.md, opacity: busy ? 0.5 : 1 }]}>
              <Text style={[styles.buttonText, { color: theme.colors.text }]}>{t('moderation.keep')}</Text>
            </Pressable>
            {canRemove ? (
              <Pressable
                disabled={busy}
                onPress={() => void decide('removed')}
                style={[styles.button, { backgroundColor: theme.colors.error, borderColor: theme.colors.error, borderRadius: theme.radii.md, opacity: busy ? 0.5 : 1 }]}>
                <Text style={[styles.buttonText, { color: '#FFFFFF' }]}>{t('moderation.remove')}</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tab: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { flexGrow: 1, flexBasis: 320, maxWidth: 460, borderWidth: 1, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 12, fontWeight: '600' },
  meta: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  text: { fontSize: 13, lineHeight: 19 },
  input: { borderWidth: 1, minHeight: 80, padding: 10, fontSize: 13, textAlignVertical: 'top' },
  done: { padding: 12, gap: 4 },
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, borderWidth: 1, paddingVertical: 11, alignItems: 'center' },
  buttonText: { fontSize: 13, fontWeight: '600' },
});
