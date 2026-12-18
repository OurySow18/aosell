import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PRODUCT_KIND_LABELS, formatBasePrice, fromPriceCents, productKindForCategory, validateProductDetails, type ProductKind } from '@aosell/core/product';
import { localize } from '@aosell/core/culinary';
import { SellerWorkspaceRepository, type SellerListing } from '@aosell/core/repositories/seller-workspace-repository';
import { canListingGoLive, isLowStock, isOutOfStock } from '@aosell/core/seller-orders';
import { sellerCategoryLabel } from '@aosell/core/seller-types';

import { useSellerWorkspace } from '../context';
import { Badge, Button, Card, Chip, Icon, Muted, Title, Toggle, fonts, useIsWide, type Tone } from '../ui';
import { KeyboardAvoider, keyboardScrollProps } from '@aosell/core/keyboard';

type Filter = 'all' | 'offline' | 'outOfStock' | 'lowStock' | 'incomplete';
type KindFilter = 'all' | ProductKind;

function labelState(listing: SellerListing): { key: 'banned' | 'incomplete' | 'compliant'; tone: Tone } {
  if (listing.type === 'product' && listing.product && validateProductDetails(listing.product).includes('bannedSubstance')) return { key: 'banned', tone: 'error' };
  if (!canListingGoLive(listing)) return { key: 'incomplete', tone: 'warning' };
  return { key: 'compliant', tone: 'success' };
}

