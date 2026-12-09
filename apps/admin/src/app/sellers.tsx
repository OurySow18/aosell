import {
  ComplianceAdminRepository,
  ProductAdminRepository,
  LEGAL_FORM_LABELS,
  SELLER_TYPE_ORDER,
  SellerRepository,
  categoryOptions,
  checkCompliance,
  complianceContextFor,
  impressumLines,
  initialVerificationStatus,
  sellerReviewGroup,
  validateBusinessInfo,
  validateProductDetails,
} from '@aosell/core';
import type { AdminProductListing, ComplianceDocument, SellerProfile, SellerType } from '@aosell/core';
import { Redirect } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AdminScreen } from '@/components/admin-screen';
import { ComplianceReview } from '@/components/compliance-review';
import { ProductReview } from '@/components/product-review';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';
import { useAdminAuth } from '@/providers/admin-auth';
import type { AppTheme } from '@/hooks/use-theme';

type Tab = 'pending' | 'active' | 'rejected' | 'documents' | 'products';
type SellerTab = Exclude<Tab, 'documents' | 'products'>;

function Tabs({
  tab,
  setTab,
  counts,
  theme,
  labels,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  counts: Record<Tab, number>;
  theme: AppTheme;
  labels: Record<Tab, string>;
}) {
  return (
    <View style={[styles.tabs, { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.md }]}>
      {(['pending', 'active', 'rejected', 'documents', 'products'] as Tab[]).map((t) => (
        <Text
          key={t}
          onPress={() => setTab(t)}
          style={[
            styles.tab,
            { borderRadius: theme.radii.sm, color: tab === t ? theme.colors.text : theme.colors.textMuted },
            tab === t && { backgroundColor: theme.colors.surface },
          ]}>
          {labels[t]} {counts[t]}
        </Text>
      ))}
    </View>
  );
}

