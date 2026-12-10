import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  FIBRES,
  FIBRE_LABELS,
  MAX_VARIANTS,
  NUTRITION_KEYS,
  NUTRITION_LABELS,
  ORIGIN_COUNTRIES,
  PRODUCT_KIND_LABELS,
  QUANTITY_UNITS,
  QUANTITY_UNIT_LABELS,
  findBannedSubstances,
  formatBasePrice,
  newVariantId,
  validateProductDetails,
  type CosmeticInfo,
  type Fibre,
  type HouseholdInfo,
  type MinimumAge,
  type NetQuantity,
  type NutritionPer100,
  type PackagedFoodInfo,
  type ProductDetails,
  type ProductVariant,
  type QuantityUnit,
  type TextileInfo,
} from '@aosell/core/product';
import { ingredientInfo, searchIngredients } from '@aosell/core/culinary';
import { CheckRow, Chip, ChipRow, DecimalField, FormCard, FormGroup, NumberField, RemovableChip, TextField, formStyles } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';

const EMPTY_NUTRITION: NutritionPer100 = { energyKj: 0, energyKcal: 0, fat: 0, saturates: 0, carbohydrates: 0, sugars: 0, protein: 0, salt: 0 };
const AGE_CHOICES: readonly (MinimumAge | undefined)[] = [undefined, 16, 18];

type Props = {
  value: ProductDetails;
  /** Listing title, to suggest the matching recipe ingredients. */
  title: string;
  onChange: (next: ProductDetails) => void;
  /** Listing price, for the unit-price preview of a product without variants. */
  priceCents: number;
};

/**
 * What a shop must show on a product page, by kind: packaged food (LMIV),
 * cosmetics (INCI, EU responsible person), textiles (fibre composition),
 * plus variants and the unit price (PAngV).
 */
