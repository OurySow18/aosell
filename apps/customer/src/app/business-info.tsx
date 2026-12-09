import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  LEGAL_FORMS,
  LEGAL_FORM_LABELS,
  emptyBusinessInfo,
  impressumLines,
  needsRepresentative,
  normalizeVatId,
  registerTypeFor,
  validateBusinessInfo,
  type BusinessInfo,
  type LegalForm,
} from '@aosell/core/business';
import { complianceContextFor, requiredComplianceFor } from '@aosell/core/culinary';
import { ComplianceSection } from '@/components/food/compliance-section';
import { CheckRow, Chip, ChipRow, FormCard, FormGroup, TextField, formStyles } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { getFriendlyAuthError } from '@/lib/errors/friendly-message';
import { getI18nLocale } from '@/lib/i18n';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { useAosell } from '@/providers/aosell-provider';

/**
 * Legal identity of the seller: everything here is published as the
 * Impressum (§ 5 DDG). Required for restaurants and shops, optional for home
 * cooks. Shops also send their proof documents from this screen.
 */
export default function BusinessInfoScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const { currentSellerProfile, currentUser, saveBusinessInfo, complianceDocuments, submitComplianceDocument } = useAosell();

  const [info, setInfo] = useState<BusinessInfo>(
    () =>
      currentSellerProfile?.business ??
      emptyBusinessInfo({
        legalName: currentSellerProfile?.brandName ?? '',
        email: currentUser?.email ?? '',
        address: { street: '', postalCode: '', city: currentSellerProfile?.city ?? '', countryCode: currentSellerProfile?.countryCode ?? 'DE' },
      })
  );
  // Kept as typed so commas and new lines survive editing; split on save.
  const [representativesText, setRepresentativesText] = useState(() => info.representatives.join(', '));
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!currentSellerProfile) {
    return (
      <AppScreen>
        <EmptyState title={t('business.unavailableTitle')} description={t('business.unavailableDescription')} />
      </AppScreen>
    );
  }

  function update(patch: Partial<BusinessInfo>) {
    setSaved(false);
    setInfo((current) => ({ ...current, ...patch }));
  }
  function updateAddress(patch: Partial<BusinessInfo['address']>) {
    update({ address: { ...info.address, ...patch } });
  }
  function setLegalForm(legalForm: LegalForm) {
    const registerType = registerTypeFor(legalForm);
    update({ legalForm, registerType, ...(registerType ? {} : { registerCourt: undefined, registerNumber: undefined }) });
  }

  const current: BusinessInfo = {
    ...info,
    representatives: representativesText.split(/[,\n]/).map((name) => name.trim()).filter(Boolean),
    vatId: info.vatId ? normalizeVatId(info.vatId) : undefined,
  };
  const registerType = registerTypeFor(info.legalForm);
  const isShop = currentSellerProfile.type === 'shop';

  async function handleSave() {
    setError('');
    const issues = validateBusinessInfo(current);
    if (issues.length) {
      setError(issues.map((issue) => t(`business.issue.${issue}`)).join(' '));
      return;
    }
    setIsSaving(true);
    try {
      await saveBusinessInfo(current);
      setSaved(true);
    } catch (saveError) {
      setError(getFriendlyAuthError(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppScreen>
      <SectionTitle
        eyebrow={currentSellerProfile.brandName}
        title={t('business.title')}
        description={t(currentSellerProfile.type === 'individual' ? 'business.descriptionOptional' : 'business.description')}
      />

      <FormCard title={t('business.identityTitle')}>
        <FormGroup title={t('business.legalForm')}>
          <ChipRow radio>
            {LEGAL_FORMS.map((form) => (
              <Chip key={form} radio label={LEGAL_FORM_LABELS[form][locale]} on={info.legalForm === form} onPress={() => setLegalForm(form)} />
            ))}
          </ChipRow>
        </FormGroup>
        <TextField label={t('business.legalName')} value={info.legalName} onChangeText={(legalName) => update({ legalName })} placeholder={t('business.legalNamePlaceholder')} />
        <TextField
          label={t(needsRepresentative(info.legalForm) ? 'business.representatives' : 'business.owner')}
          value={representativesText}
          onChangeText={(text) => {
            setSaved(false);
            setRepresentativesText(text);
          }}
          placeholder={t('business.representativesPlaceholder')}
        />
      </FormCard>

      <FormCard title={t('business.addressTitle')} hint={t('business.addressHint')}>
        <TextField label={t('business.street')} value={info.address.street} onChangeText={(street) => updateAddress({ street })} autoComplete="street-address" />
        <View style={formStyles.row}>
          <TextField label={t('business.postalCode')} value={info.address.postalCode} onChangeText={(postalCode) => updateAddress({ postalCode })} autoComplete="postal-code" />
          <TextField label={t('business.city')} value={info.address.city} onChangeText={(city) => updateAddress({ city })} />
          <TextField
            label={t('business.country')}
            value={info.address.countryCode}
            onChangeText={(countryCode) => updateAddress({ countryCode: countryCode.toUpperCase().slice(0, 2) })}
            autoCapitalize="characters"
            maxLength={2}
          />
        </View>
        <View style={formStyles.row}>
          <TextField label={t('business.email')} value={info.email} onChangeText={(email) => update({ email })} keyboardType="email-address" autoCapitalize="none" />
          <TextField label={t('business.phone')} value={info.phone ?? ''} onChangeText={(phone) => update({ phone: phone || undefined })} keyboardType="phone-pad" />
        </View>
      </FormCard>

      <FormCard title={t('business.taxTitle')} hint={t('business.taxHint')}>
        {registerType ? (
          <View style={formStyles.row}>
            <TextField label={t('business.registerCourt')} value={info.registerCourt ?? ''} onChangeText={(registerCourt) => update({ registerCourt: registerCourt || undefined })} placeholder="Amtsgericht Bremen" />
            <TextField
              label={t('business.registerNumber', { type: registerType })}
              value={info.registerNumber ?? ''}
              onChangeText={(registerNumber) => update({ registerNumber: registerNumber || undefined })}
              placeholder="12345"
            />
          </View>
        ) : null}
        <TextField label={t('business.vatId')} value={info.vatId ?? ''} onChangeText={(vatId) => update({ vatId: vatId || undefined })} placeholder="DE123456789" autoCapitalize="characters" />
        <CheckRow label={t('business.smallBusiness')} checked={info.smallBusiness} onPress={() => update({ smallBusiness: !info.smallBusiness })} />
        <TextField
          label={t('business.supervisoryAuthority')}
          value={info.supervisoryAuthority ?? ''}
          onChangeText={(supervisoryAuthority) => update({ supervisoryAuthority: supervisoryAuthority || undefined })}
          placeholder={t('business.supervisoryAuthorityPlaceholder')}
        />
        <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('business.privateNote')}</Text>
      </FormCard>

      <FormCard title={t('business.previewTitle')} hint={t('business.previewHint')}>
        {impressumLines(current, locale).map((line, index) => (
          <Text key={index} style={[styles.body, { color: theme.colors.text }]}>
            {line.label ? <Text style={{ color: theme.colors.textMuted }}>{`${line.label}: `}</Text> : null}
            {line.value}
          </Text>
        ))}
      </FormCard>

      {error ? <Text style={[styles.body, { color: theme.colors.error }]}>{error}</Text> : null}
      {saved ? <Text style={[styles.body, { color: theme.colors.success }]}>{t('business.saved')}</Text> : null}
      <AppButton fullWidth disabled={isSaving} loading={isSaving} loadingLabel={t('cookProfile.saving')} label={t('business.save')} onPress={() => void handleSave()} />

      {isShop ? (
        <ComplianceSection
          required={requiredComplianceFor(complianceContextFor({ ...currentSellerProfile, business: current }))}
          documents={complianceDocuments}
          onSubmit={submitComplianceDocument}
        />
      ) : null}

      <AppButton fullWidth variant="ghost" label={t('cookProfile.backToSellerCenter')} onPress={() => router.replace('/seller-center')} />
      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('business.legalNote')}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
});
