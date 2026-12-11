import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PICKUP_INSTRUCTIONS_MAX, validatePickupAddress, type PickupAddressIssue } from '@aosell/core/fulfilment';
import { SellerRepository } from '@aosell/core/repositories/seller-repository';
import type { PickupAddress, SellerProfile } from '@aosell/core/types';
import { FormGroup, TextField, formStyles } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';

const EMPTY: PickupAddress = { street: '', postalCode: '', city: '', instructions: '' };

/**
 * Where buyers collect pickup orders. Stored privately
 * (seller_profiles/{id}/private/pickup) and shown to a buyer only in their
 * paid order. A business without one falls back to its Impressum address.
 */
export function PickupAddressEditor({ seller }: { seller: Pick<SellerProfile, 'id' | 'city' | 'business'> }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const [address, setAddress] = useState<PickupAddress>({ ...EMPTY, city: seller.city });
  const [hasSaved, setHasSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [issues, setIssues] = useState<PickupAddressIssue[]>([]);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const hasBusinessAddress = Boolean(seller.business?.address.street.trim());

  useEffect(() => {
    let active = true;
    SellerRepository.getPickupAddress(seller.id)
      .then((saved) => {
        if (!active) return;
        if (saved) {
          setAddress({ ...EMPTY, ...saved });
          setHasSaved(true);
        }
      })
      .catch((error) => console.warn('[pickup] could not load the pickup address', error))
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [seller.id]);

  function update(patch: Partial<PickupAddress>) {
    setAddress((current) => ({ ...current, ...patch }));
    setStatus('idle');
  }

  async function save() {
    const found = validatePickupAddress(address);
    setIssues(found);
    if (found.length) return;
    setStatus('saving');
    try {
      await SellerRepository.savePickupAddress(seller.id, address);
      setHasSaved(true);
      setStatus('saved');
    } catch (error) {
      console.warn('[pickup] could not save the pickup address', error);
      setStatus('failed');
    }
  }

  const missing = loaded && !hasSaved && !hasBusinessAddress;

  return (
    <FormGroup title={t('pickupAddress.title')} hint={t(hasBusinessAddress ? 'pickupAddress.hintBusiness' : 'pickupAddress.hintPrivate')}>
      <TextField label={t('pickupAddress.street')} value={address.street} onChangeText={(street) => update({ street })} maxLength={120} autoComplete="street-address" />
      <View style={formStyles.row}>
        <TextField label={t('pickupAddress.postalCode')} value={address.postalCode} onChangeText={(postalCode) => update({ postalCode })} keyboardType="number-pad" maxLength={5} />
        <TextField label={t('pickupAddress.city')} value={address.city} onChangeText={(city) => update({ city })} maxLength={80} />
      </View>
      <TextField
        label={t('pickupAddress.instructions')}
        value={address.instructions ?? ''}
        onChangeText={(instructions) => update({ instructions })}
        placeholder={t('pickupAddress.instructionsPlaceholder')}
        maxLength={PICKUP_INSTRUCTIONS_MAX}
        multiline
      />
      {issues.map((issue) => (
        <Text key={issue} style={[styles.message, { color: theme.colors.error }]}>
          {t(`pickupAddress.issue.${issue}`)}
        </Text>
      ))}
      {missing ? <Text style={[styles.message, { color: theme.colors.warning }]}>{t('pickupAddress.missing')}</Text> : null}
      {status === 'saved' ? <Text style={[styles.message, { color: theme.colors.success }]}>{t('pickupAddress.saved')}</Text> : null}
      {status === 'failed' ? <Text style={[styles.message, { color: theme.colors.error }]}>{t('pickupAddress.failed')}</Text> : null}
      <AppButton
        label={t('pickupAddress.save')}
        variant="secondary"
        disabled={status === 'saving'}
        loading={status === 'saving'}
        loadingLabel={t('pickupAddress.saving')}
        onPress={() => void save()}
      />
    </FormGroup>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: 13, lineHeight: 18 },
});
