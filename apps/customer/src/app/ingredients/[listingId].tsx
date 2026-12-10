import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { buildShopBaskets, dishIngredients, type BasketIngredient, type BasketLine } from '@aosell/core/ingredient-basket';
import { ingredientInfo } from '@aosell/core/culinary';
import { variantAsSelectedOption } from '@aosell/core/product';
import { CheckRow, Chip, ChipRow, FormCard } from '@/components/food/form-controls';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionTitle } from '@/components/ui/section-title';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getI18nLocale } from '@/lib/i18n';
import { isSellerPublic } from '@/lib/seller-types';
import { formatMoney } from '@/lib/utils/format';
import { useAosell } from '@/providers/aosell-provider';
import { useDialog } from '@/providers/dialog-provider';

const euros = (amountCents: number) => formatMoney({ amountCents, currency: 'EUR' });

/**
 * The ingredients of a dish, as products of one African shop at a time
 * (one shop per order). Shops with the most ingredients come first;
 * ingredients a shop doesn't have, or has sold out, show as unavailable.
 */
export default function DishIngredientsScreen() {
  const params = useLocalSearchParams<{ listingId?: string | string[] }>();
  const listingId = Array.isArray(params.listingId) ? params.listingId[0] : params.listingId ?? '';
  const theme = useAppTheme();
  const { t } = useLocale();
  const dialog = useDialog();
  const locale = getI18nLocale();
  const { getListingById, sellers, listings, addManyToCart } = useAosell();
  const [chosenShopId, setChosenShopId] = useState<string>();
  // Lines the buyer unticked, as "sellerId:index".
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);

  const dish = getListingById(listingId);
  const ingredients = dishIngredients(dish?.food);
  const shops = sellers.filter((seller) => seller.type === 'shop' && isSellerPublic(seller));
  const baskets = buildShopBaskets(ingredients, shops.map((shop) => shop.id), listings);
  const basket = baskets.find((entry) => entry.sellerId === chosenShopId) ?? baskets[0];
  const shopName = (sellerId: string) => shops.find((shop) => shop.id === sellerId)?.brandName ?? '';

  if (!dish || !ingredients.length) {
    return (
      <AppScreen>
        <EmptyState title={t('ingredients.noIngredientsTitle')} description={t('ingredients.noIngredientsDescription')} />
      </AppScreen>
    );
  }
  if (!basket) {
    return (
      <AppScreen>
        <SectionTitle eyebrow={t('ingredients.eyebrow')} title={dish.title} />
        <EmptyState title={t('ingredients.noShopsTitle')} description={t('ingredients.noShopsDescription')} />
      </AppScreen>
    );
  }

  const lineKey = (index: number) => `${basket.sellerId}:${index}`;
  const selected = basket.lines.filter((line, index) => line.state === 'available' && !excluded.has(lineKey(index)));
  const selectedTotal = selected.reduce((sum, line) => sum + (line.unitPriceCents ?? 0), 0);

  function toggleLine(index: number) {
    setExcluded((current) => {
      const next = new Set(current);
      if (next.has(lineKey(index))) next.delete(lineKey(index));
      else next.add(lineKey(index));
      return next;
    });
  }

  async function handleAdd(forceReplace = false) {
    setIsAdding(true);
    const result = await addManyToCart(
      selected.map((line) => ({
        listingId: line.listing!.id,
        selectedOptions:
          line.variant && line.listing?.product
            ? [variantAsSelectedOption(line.variant, line.listing.price.amountCents, line.listing.product.variantLabel || t('product.chooseVariant'))]
            : [],
      })),
      forceReplace
    );
    setIsAdding(false);
    if (result.requiresAuth) {
      router.push({ pathname: '/auth', params: { mode: 'signup', role: 'buyer', returnTo: `/ingredients/${listingId}` } });
      return;
    }
    if (result.requiresReplace) {
      dialog.show(t('listingDetail.replaceCartTitle'), t('listingDetail.replaceCartDescription'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.replace'), style: 'destructive', onPress: () => void handleAdd(true) },
      ]);
      return;
    }
    if (result.ok) router.push('/cart');
  }

  const ingredientLabel = (ingredient: BasketIngredient) => (ingredient.key ? ingredientInfo(ingredient.key).label[locale] : ingredient.label);

  return (
    <AppScreen>
      <SectionTitle eyebrow={t('ingredients.eyebrow')} title={dish.title} description={t('ingredients.description', { count: ingredients.length })} />

      <FormCard title={t('ingredients.shopsTitle')} hint={t('ingredients.shopsHint')}>
        <ChipRow radio>
          {baskets.map((entry) => (
            <Chip
              key={entry.sellerId}
              radio
              label={shopName(entry.sellerId)}
              note={t('ingredients.coverage', { available: entry.availableCount, total: ingredients.length })}
              on={entry.sellerId === basket.sellerId}
              onPress={() => setChosenShopId(entry.sellerId)}
            />
          ))}
        </ChipRow>
      </FormCard>

      <FormCard
        title={t('ingredients.basketTitle', { shop: shopName(basket.sellerId) })}
        hint={t('ingredients.coverageLong', { available: basket.availableCount, total: ingredients.length })}>
        {basket.lines.map((line, index) => (
          <IngredientRow
            key={lineKey(index)}
            label={ingredientLabel(line.ingredient)}
            line={line}
            checked={line.state === 'available' && !excluded.has(lineKey(index))}
            onToggle={() => toggleLine(index)}
          />
        ))}
        <Pressable accessibilityRole="link" onPress={() => router.push(`/seller/${basket.sellerId}`)}>
          <Text style={[styles.link, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('ingredients.openShop')}</Text>
        </Pressable>
      </FormCard>

      <Text style={[styles.small, { color: theme.colors.textMuted }]}>{t('ingredients.quantityNote')}</Text>
      <AppButton
        fullWidth
        disabled={!selected.length || isAdding}
        loading={isAdding}
        label={selected.length ? t('ingredients.addToCart', { count: selected.length, total: euros(selectedTotal) }) : t('ingredients.nothingSelected')}
        onPress={() => void handleAdd()}
      />
    </AppScreen>
  );
}

function IngredientRow({ label, line, checked, onToggle }: { label: string; line: BasketLine; checked: boolean; onToggle: () => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();

  if (line.state !== 'available') {
    return (
      <View style={[styles.row, { opacity: theme.motion.disabledOpacity }]}>
        <View style={[styles.box, { borderColor: theme.colors.border }]} />
        <View style={styles.copy}>
          <Text style={[styles.body, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{label}</Text>
          <Text style={[styles.small, { color: theme.colors.textMuted }]}>{line.state === 'soldOut' ? line.listing?.title : t('ingredients.notStocked')}</Text>
        </View>
        <Text style={[styles.badge, { color: theme.colors.error, borderColor: theme.colors.error, borderRadius: theme.radii.pill }]}>
          {t(line.state === 'soldOut' ? 'ingredients.soldOut' : 'ingredients.unavailable')}
        </Text>
      </View>
    );
  }

  const product = [line.listing?.title, line.variant?.label].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <CheckRow strong label={label} checked={checked} onPress={onToggle} />
        <Text style={[styles.small, styles.indent, { color: theme.colors.textMuted }]}>{product}</Text>
      </View>
      <Text style={[styles.body, { color: theme.colors.text }]}>{euros(line.unitPriceCents ?? 0)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1, gap: 2 },
  indent: { marginLeft: 32 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 17 },
  link: { fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' },
  badge: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
});