export default function SellersScreen() {
  const theme = useAppTheme();
  const { t, locale } = useLocale();
  const { status } = useAdminAuth();
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [tab, setTab] = useState<Tab>('pending');
  const [typeFilter, setTypeFilter] = useState<SellerType | 'all'>('all');
  const [documents, setDocuments] = useState<ComplianceDocument[]>([]);
  const [pendingOnly, setPendingOnly] = useState(true);
  const [products, setProducts] = useState<AdminProductListing[]>([]);
  // Approving a seller with missing legal info or documents takes a second tap.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'admin') return;
    return SellerRepository.subscribeAll(setSellers);
  }, [status]);

  useEffect(() => {
    if (status !== 'admin') return;
    return ComplianceAdminRepository.subscribeAll(setDocuments);
  }, [status]);

  useEffect(() => {
    if (status !== 'admin') return;
    return ProductAdminRepository.subscribeAll(setProducts);
  }, [status]);

  const documentsToReview = documents.filter((document) => document.status === 'submitted').length;
  const visibleProducts = typeFilter === 'all' ? products : products.filter((product) => sellers.find((seller) => seller.id === product.sellerId)?.type === typeFilter);
  const productsWithProblems = visibleProducts.filter(
    (product) => product.status === 'active' && (!product.product || validateProductDetails(product.product).length)
  ).length;

  // Filing rules come from @aosell/core: only restaurants and shops are
  // reviewed, home cooks are live unless rejected.
  const grouped = useMemo(() => {
    const visible = typeFilter === 'all' ? sellers : sellers.filter((s) => s.type === typeFilter);
    const groups: Record<SellerTab, SellerProfile[]> = { pending: [], active: [], rejected: [] };
    visible.forEach((seller) => groups[sellerReviewGroup(seller)].push(seller));
    return groups;
  }, [sellers, typeFilter]);

  if (status !== 'admin') {
    return <Redirect href="/" />;
  }

  return (
    <AdminScreen subtitle={t('sellers.subtitle')} title={t('sellers.title', { count: sellers.length })}>
      <Tabs
        counts={{ pending: grouped.pending.length, active: grouped.active.length, rejected: grouped.rejected.length, documents: documentsToReview, products: productsWithProblems }}
        labels={{ pending: t('sellers.tabPending'), active: t('sellers.tabActive'), rejected: t('sellers.tabRejected'), documents: t('compliance.tab'), products: t('products.tab') }}
        setTab={setTab}
        tab={tab}
        theme={theme}
      />

      <View style={styles.filterRow}>
        {(['all', ...SELLER_TYPE_ORDER] as const).map((option) => {
          const active = option === typeFilter;
          return (
            <Text
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setTypeFilter(option)}
              style={[
                styles.filterChip,
                {
                  borderRadius: theme.radii.pill,
                  borderColor: active ? theme.colors.text : theme.colors.border,
                  backgroundColor: active ? theme.colors.text : theme.colors.surface,
                  color: active ? theme.colors.background : theme.colors.text,
                },
              ]}>
              {option === 'all' ? t('sellers.allTypes') : t(`domain.sellerType.${option}`)}
            </Text>
          );
        })}
      </View>

      {tab === 'pending' ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('sellers.reviewHint')}</Text>
      ) : null}

      {tab === 'products' ? (
        <>
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('products.hint')}</Text>
          <Text
            accessibilityRole="checkbox"
            accessibilityState={{ checked: pendingOnly }}
            onPress={() => setPendingOnly((value) => !value)}
            style={[
              styles.filterChip,
              {
                alignSelf: 'flex-start',
                borderRadius: theme.radii.pill,
                borderColor: pendingOnly ? theme.colors.text : theme.colors.border,
                backgroundColor: pendingOnly ? theme.colors.text : theme.colors.surface,
                color: pendingOnly ? theme.colors.background : theme.colors.text,
              },
            ]}>
            {t('products.problemsOnly')}
          </Text>
          <ProductReview products={visibleProducts} sellers={sellers} problemsOnly={pendingOnly} />
        </>
      ) : tab === 'documents' ? (
        <>
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>{t('compliance.hint')}</Text>
          <Text
            accessibilityRole="checkbox"
            accessibilityState={{ checked: pendingOnly }}
            onPress={() => setPendingOnly((value) => !value)}
            style={[
              styles.filterChip,
              {
                alignSelf: 'flex-start',
                borderRadius: theme.radii.pill,
                borderColor: pendingOnly ? theme.colors.text : theme.colors.border,
                backgroundColor: pendingOnly ? theme.colors.text : theme.colors.surface,
                color: pendingOnly ? theme.colors.background : theme.colors.text,
              },
            ]}>
            {t('compliance.pendingOnly')}
          </Text>
          <ComplianceReview
            sellers={typeFilter === 'all' ? sellers : sellers.filter((seller) => seller.type === typeFilter)}
            documents={documents}
            pendingOnly={pendingOnly}
          />
        </>
      ) : tab === 'pending' ? (
        <View style={styles.grid}>
          {grouped.pending.map((seller) => {
            const businessIssues = seller.business ? validateBusinessInfo(seller.business) : null;
            const sellerDocuments = documents.filter((document) => document.sellerId === seller.id);
            const checks = checkCompliance({ ...complianceContextFor(seller), documents: sellerDocuments });
            const docsVerified = checks.filter((check) => check.state === 'ok' || check.state === 'expiringSoon').length;
            const docsToReview = checks.filter((check) => check.state === 'pendingReview').length;
            const ready = businessIssues !== null && businessIssues.length === 0 && docsVerified === checks.length;
            const confirming = confirmingId === seller.id;
            return (
            <View
              key={seller.id}
              style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
              <View style={styles.cardHead}>
                <View style={[styles.logo, { backgroundColor: theme.colors.accentTint, borderRadius: theme.radii.md }]}>
                  <Text style={[styles.logoText, { color: theme.colors.text }]}>{seller.brandName.slice(0, 2).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.cardName, { color: theme.colors.text }]}>{seller.brandName}</Text>
                  <Text style={[styles.cardMeta, { color: theme.colors.textMuted }]}>
                    {t(`domain.sellerType.${seller.type}`)} · {seller.city}, {seller.countryCode}
                  </Text>
                </View>
              </View>
              {seller.description ? (
                <Text style={[styles.cardDescription, { color: theme.colors.text }]} numberOfLines={3}>
                  {seller.description}
                </Text>
              ) : null}
              <View style={styles.sells}>
                <Text style={[styles.sellsLabel, { color: theme.colors.textMuted }]}>{t('sellers.willSell')}</Text>
                <View style={styles.chips}>
                  {categoryOptions(seller.type).map((category) => (
                    <Text key={category} style={[styles.chip, { backgroundColor: theme.colors.surfaceMuted, color: theme.colors.text, borderRadius: theme.radii.pill }]}>
                      {t(`domain.category.${category}`)}
                    </Text>
                  ))}
                </View>
              </View>
              <View style={styles.sells}>
                <Text style={[styles.sellsLabel, { color: theme.colors.textMuted }]}>{t('sellers.legalInfo')}</Text>
                {seller.business ? (
                  <>
                    <Text style={[styles.cardMeta, { color: theme.colors.textMuted }]}>{LEGAL_FORM_LABELS[seller.business.legalForm][locale]}</Text>
                    {impressumLines(seller.business, locale).map((line, index) => (
                      <Text key={index} style={[styles.cardDescription, { color: theme.colors.text }]}>
                        {line.label ? `${line.label}: ` : ''}
                        {line.value}
                      </Text>
                    ))}
                    {businessIssues?.length ? (
                      <Text style={[styles.cardMeta, { color: theme.colors.error }]}>{t('sellers.legalIssues', { count: businessIssues.length })}</Text>
                    ) : null}
                  </>
                ) : (
                  <Text style={[styles.cardMeta, { color: theme.colors.error }]}>{t('sellers.legalMissing')}</Text>
                )}
              </View>
              <View style={styles.sells}>
                <Text style={[styles.sellsLabel, { color: theme.colors.textMuted }]}>{t('compliance.tab')}</Text>
                <Text style={[styles.cardMeta, { color: docsVerified === checks.length ? theme.colors.success : theme.colors.textMuted }]}>
                  {t('sellers.docsStatus', { verified: docsVerified, total: checks.length, pending: docsToReview })}
                </Text>
                {docsToReview ? (
                  <Text accessibilityRole="link" onPress={() => setTab('documents')} style={[styles.link, { color: theme.colors.text }]}>
                    {t('sellers.openDocuments')}
                  </Text>
                ) : null}
              </View>
              {seller.type === 'shop' || seller.type === 'restaurant' ? (
                <Text style={[styles.cardMeta, { color: (seller.type === 'shop' ? seller.shop : seller.restaurant) ? theme.colors.success : theme.colors.textMuted }]}>
                  {t(seller.type === 'shop' ? 'sellers.shopProfile' : 'sellers.restaurantProfile')} ·{' '}
                  {t((seller.type === 'shop' ? seller.shop : seller.restaurant) ? 'sellers.profileDone' : 'sellers.profileMissing')}
                </Text>
              ) : null}
              {confirming ? <Text style={[styles.cardMeta, { color: theme.colors.warning }]}>{t('sellers.approveIncomplete')}</Text> : null}
              <View style={styles.actions}>
                <Text
                  onPress={() => {
                    if (!ready && !confirming) {
                      setConfirmingId(seller.id);
                      return;
                    }
                    setConfirmingId(null);
                    void SellerRepository.setVerificationStatus(seller.id, 'verified');
                  }}
                  style={[styles.actionBtn, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md, color: theme.colors.onAccent }]}>
                  {confirming ? t('sellers.approveAnyway') : t('sellers.approve')}
                </Text>
                <Text
                  onPress={() => void SellerRepository.setVerificationStatus(seller.id, 'rejected')}
                  style={[styles.actionBtn, styles.actionDanger, { borderColor: theme.colors.errorTint, borderRadius: theme.radii.md, color: theme.colors.error }]}>
                  {t('sellers.reject')}
                </Text>
              </View>
            </View>
            );
          })}
          {!grouped.pending.length ? (
            <Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('sellers.emptyPending')}</Text>
          ) : null}
        </View>
      ) : (
        <View style={[styles.tableCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl }]}>
          {grouped[tab].map((seller, index) => (
            <View key={seller.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
              <View style={styles.rowInfo}>
                <Text style={[styles.cardName, { color: theme.colors.text }]}>{seller.brandName}</Text>
                <Text style={[styles.cardMeta, { color: theme.colors.textMuted }]}>{t(`domain.sellerType.${seller.type}`)}</Text>
              </View>
              <Text style={[styles.rowCell, { color: theme.colors.textMuted }]}>
                {seller.city}, {seller.countryCode}
              </Text>
              {tab === 'active' ? (
                <Text
                  onPress={() => void SellerRepository.setVerificationStatus(seller.id, 'rejected')}
                  style={[styles.linkDanger, { color: theme.colors.error }]}>
                  {t('sellers.suspend')}
                </Text>
              ) : (
                <Text
                  onPress={() =>
                    void SellerRepository.setVerificationStatus(seller.id, initialVerificationStatus(seller.type))
                  }
                  style={[styles.link, { color: theme.colors.text }]}>
                  {t('sellers.review')}
                </Text>
              )}
            </View>
          ))}
          {!grouped[tab].length ? (
            <Text style={[styles.empty, { color: theme.colors.textMuted, padding: 20 }]}>{t('sellers.emptyList')}</Text>
          ) : null}
        </View>
      )}
    </AdminScreen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 4, padding: 4, alignSelf: 'flex-start' },
  tab: { paddingHorizontal: 14, paddingVertical: 8, fontSize: 13, fontWeight: '600', overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { flexGrow: 1, flexBasis: 280, maxWidth: 360, borderWidth: 1, padding: 20, gap: 16 },
  cardHead: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  logo: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 15, fontWeight: '700' },
  cardName: { fontSize: 15, fontWeight: '600' },
  cardMeta: { fontSize: 13, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '700', paddingVertical: 11, overflow: 'hidden' },
  actionDanger: { borderWidth: 1, backgroundColor: 'transparent' },
  tableCard: { borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 14 },
  rowInfo: { flex: 1 },
  rowCell: { fontSize: 13, width: 140 },
  link: { fontSize: 13, fontWeight: '700' },
  linkDanger: { fontSize: 13, fontWeight: '700' },
  empty: { fontSize: 14, textAlign: 'center' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7, fontSize: 13, fontWeight: '600', overflow: 'hidden' },
  hint: { fontSize: 13 },
  cardDescription: { fontSize: 13, lineHeight: 19 },
  sells: { gap: 6 },
  sellsLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, fontWeight: '600', overflow: 'hidden' },
});