export function ProductDetailsEditor({ value, onChange, priceCents, title }: Props) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const issues = validateProductDetails(value);
  const [ingredientQuery, setIngredientQuery] = useState('');
  const linked = value.ingredientKeys ?? [];
  // Suggestions: what was typed, else words of the title (e.g. "Huile de palme 1 l" → palm oil).
  const ingredientSuggestions = (
    ingredientQuery.trim()
      ? searchIngredients(ingredientQuery, 8)
      : Array.from(new Set(title.split(/\s+/).filter((word) => word.length >= 4).flatMap((word) => searchIngredients(word, 3))))
  )
    .filter((key) => !linked.includes(key))
    .slice(0, 8);

  const update = (patch: Partial<ProductDetails>) => onChange({ ...value, ...patch });
  const updateFood = (patch: Partial<PackagedFoodInfo>) =>
    update({ packagedFood: { responsibleOperator: '', germanLabel: false, ...value.packagedFood, ...patch } });
  const updateCosmetic = (patch: Partial<CosmeticInfo>) =>
    update({ cosmetic: { inci: '', responsiblePerson: '', cpnpNotified: false, ...value.cosmetic, ...patch } });
  const updateTextile = (patch: Partial<TextileInfo>) => update({ textile: { fibres: [], ...value.textile, ...patch } });
  const updateHousehold = (patch: Partial<HouseholdInfo>) => update({ household: { ...value.household, ...patch } });

  const setVariant = (id: string, patch: Partial<ProductVariant>) =>
    update({ variants: value.variants.map((variant) => (variant.id === id ? { ...variant, ...patch } : variant)) });
  const addVariant = () =>
    update({
      variants: [...value.variants, { id: newVariantId(), label: '', priceCents: priceCents > 0 ? priceCents : 0, available: true, netQuantity: value.netQuantity }],
    });

  const food = value.packagedFood;
  const cosmetic = value.cosmetic;
  const textile = value.textile;
  const banned = cosmetic ? findBannedSubstances(cosmetic.inci) : [];
  const fibreTotal = (textile?.fibres ?? []).reduce((sum, share) => sum + share.percent, 0);

  return (
    <FormCard title={t('product.title', { kind: PRODUCT_KIND_LABELS[value.kind][locale] })} hint={t(`product.hint.${value.kind}`)}>
      <TextField label={t('product.brand')} value={value.brand ?? ''} onChangeText={(brand) => update({ brand: brand || undefined })} />

      <FormGroup title={t('product.variantsTitle')} hint={t('product.variantsHint')}>
        {value.variants.length ? (
          <TextField
            label={t('product.variantLabel')}
            value={value.variantLabel ?? ''}
            onChangeText={(variantLabel) => update({ variantLabel: variantLabel || undefined })}
            placeholder={t('product.variantLabelPlaceholder')}
          />
        ) : (
          <QuantityRow label={t('product.netQuantity')} value={value.netQuantity} onChange={(netQuantity) => update({ netQuantity })} />
        )}
        {!value.variants.length && formatBasePrice(priceCents, value.netQuantity, locale) ? (
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('product.basePrice', { price: formatBasePrice(priceCents, value.netQuantity, locale)! })}</Text>
        ) : null}

        {value.variants.map((variant) => (
          <View key={variant.id} style={[styles.variant, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}>
            <View style={formStyles.row}>
              <TextField label={t('product.variantName')} value={variant.label} onChangeText={(label) => setVariant(variant.id, { label })} placeholder="500 g" />
              <DecimalField
                label={t('product.variantPrice')}
                value={variant.priceCents ? variant.priceCents / 100 : undefined}
                onChange={(euros) => setVariant(variant.id, { priceCents: euros === undefined ? 0 : Math.round(euros * 100) })}
                placeholder="4,50"
              />
            </View>
            <QuantityRow label={t('product.netQuantity')} value={variant.netQuantity} onChange={(netQuantity) => setVariant(variant.id, { netQuantity })} />
            <View style={styles.variantFoot}>
              <Text style={[styles.small, styles.grow, { color: theme.colors.textMuted }]}>
                {formatBasePrice(variant.priceCents, variant.netQuantity, locale) ?? ''}
              </Text>
              <Chip label={t('options.available')} on={variant.available} onPress={() => setVariant(variant.id, { available: !variant.available })} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('product.removeVariant')}
                hitSlop={8}
                onPress={() => update({ variants: value.variants.filter((entry) => entry.id !== variant.id) })}>
                <Text style={[styles.body, { color: theme.colors.textMuted }]}>✕</Text>
              </Pressable>
            </View>
          </View>
        ))}
        {value.variants.length < MAX_VARIANTS ? <AppButton variant="ghost" label={t('product.addVariant')} onPress={addVariant} /> : null}
      </FormGroup>

      {value.kind === 'food' ? (
        <>
          <FormGroup title={t('product.ingredientLink')} hint={t('product.ingredientLinkHint')}>
            <ChipRow>
              {linked.map((key) => (
                <RemovableChip
                  key={key}
                  label={ingredientInfo(key).label[locale]}
                  removeLabel={t('food.remove', { item: ingredientInfo(key).label[locale] })}
                  onRemove={() => update({ ingredientKeys: linked.filter((entry) => entry !== key) })}
                />
              ))}
            </ChipRow>
            <TextField value={ingredientQuery} onChangeText={setIngredientQuery} placeholder={t('food.ingredientSearchPlaceholder')} />
            <ChipRow>
              {ingredientSuggestions.map((key) => (
                <Chip
                  key={key}
                  label={`+ ${ingredientInfo(key).label[locale]}`}
                  on={false}
                  onPress={() => {
                    setIngredientQuery('');
                    update({ ingredientKeys: [...linked, key] });
                  }}
                />
              ))}
            </ChipRow>
          </FormGroup>
          <TextField
            label={t('product.legalName')}
            value={food?.legalName ?? ''}
            onChangeText={(legalName) => updateFood({ legalName: legalName || undefined })}
            placeholder={t('product.legalNamePlaceholder')}
          />
          <FormGroup title={t('product.origin')}>
            <ChipRow radio>
              {Object.entries(ORIGIN_COUNTRIES).map(([code, label]) => (
                <Chip
                  key={code}
                  radio
                  label={label[locale]}
                  on={food?.countryOfOrigin === code}
                  onPress={() => updateFood({ countryOfOrigin: food?.countryOfOrigin === code ? undefined : code })}
                />
              ))}
            </ChipRow>
          </FormGroup>
          <TextField
            label={t('product.responsibleOperator')}
            value={food?.responsibleOperator ?? ''}
            onChangeText={(responsibleOperator) => updateFood({ responsibleOperator })}
            placeholder={t('product.responsibleOperatorPlaceholder')}
            multiline
          />
          <FormGroup title={t('product.nutritionTitle')} hint={t('product.nutritionHint')}>
            <CheckRow
              label={t('product.nutritionExempt')}
              checked={food?.nutrition === 'exempt'}
              onPress={() => updateFood({ nutrition: food?.nutrition === 'exempt' ? undefined : 'exempt' })}
            />
            {food?.nutrition !== 'exempt' ? (
              <View style={formStyles.row}>
                {NUTRITION_KEYS.map((key) => (
                  <DecimalField
                    key={key}
                    label={NUTRITION_LABELS[key][locale]}
                    value={food?.nutrition && food.nutrition !== 'exempt' ? food.nutrition[key] : undefined}
                    onChange={(amount) => {
                      const current = food?.nutrition && food.nutrition !== 'exempt' ? food.nutrition : EMPTY_NUTRITION;
                      updateFood({ nutrition: { ...current, [key]: amount ?? 0 } });
                    }}
                  />
                ))}
              </View>
            ) : null}
          </FormGroup>
          <View style={formStyles.row}>
            <DecimalField label={t('product.alcoholPercent')} value={food?.alcoholPercent} onChange={(alcoholPercent) => updateFood({ alcoholPercent })} />
          </View>
          <TextField
            label={t('product.preparation')}
            value={food?.preparationInstructions ?? ''}
            onChangeText={(preparationInstructions) => updateFood({ preparationInstructions: preparationInstructions || undefined })}
            multiline
          />
          <CheckRow strong label={t('product.germanLabel')} checked={Boolean(food?.germanLabel)} onPress={() => updateFood({ germanLabel: !food?.germanLabel })} />
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('product.germanLabelHint')}</Text>
        </>
      ) : null}

      {value.kind === 'cosmetic' ? (
        <>
          <TextField
            label={t('product.inci')}
            value={cosmetic?.inci ?? ''}
            onChangeText={(inci) => updateCosmetic({ inci })}
            placeholder="Aqua, Butyrospermum Parkii Butter, Glycerin…"
            multiline
          />
          {banned.length ? (
            <Text style={[styles.body, { color: theme.colors.error }]}>{t('product.bannedFound', { substances: banned.join(', ') })}</Text>
          ) : null}
          <TextField
            label={t('product.responsiblePerson')}
            value={cosmetic?.responsiblePerson ?? ''}
            onChangeText={(responsiblePerson) => updateCosmetic({ responsiblePerson })}
            placeholder={t('product.responsibleOperatorPlaceholder')}
            multiline
          />
          <CheckRow strong label={t('product.cpnpNotified')} checked={Boolean(cosmetic?.cpnpNotified)} onPress={() => updateCosmetic({ cpnpNotified: !cosmetic?.cpnpNotified })} />
          <View style={formStyles.row}>
            <NumberField
              label={t('product.periodAfterOpening')}
              value={cosmetic?.periodAfterOpeningMonths}
              onChange={(periodAfterOpeningMonths) => updateCosmetic({ periodAfterOpeningMonths })}
            />
          </View>
          <TextField
            label={t('product.precautions')}
            value={cosmetic?.precautions ?? ''}
            onChangeText={(precautions) => updateCosmetic({ precautions: precautions || undefined })}
            multiline
          />
        </>
      ) : null}

      {value.kind === 'textile' ? (
        <>
          <FormGroup title={t('product.composition')} hint={t('product.compositionTotal', { total: fibreTotal })}>
            {(textile?.fibres ?? []).map((share, index) => (
              <View key={`${share.fibre}-${index}`} style={styles.fibreRow}>
                <Text style={[styles.body, styles.grow, { color: theme.colors.text }]}>{FIBRE_LABELS[share.fibre][locale]}</Text>
                <View style={styles.percent}>
                  <NumberField
                    label="%"
                    value={share.percent || undefined}
                    onChange={(percent) =>
                      updateTextile({ fibres: (textile?.fibres ?? []).map((entry, at) => (at === index ? { ...entry, percent: percent ?? 0 } : entry)) })
                    }
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('food.remove', { item: FIBRE_LABELS[share.fibre][locale] })}
                  hitSlop={8}
                  onPress={() => updateTextile({ fibres: (textile?.fibres ?? []).filter((_, at) => at !== index) })}>
                  <Text style={[styles.body, { color: theme.colors.textMuted }]}>✕</Text>
                </Pressable>
              </View>
            ))}
            <ChipRow>
              {FIBRES.filter((fibre) => !(textile?.fibres ?? []).some((share) => share.fibre === fibre)).map((fibre: Fibre) => (
                <Chip
                  key={fibre}
                  label={`+ ${FIBRE_LABELS[fibre][locale]}`}
                  on={false}
                  onPress={() => {
                    const fibres = textile?.fibres ?? [];
                    updateTextile({ fibres: [...fibres, { fibre, percent: fibres.length ? 0 : 100 }] });
                  }}
                />
              ))}
            </ChipRow>
          </FormGroup>
          <View style={formStyles.row}>
            <DecimalField label={t('product.lengthM')} value={textile?.lengthM} onChange={(lengthM) => updateTextile({ lengthM })} placeholder="5,5" />
            <NumberField label={t('product.widthCm')} value={textile?.widthCm} onChange={(widthCm) => updateTextile({ widthCm })} />
          </View>
          <TextField label={t('product.care')} value={textile?.care ?? ''} onChangeText={(care) => updateTextile({ care: care || undefined })} />
        </>
      ) : null}

      {value.kind === 'household' ? (
        <>
          <TextField
            label={t('product.material')}
            value={value.household?.material ?? ''}
            onChangeText={(material) => updateHousehold({ material: material || undefined })}
          />
          <CheckRow
            label={t('product.foodContactSafe')}
            checked={Boolean(value.household?.foodContactSafe)}
            onPress={() => updateHousehold({ foodContactSafe: !value.household?.foodContactSafe })}
          />
        </>
      ) : null}

      {value.kind === 'food' ? (
        <FormGroup title={t('legalUi.withdrawalPolicy')} hint={t('legalUi.perishableHint')}>
          <CheckRow label={t('legalUi.perishable')} checked={Boolean(value.perishable)} onPress={() => update({ perishable: !value.perishable })} />
        </FormGroup>
      ) : null}

      <FormGroup title={t('product.minimumAge')} hint={t('product.minimumAgeHint')}>
        <ChipRow radio>
          {AGE_CHOICES.map((age) => (
            <Chip key={age ?? 'none'} radio label={age ? `${age}+` : t('product.noAgeLimit')} on={value.minimumAge === age} onPress={() => update({ minimumAge: age })} />
          ))}
        </ChipRow>
      </FormGroup>

      {issues.length ? (
        <View style={styles.issues}>
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('product.beforePublishing')}</Text>
          {issues.map((issue) => (
            <Text key={issue} style={[styles.small, { color: theme.colors.error }]}>
              • {t(`product.issue.${issue}`)}
            </Text>
          ))}
        </View>
      ) : null}
    </FormCard>
  );
}

function QuantityRow({ label, value, onChange }: { label: string; value?: NetQuantity; onChange: (next?: NetQuantity) => void }) {
  const locale = getI18nLocale();
  const unit: QuantityUnit = value?.unit ?? 'g';
  return (
    <View style={styles.quantity}>
      <View style={styles.amount}>
        <DecimalField label={label} value={value?.amount} onChange={(amount) => onChange(amount === undefined ? undefined : { amount, unit })} placeholder="500" />
      </View>
      <ChipRow radio>
        {QUANTITY_UNITS.map((option) => (
          <Chip
            key={option}
            radio
            label={QUANTITY_UNIT_LABELS[option][locale]}
            on={unit === option}
            onPress={() => onChange(value ? { ...value, unit: option } : { amount: 0, unit: option })}
          />
        ))}
      </ChipRow>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  variant: { borderWidth: 1, padding: 12, gap: 10 },
  variantFoot: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quantity: { gap: 8 },
  amount: { maxWidth: 200 },
  fibreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  percent: { width: 96 },
  issues: { gap: 4 },
});