export function CatalogueScreen() {
  const { seller, isPublic, listings, listingsLoaded, t, theme, locale, links } = useSellerWorkspace();
  const wide = useIsWide();
  const isShop = seller.type === 'shop';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [kind, setKind] = useState<KindFilter>('all');

  const filters: Filter[] = isShop ? ['all', 'offline', 'outOfStock', 'lowStock', 'incomplete'] : ['all', 'offline', 'outOfStock', 'incomplete'];
  const matches = (listing: SellerListing, which: Filter) => {
    if (which === 'offline') return listing.status !== 'active';
    if (which === 'outOfStock') return isOutOfStock(listing);
    if (which === 'lowStock') return isLowStock(listing);
    if (which === 'incomplete') return labelState(listing).key !== 'compliant';
    return true;
  };
  const kinds = useMemo(() => {
    if (!isShop) return [];
    const present = new Set(listings.map((listing) => productKindForCategory(listing.categories[0])));
    return (['food', 'cosmetic', 'textile', 'household'] as ProductKind[]).filter((entry) => present.has(entry));
  }, [isShop, listings]);

  const query = search.trim().toLowerCase();
  const visible = listings.filter(
    (listing) =>
      matches(listing, filter) &&
      (kind === 'all' || productKindForCategory(listing.categories[0]) === kind) &&
      (!query || listing.title.toLowerCase().includes(query))
  );

  // Restaurants and cooks read their menu by section; shops get one list.
  const sections = useMemo(() => {
    if (isShop) return [{ key: 'all', title: '', items: visible }];
    const groups = new Map<string, SellerListing[]>();
    for (const listing of visible) {
      const key = listing.categories[0] ?? '';
      groups.set(key, [...(groups.get(key) ?? []), listing]);
    }
    return [...groups.entries()].map(([key, items]) => ({ key, title: key ? sellerCategoryLabel(key, locale) : '', items }));
  }, [isShop, visible, locale]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, wide && styles.headerWide]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Muted>{seller.brandName}</Muted>
          <Title>{t(isShop ? 'catalogue.catalogueTitle' : 'catalogue.menuTitle')}</Title>
        </View>
        {links.createListing ? <Button label={t('catalogue.create')} onPress={links.createListing} /> : null}
      </View>

      <View style={[styles.tools, wide && styles.toolsWide]}>
        <View style={[styles.search, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Icon name="search" size={18} color={theme.colors.textMuted} />
          <TextInput
            accessibilityLabel={t('catalogue.search')}
            onChangeText={setSearch}
            placeholder={t('catalogue.search')}
            placeholderTextColor={theme.colors.textMuted}
            style={[styles.searchInput, { color: theme.colors.text }]}
            value={search}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {filters.map((entry) => (
            <Chip
              key={entry}
              label={t(`catalogue.filter.${entry}`)}
              count={entry === 'all' ? undefined : listings.filter((listing) => matches(listing, entry)).length}
              selected={filter === entry}
              onPress={() => setFilter(entry)}
            />
          ))}
          {kinds.length > 1
            ? (['all', ...kinds] as KindFilter[]).map((entry) => (
                <Chip
                  key={`kind-${entry}`}
                  label={entry === 'all' ? `${t('catalogue.columns.category')} : ${t('catalogue.filter.all')}` : localize(PRODUCT_KIND_LABELS[entry], locale)}
                  selected={kind === entry}
                  onPress={() => setKind(entry)}
                />
              ))
            : null}
        </ScrollView>
      </View>

      <KeyboardAvoider>
      <ScrollView {...keyboardScrollProps} contentContainerStyle={[styles.list, wide && styles.listWide]}>
        {!isPublic ? (
          <View style={[styles.notice, { backgroundColor: theme.colors.surfaceMuted }]}>
            <Icon name="lock" size={18} color={theme.colors.textMuted} />
            <Muted style={{ flex: 1 }}>{t('catalogue.lockedHint')}</Muted>
          </View>
        ) : null}
        {!links.editListing ? <Muted>{t('catalogue.editInApp')}</Muted> : null}
        {listingsLoaded && !listings.length ? <Muted style={styles.empty}>{t('catalogue.empty')}</Muted> : null}
        {listings.length && !visible.length ? <Muted style={styles.empty}>{t('catalogue.noResults')}</Muted> : null}

        {wide && visible.length ? <TableHeader isShop={isShop} /> : null}
        {sections.map((section) => (
          <View key={section.key} style={styles.section}>
            {section.title ? <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>{section.title}</Text> : null}
            <Card style={styles.rows}>
              {section.items.map((listing, index) => (
                <ListingRow key={listing.id} listing={listing} wide={wide} isShop={isShop} last={index === section.items.length - 1} />
              ))}
            </Card>
          </View>
        ))}
      </ScrollView>
      </KeyboardAvoider>
    </View>
  );
}

function TableHeader({ isShop }: { isShop: boolean }) {
  const { t, theme } = useSellerWorkspace();
  const style = [styles.th, { color: theme.colors.textMuted }];
  return (
    <View style={[styles.tr, styles.thead]}>
      <Text style={[style, { flex: 3 }]}>{t('catalogue.columns.item')}</Text>
      <Text style={[style, styles.num]}>{t('catalogue.columns.price')}</Text>
      {isShop ? <Text style={[style, styles.num]}>{t('catalogue.columns.base')}</Text> : null}
      <Text style={[style, styles.num]}>{t('catalogue.columns.stock')}</Text>
      <Text style={[style, styles.labelCol]}>{t('catalogue.columns.label')}</Text>
      <Text style={[style, styles.toggleCol]}>{t('catalogue.columns.online')}</Text>
    </View>
  );
}

function ListingRow({ listing, wide, isShop, last }: { listing: SellerListing; wide: boolean; isShop: boolean; last: boolean }) {
  const { isPublic, t, theme, money, locale, links } = useSellerWorkspace();
  const [notice, setNotice] = useState<string | null>(null);
  const [editingStock, setEditingStock] = useState(false);
  const label = labelState(listing);
  const online = listing.status === 'active';
  const variants = listing.product?.variants ?? [];
  const priceCents = fromPriceCents(listing.price.amountCents, variants);
  const price = variants.length > 1 ? t('catalogue.priceFrom', { price: money(priceCents) }) : money(priceCents);
  const quantity = variants.length ? variants[0]?.netQuantity : listing.product?.netQuantity;
  const base = isShop ? formatBasePrice(priceCents, quantity, locale) : undefined;
  const stockText = listing.inventory.isUnlimited
    ? t('catalogue.unlimited')
    : isOutOfStock(listing)
      ? t('catalogue.outOfStock')
      : wide
        ? String(listing.inventory.quantity ?? 0)
        : t('catalogue.inStock', { count: listing.inventory.quantity ?? 0 });
  const stockColor = isOutOfStock(listing) ? theme.colors.error : isLowStock(listing) ? theme.colors.warning : theme.colors.text;

  async function toggle(next: boolean) {
    setNotice(null);
    if (next && !isPublic) return setNotice(t('catalogue.lockedHint'));
    if (next && label.key !== 'compliant') return setNotice(t('catalogue.cannotGoLive'));
    try {
      await SellerWorkspaceRepository.setListingAvailable(listing, next, isPublic);
    } catch {
      setNotice(t('action.failed'));
    }
  }

  const thumb = listing.imageUrl ? (
    <Image source={{ uri: listing.imageUrl }} style={styles.thumb} accessibilityIgnoresInvertColors />
  ) : (
    <View style={[styles.thumb, { backgroundColor: theme.colors.accentTint }]} />
  );
  const titleBlock = (
    <Pressable
      accessibilityRole={links.editListing ? 'link' : undefined}
      disabled={!links.editListing}
      onPress={() => links.editListing?.(listing.id)}
      style={styles.titleBlock}>
      {thumb}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
          {listing.title}
        </Text>
        {!wide ? (
          <Muted>
            {price}
            {base ? ` · ${base}` : ''}
          </Muted>
        ) : listing.categories[0] ? (
          <Muted>{sellerCategoryLabel(listing.categories[0], locale)}</Muted>
        ) : null}
        {listing.shortCode ? (
          <Text selectable style={[styles.code, { color: theme.colors.textMuted }]}>
            {t('catalogue.code', { code: listing.shortCode })}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
  const stockButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t('catalogue.stockTitle', { title: listing.title })} onPress={() => setEditingStock((open) => !open)}>
      <Text style={[styles.stock, { color: stockColor }]}>{stockText}</Text>
    </Pressable>
  );
  const toggleControl = <Toggle value={online} onChange={(next) => void toggle(next)} label={t('catalogue.toggleLabel', { title: listing.title })} />;

  return (
    <View style={[styles.rowWrap, !last && { borderBottomWidth: 1, borderBottomColor: theme.colors.surfaceMuted }]}>
      {wide ? (
        <View style={styles.tr}>
          <View style={{ flex: 3 }}>{titleBlock}</View>
          <Text style={[styles.cell, styles.num, { color: theme.colors.text }]}>{price}</Text>
          {isShop ? <Text style={[styles.cell, styles.num, { color: theme.colors.textMuted }]}>{base ?? '—'}</Text> : null}
          <View style={styles.num}>{stockButton}</View>
          <View style={styles.labelCol}>
            <Badge label={t(`catalogue.${label.key}`)} tone={label.tone} />
          </View>
          <View style={styles.toggleCol}>{toggleControl}</View>
        </View>
      ) : (
        <View style={styles.mobileRow}>
          {titleBlock}
          <View style={styles.mobileMeta}>
            {label.key !== 'compliant' ? <Badge label={t(`catalogue.${label.key}`)} tone={label.tone} /> : null}
            {stockButton}
            <View style={{ flex: 1 }} />
            {toggleControl}
          </View>
        </View>
      )}
      {notice ? <Text style={[styles.notice2, { color: theme.colors.warning }]}>{notice}</Text> : null}
      {editingStock ? <StockEditor listing={listing} onDone={() => setEditingStock(false)} /> : null}
    </View>
  );
}

function StockEditor({ listing, onDone }: { listing: SellerListing; onDone: () => void }) {
  const { t, theme } = useSellerWorkspace();
  const [unlimited, setUnlimited] = useState(listing.inventory.isUnlimited);
  const [value, setValue] = useState(String(listing.inventory.quantity ?? 0));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const parsed = Number.parseInt(value, 10);
  const valid = unlimited || (Number.isFinite(parsed) && parsed >= 0);

  async function save() {
    setBusy(true);
    setFailed(false);
    try {
      await SellerWorkspaceRepository.setStock(listing.id, unlimited ? null : parsed);
      onDone();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.stockEditor, { backgroundColor: theme.colors.surfaceMuted }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>{t('catalogue.stockTitle', { title: listing.title })}</Text>
      <View style={styles.stockRow}>
        <TextInput
          accessibilityLabel={t('catalogue.stock')}
          editable={!unlimited}
          inputMode="numeric"
          keyboardType="number-pad"
          onChangeText={(text) => setValue(text.replace(/[^0-9]/g, ''))}
          style={[styles.stockInput, { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.surface, opacity: unlimited ? 0.5 : 1 }]}
          value={value}
        />
        <Toggle value={unlimited} onChange={setUnlimited} label={t('catalogue.stockUnlimited')} />
        <Muted>{t('catalogue.stockUnlimited')}</Muted>
      </View>
      {failed ? <Text style={[styles.notice2, { color: theme.colors.error }]}>{t('action.failed')}</Text> : null}
      <View style={styles.stockRow}>
        <Button label={t('catalogue.cancel')} variant="secondary" onPress={onDone} flex={1} />
        <Button label={t('catalogue.save')} onPress={() => void save()} disabled={!valid} busy={busy} flex={1} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  headerWide: { paddingHorizontal: 28, paddingTop: 24 },
  tools: { gap: 10, paddingHorizontal: 20, paddingBottom: 10 },
  toolsWide: { paddingHorizontal: 28 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 15, paddingVertical: 10 },
  chips: { gap: 8 },
  list: { gap: 14, paddingHorizontal: 20, paddingBottom: 40 },
  listWide: { paddingHorizontal: 28 },
  notice: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: 12 },
  empty: { textAlign: 'center', paddingVertical: 24 },
  section: { gap: 6 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, textTransform: 'uppercase', letterSpacing: 0.4 },
  rows: { paddingVertical: 0 },
  rowWrap: { paddingVertical: 10, gap: 8 },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thead: { paddingHorizontal: 15 },
  th: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  cell: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  num: { flex: 1, textAlign: 'right', alignItems: 'flex-end' },
  labelCol: { width: 150 },
  toggleCol: { width: 70, alignItems: 'flex-end', textAlign: 'right' },
  titleBlock: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  thumb: { width: 44, height: 44, borderRadius: 10 },
  title: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20 },
  code: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
  stock: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, textDecorationLine: 'underline', paddingVertical: 8 },
  mobileRow: { gap: 6 },
  mobileMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notice2: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  stockEditor: { borderRadius: 12, padding: 12, gap: 10 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stockInput: { width: 96, minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontFamily: fonts.semi, fontSize: 16 },
});
