import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isBusinessInfoComplete } from '@aosell/core/business';
import { COMPLIANCE_DOCUMENT_LABELS, COMPLIANCE_STATE_LABELS, checkCompliance, complianceContextFor, localize, type ComplianceCheck } from '@aosell/core/culinary';

import { useSellerWorkspace, type SetupStep } from '../context';
import { Badge, Card, Icon, Muted, SectionTitle, Title, fonts, useIsWide, type Tone } from '../ui';

/** Restaurants, shops and cooks need this many listings ready before opening (same rule as the seller center). */
export const LISTINGS_BEFORE_OPENING = 5;

const STATE_TONE: Record<ComplianceCheck['state'], Tone> = {
  ok: 'success',
  expiringSoon: 'warning',
  pendingReview: 'warning',
  missing: 'error',
  expired: 'error',
  rejected: 'error',
};

type Step = { key: string; done: boolean; title: string; sub: string; warn?: boolean; link?: SetupStep };

export function ShopSetupScreen() {
  const { seller, isPublic, listings, compliance, t, theme, locale, date, links } = useSellerWorkspace();
  const wide = useIsWide();
  const checks = checkCompliance({ ...complianceContextFor(seller), documents: compliance });
  const missing = checks.filter((check) => check.state === 'missing' || check.state === 'expired' || check.state === 'rejected').length;
  const pending = checks.some((check) => check.state === 'pendingReview');
  const isBusiness = seller.type !== 'individual';
  const businessDone = isBusinessInfoComplete(seller.business);
  const profileStep: SetupStep = seller.type === 'shop' ? 'shopProfile' : seller.type === 'restaurant' ? 'restaurantProfile' : 'cookProfile';
  const profileDone = Boolean(seller.type === 'shop' ? seller.shop : seller.type === 'restaurant' ? seller.restaurant : seller.cook);
  const ready = Math.min(listings.length, LISTINGS_BEFORE_OPENING);
  const rejected = seller.verificationStatus === 'rejected';

  const steps: Step[] = [
    { key: 'info', done: true, title: t('setup.step.info'), sub: t('setup.step.infoSub') },
    { key: 'profile', done: profileDone, title: t(`setup.step.${profileStep}`), sub: t('setup.step.profileSub'), link: profileStep },
    {
      key: 'business',
      done: businessDone,
      title: t('setup.step.business'),
      sub: isBusiness ? t('setup.step.businessSub') : t('setup.step.businessOptional'),
      link: 'business',
    },
    {
      key: 'documents',
      done: missing === 0,
      title: t('setup.step.documents'),
      sub: missing ? t('setup.step.documentsMissing', { count: missing }) : pending ? t('setup.step.documentsPending') : t('setup.step.documentsSub'),
      warn: missing > 0,
      link: 'documents',
    },
    { key: 'photo', done: Boolean(seller.logoUrl || seller.coverImageUrl), title: t('setup.step.photo'), sub: t('setup.step.photoSub') },
    {
      key: 'listings',
      done: listings.length >= LISTINGS_BEFORE_OPENING,
      title: t('setup.step.listings', { count: LISTINGS_BEFORE_OPENING }),
      sub: t('setup.step.listingsSub', { done: ready, count: LISTINGS_BEFORE_OPENING }),
      link: 'newListing',
    },
  ];
  // Legal details are optional for individuals: not counted until filled in.
  const counted = steps.filter((step) => step.key !== 'business' || isBusiness || step.done);
  const doneCount = counted.filter((step) => step.done).length;

  const panel = theme.dark
    ? { bg: theme.colors.surface, text: theme.colors.text, muted: theme.colors.textMuted, track: theme.colors.surfaceMuted }
    : { bg: theme.colors.text, text: '#FFFFFF', muted: '#C9CEDA', track: 'rgba(255,255,255,0.15)' };
  const panelCopy = isPublic
    ? { overline: seller.brandName, title: t('setup.liveTitle'), body: t('setup.liveBody') }
    : rejected
      ? { overline: t('setup.beforeOpening'), title: t('setup.rejectedTitle'), body: t('setup.rejectedBody') }
      : { overline: t('setup.beforeOpening'), title: t('setup.pendingTitle'), body: t('setup.pendingBody') };

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={[styles.content, wide && styles.contentWide]}>
      <View style={{ gap: 2 }}>
        <Muted>{seller.brandName}</Muted>
        <Title>{t('setup.title')}</Title>
      </View>

      <View style={[styles.panel, { backgroundColor: panel.bg, borderColor: rejected ? theme.colors.error : panel.bg }]}>
        <Text style={[styles.overline, { color: theme.colors.accent }]}>{panelCopy.overline}</Text>
        <Text style={[styles.panelTitle, { color: panel.text }]}>{panelCopy.title}</Text>
        <Text style={[styles.panelBody, { color: panel.muted }]}>{panelCopy.body}</Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: counted.length, now: doneCount }}
          style={[styles.track, { backgroundColor: panel.track }]}>
          <View style={[styles.fill, { width: `${(doneCount / counted.length) * 100}%`, backgroundColor: theme.colors.accent }]} />
        </View>
        <Text style={[styles.progress, { color: panel.muted }]}>{t('setup.progress', { done: doneCount, total: counted.length })}</Text>
      </View>

      <View style={wide ? styles.row : styles.stack}>
        <Card style={[styles.list, wide && { flex: 1 }]}>
          {steps.map((step, index) => {
            const onPress = step.link ? links.openSetupStep && (() => links.openSetupStep!(step.link!)) : undefined;
            return (
              <Pressable
                key={step.key}
                accessibilityRole={onPress ? 'link' : undefined}
                disabled={!onPress}
                onPress={onPress}
                style={[styles.step, index < steps.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.colors.surfaceMuted }]}>
                <View
                  style={[
                    styles.dot,
                    step.done
                      ? { backgroundColor: theme.colors.success, borderColor: theme.colors.success }
                      : { backgroundColor: theme.colors.surface, borderColor: step.warn ? theme.colors.warning : theme.colors.borderStrong },
                  ]}>
                  {step.done ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.stepTitle, { color: theme.colors.text }]}>{step.title}</Text>
                  <Text style={[styles.stepSub, { color: step.warn ? theme.colors.warning : theme.colors.textMuted }]}>{step.sub}</Text>
                </View>
                {onPress ? <Icon name="chevronRight" size={16} color={theme.colors.textMuted} /> : null}
              </Pressable>
            );
          })}
        </Card>

        <View style={[styles.stack, wide && { flex: 1 }]}>
          <SectionTitle>{t('setup.docs')}</SectionTitle>
          <Card style={styles.list}>
            {checks.map((check, index) => (
              <View key={check.type} style={[styles.doc, index < checks.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.colors.surfaceMuted }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.stepTitle, { color: theme.colors.text }]}>{localize(COMPLIANCE_DOCUMENT_LABELS[check.type], locale)}</Text>
                  {check.dueAt ? <Muted>{t('setup.dueAt', { date: date(check.dueAt) })}</Muted> : null}
                </View>
                <Badge label={localize(COMPLIANCE_STATE_LABELS[check.state], locale)} tone={STATE_TONE[check.state]} />
              </View>
            ))}
            {!checks.length ? <Muted style={{ paddingVertical: 12 }}>{t('setup.noDocs')}</Muted> : null}
          </Card>
          <Muted>{t('setup.docsPrivate')}</Muted>
          {!links.openSetupStep ? <Muted>{t('setup.editInApp')}</Muted> : null}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  contentWide: { paddingHorizontal: 28, paddingTop: 24, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  panel: { borderRadius: 20, padding: 18, gap: 8, borderWidth: 1.5 },
  overline: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 0.4, textTransform: 'uppercase' },
  panelTitle: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24 },
  panelBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  fill: { height: '100%', borderRadius: 4 },
  progress: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  stack: { gap: 10 },
  list: { paddingVertical: 0 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20 },
  stepSub: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  doc: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
});
