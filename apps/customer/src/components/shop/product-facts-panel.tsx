import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  NUTRITION_KEYS,
  NUTRITION_LABELS,
  formatBasePrice,
  formatNetQuantity,
  originCountryName,
  productFactLines,
  type ProductDetails,
  type ProductVariant,
} from '@aosell/core/product';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils/format';

/** Variant choice on the product page: label, price and unit price. */
export function VariantPicker({
  details,
  selectedId,
  onSelect,
}: {
  details: ProductDetails;
  selectedId?: string;
  onSelect: (variant: ProductVariant) => void;
}) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  return (
    <View style={styles.block}>
      <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{details.variantLabel || t('product.chooseVariant')}</Text>
      <View accessibilityRole="radiogroup" style={styles.variants}>
        {details.variants.map((variant) => {
          const on = variant.id === selectedId;
          const unitPrice = formatBasePrice(variant.priceCents, variant.netQuantity, locale);
          return (
            <Pressable
              key={variant.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled: !variant.available }}
              disabled={!variant.available}
              onPress={() => onSelect(variant)}
              style={[
                styles.variant,
                {
                  borderRadius: theme.radii.md,
                  borderColor: on ? theme.colors.text : theme.colors.border,
                  borderWidth: on ? 2 : 1,
                  backgroundColor: on ? theme.colors.accentTint : theme.colors.surface,
                  opacity: variant.available ? 1 : theme.motion.disabledOpacity,
                },
              ]}>
              <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{variant.label}</Text>
              <Text style={[styles.body, { color: theme.colors.text }]}>{formatMoney({ amountCents: variant.priceCents, currency: 'EUR' })}</Text>
              {unitPrice ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{unitPrice}</Text> : null}
              {!variant.available ? <Text style={[styles.small, { color: theme.colors.error }]}>{t('options.soldOut')}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Product facts required before purchase; ingredients and allergens come from FoodFactsPanel. */
export function ProductFactsPanel({ details, variant }: { details: ProductDetails; variant?: ProductVariant }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const locale = getI18nLocale();
  const [showNutrition, setShowNutrition] = useState(false);
  const lines = productFactLines(details, locale, (code) => originCountryName(code, locale));
  const nutrition = details.packagedFood?.nutrition;

  return (
    <View style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, borderRadius: theme.radii.lg }]}>
      <Text style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>{t('product.factsTitle')}</Text>
      {details.minimumAge ? (
        <View style={[styles.badge, { backgroundColor: theme.colors.errorTint, borderRadius: theme.radii.pill }]}>
          <Text style={[styles.small, { color: theme.colors.error, fontFamily: theme.typography.label.fontFamily }]}>{t('product.ageBadge', { age: details.minimumAge })}</Text>
        </View>
      ) : null}
      {variant?.netQuantity?.amount ? (
        <Fact label={t('product.netQuantity')} value={formatNetQuantity(variant.netQuantity, locale)} />
      ) : null}
      {lines.map((line, index) => (
        <Fact key={index} label={line.label} value={line.value} />
      ))}
      {nutrition && nutrition !== 'exempt' ? (
        <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showNutrition }} onPress={() => setShowNutrition((open) => !open)}>
            <Text style={[styles.link, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
              {t('product.nutritionPer100')} {showNutrition ? '▴' : '▾'}
            </Text>
          </Pressable>
          {showNutrition
            ? NUTRITION_KEYS.map((key) => (
                <View key={key} style={[styles.nutritionRow, { borderBottomColor: theme.colors.surfaceMuted }]}>
                  <Text style={[styles.small, styles.grow, { color: theme.colors.textMuted }]}>{NUTRITION_LABELS[key][locale]}</Text>
                  <Text style={[styles.small, { color: theme.colors.text }]}>{new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(nutrition[key])}</Text>
                </View>
              ))
            : null}
        </>
      ) : null}
      {details.kind === 'food' ? <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('product.bestBeforeNote')}</Text> : null}
    </View>
  );
}

function Fact({ label, value }: { label?: string; value: string }) {
  const theme = useAppTheme();
  return (
    <Text style={[styles.body, { color: theme.colors.text }]}>
      {label ? <Text style={{ color: theme.colors.textMuted }}>{`${label}: `}</Text> : null}
      {value}
    </Text>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  panel: { borderWidth: 1, padding: 16, gap: 8 },
  title: { fontSize: 15, lineHeight: 20 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  grow: { flex: 1 },
  link: { fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3 },
  variants: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variant: { minWidth: 110, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  nutritionRow: { flexDirection: 'row', gap: 8, paddingVertical: 4, borderBottomWidth: 1 },
});
