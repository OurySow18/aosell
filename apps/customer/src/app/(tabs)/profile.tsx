import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { SELLER_WEB_HOST, SELLER_WEB_URL } from '@/constants/site';
import { MaxContentWidth, palette } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { getI18nLocale } from '@/lib/i18n';
import { formatCompactNumber } from '@/lib/utils/format';
import { ALLERGEN_INFO } from '@aosell/core/culinary';
import { PostRepository } from '@/repositories/post-repository';
import { generatedDisplayName, isPlaceholderDisplayName } from '@/repositories/user-repository';
import { useAosell } from '@/providers/aosell-provider';
import type { OrderStatus, Post } from '@/types/domain';

type AppTheme = ReturnType<typeof useAppTheme>;
type ContentTab = 'all' | 'reels';
type SymbolName = ComponentProps<typeof SymbolView>['name'];

const GRID_GAP = 2;
const GRID_COLUMNS = 3;
const AVATAR_SIZE = 64;
const FINISHED_ORDER_STATUSES: OrderStatus[] = ['delivered', 'canceled', 'refunded'];

// One account can both order and sell: this screen is the personal account
// hub for everyone (orders, notifications, help, settings), and the store
// section only appears once the person has opened a store — otherwise it's
// an invitation to open one. No "buyer"/"seller" role label is shown.

export default function ProfileScreen() {
  const theme = useAppTheme();
  const { t } = useLocale();
  const { width } = useWindowDimensions();
  const { currentUser, userProfile, currentSellerProfile, listings, orders, dietaryPreferences } = useAosell();
  const [contentTab, setContentTab] = useState<ContentTab>('all');
  const [myPosts, setMyPosts] = useState<Post[]>([]);

  useEffect(() => {
    if (!currentSellerProfile) {
      setMyPosts([]);
      return;
    }
    return PostRepository.subscribeBySeller(currentSellerProfile.id, setMyPosts);
  }, [currentSellerProfile?.id]);

  function openSignIn() {
    router.push({ pathname: '/auth', params: { mode: 'signin', returnTo: '/profile' } });
  }

  if (!currentUser) {
    return (
      <AppScreen>
        <EmptyState title={t('profileScreen.noProfileTitle')} description={t('profileScreen.noProfileDescription')} />
        <AppButton fullWidth label={t('common.signIn')} onPress={openSignIn} />
      </AppScreen>
    );
  }

  if (!userProfile) {
    return (
      <AppScreen>
        <EmptyState title={t('profileScreen.loadingTitle')} description={t('profileScreen.loadingDescription')} />
        <Text style={[styles.loadingEmail, { color: theme.colors.textMuted }]}>{currentUser.email}</Text>
      </AppScreen>
    );
  }

  const visiblePosts = contentTab === 'reels' ? myPosts.filter((post) => post.mediaType === 'video') : myPosts;
  const myProducts = currentSellerProfile ? listings.filter((listing) => listing.sellerId === currentSellerProfile.id) : [];
  const activeOrderCount = orders.filter(
    (order) => order.buyerUserId === currentUser.id && !FINISHED_ORDER_STATUSES.includes(order.status)
  ).length;

  // No real name yet: show the anonymous "user-XXXXXX" name (even before an
  // older stored placeholder like "Buyer Member" has been migrated) next to
  // a prompt to add a real name.
  const hasPlaceholderName = isPlaceholderDisplayName(userProfile.displayName);
  const shownName = hasPlaceholderName ? generatedDisplayName(currentUser.id) : userProfile.displayName;

  // The store card is the one dark block on the page in light mode; in dark
  // mode the ink background would disappear, so it falls back to a surface.
  const shopColors = theme.dark
    ? { bg: theme.colors.surface, text: theme.colors.text, muted: theme.colors.textMuted }
    : { bg: palette.ink, text: '#FFFFFF', muted: '#C9CEDA' };

  const contentWidth = Math.min(width, MaxContentWidth) - 40;
  const tileSize = (contentWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

  function openPost(post: Post) {
    if (post.mediaType === 'video') {
      router.push({ pathname: '/reels', params: { postId: post.id } });
    } else {
      router.push(`/post/${post.id}`);
    }
  }

  return (
    <AppScreen>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/edit-profile')}
        style={({ pressed }) => [
          styles.identityCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.sheet, opacity: pressed ? 0.85 : 1 },
        ]}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.border, borderRadius: AVATAR_SIZE / 2 }]}>
          {userProfile.avatarUrl ? (
            <Image contentFit="cover" source={{ uri: userProfile.avatarUrl }} style={StyleSheet.absoluteFillObject} />
          ) : hasPlaceholderName ? (
            // "US" initials from "user-482913" would mean nothing — a plain
            // person glyph until there's a real name.
            <SymbolView tintColor={theme.colors.text} size={28} name={{ ios: 'person.fill', android: 'person', web: 'person' }} />
          ) : (
            <Text style={[styles.avatarInitials, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
              {shownName.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>
        <View style={styles.identityCopy}>
          <Text numberOfLines={1} style={[styles.displayName, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
            {shownName}
          </Text>
          <Text numberOfLines={1} style={[styles.email, { color: theme.colors.textMuted }]}>
            {currentUser.email}
          </Text>
          <Text style={[styles.editLink, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {hasPlaceholderName ? t('profileScreen.addYourName') : t('editProfile.title')}
          </Text>
        </View>
        <SymbolView tintColor={theme.colors.textMuted} size={18} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} />
      </Pressable>

      <View style={styles.shortcutGrid}>
        <Shortcut
          icon={{ ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' }}
          label={t('profileScreen.shortcutOrders')}
          detail={activeOrderCount ? t('profileScreen.activeOrders', { count: activeOrderCount }) : undefined}
          onPress={() => router.push('/orders')}
          theme={theme}
        />
        <Shortcut
          icon={{ ios: 'allergens', android: 'no_food', web: 'no_food' }}
          label={t('profileScreen.shortcutDietary')}
          detail={dietaryPreferences?.avoidAllergens.length ? dietaryPreferences.avoidAllergens.map((allergen) => ALLERGEN_INFO[allergen].label[getI18nLocale()]).join(', ') : undefined}
          onPress={() => router.push('/dietary-preferences')}
          theme={theme}
        />
        <Shortcut
          icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
          label={t('profileScreen.shortcutNotifications')}
          onPress={() => router.push('/notifications')}
          theme={theme}
        />
        <Shortcut
          icon={{ ios: 'questionmark.circle', android: 'help', web: 'help' }}
          label={t('profileScreen.shortcutSupport')}
          onPress={() => router.push('/support')}
          theme={theme}
        />
        <Shortcut
          icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
          label={t('profileScreen.shortcutSettings')}
          onPress={() => router.push('/settings')}
          theme={theme}
        />
      </View>

      {currentSellerProfile ? (
        <>
          <View style={[styles.shopCard, { backgroundColor: shopColors.bg, borderRadius: theme.radii.sheet, borderColor: theme.colors.border, borderWidth: theme.dark ? 1 : 0 }]}>
            <View style={styles.shopHeader}>
              <Text style={[styles.shopEyebrow, { color: theme.colors.accent, fontFamily: theme.typography.micro.fontFamily }]}>
                {t('profileScreen.shopEyebrow')}
              </Text>
              <Text numberOfLines={1} style={[styles.shopName, { color: shopColors.text, fontFamily: theme.typography.title.fontFamily }]}>
                {currentSellerProfile.brandName}
              </Text>
            </View>
            <View style={styles.statRow}>
              <StatBlock color={shopColors.text} label={t('profileScreen.followersStat')} labelColor={shopColors.muted} theme={theme} value={currentSellerProfile.followerCount ?? 0} />
              <StatBlock color={shopColors.text} label={t('profileScreen.productsStat')} labelColor={shopColors.muted} theme={theme} value={myProducts.length} />
              <StatBlock color={shopColors.text} label={t('profileScreen.postsStat')} labelColor={shopColors.muted} theme={theme} value={myPosts.length} />
            </View>
            <View style={styles.shopActions}>
              <Pressable
                onPress={() => router.push('/seller-center')}
                style={[styles.shopButton, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }]}>
                <Text style={[styles.shopButtonText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>
                  {t('profileScreen.openSellerSpace')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push(`/seller/${currentSellerProfile.id}`)}
                style={[styles.shopButton, styles.shopButtonOutline, { borderColor: shopColors.muted, borderRadius: theme.radii.md }]}>
                <Text style={[styles.shopButtonText, { color: shopColors.text, fontFamily: theme.typography.label.fontFamily }]}>
                  {t('profileScreen.viewMyShop')}
                </Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(SELLER_WEB_URL)}
              style={styles.sellerWebLink}>
              <Text style={[styles.sellerWebText, { color: shopColors.muted, fontFamily: theme.typography.body.fontFamily }]}>
                {t('profileScreen.sellerWebHint')}{' '}
                <Text style={{ color: theme.colors.accent, fontFamily: theme.typography.label.fontFamily }}>{SELLER_WEB_HOST}</Text>
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.sectionTitle, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
            {t('profileScreen.myPosts')}
          </Text>
          <View style={[styles.tabRow, { borderBottomColor: theme.colors.border }]}>
            <ProfileTab active={contentTab === 'all'} label={t('profileScreen.tabAll')} onPress={() => setContentTab('all')} theme={theme} />
            <ProfileTab active={contentTab === 'reels'} label={t('profileScreen.tabReels')} onPress={() => setContentTab('reels')} theme={theme} />
          </View>
        </>
      ) : (
        <View style={[styles.openShopCard, { backgroundColor: theme.colors.accentTint, borderColor: theme.colors.accentTintBorder, borderRadius: theme.radii.sheet }]}>
          <Text style={[styles.openShopTitle, { color: theme.colors.text, fontFamily: theme.typography.title.fontFamily }]}>
            {t('profileScreen.openShopTitle')}
          </Text>
          <Text style={[styles.openShopBody, { color: theme.colors.text }]}>{t('profileScreen.openShopDescription')}</Text>
          <AppButton fullWidth label={t('profileScreen.openShopCta')} onPress={() => router.push('/seller-onboarding')} />
        </View>
      )}

      {!currentSellerProfile ? null : visiblePosts.length ? (
        <View style={styles.grid}>
          {visiblePosts.map((post, index) => (
            <PostGridTile
              key={post.id}
              onPress={() => openPost(post)}
              post={post}
              size={tileSize}
              style={{
                marginRight: (index + 1) % GRID_COLUMNS === 0 ? 0 : GRID_GAP,
                marginBottom: GRID_GAP,
              }}
              theme={theme}
            />
          ))}
        </View>
      ) : (
        <View style={styles.emptyGrid}>
          <EmptyState
            description={t(contentTab === 'reels' ? 'profileScreen.noReelsDescription' : 'profileScreen.noPostsDescription')}
            title={t(contentTab === 'reels' ? 'profileScreen.noReelsTitle' : 'profileScreen.noPostsTitle')}
          />
          <AppButton fullWidth label={t('common.createPost')} onPress={() => router.push('/post/create')} />
        </View>
      )}
    </AppScreen>
  );
}

function StatBlock({
  color,
  label,
  labelColor,
  theme,
  value,
}: {
  color: string;
  label: string;
  labelColor: string;
  theme: AppTheme;
  value: number;
}) {
  return (
    <View style={styles.statBlock}>
      <Text style={[styles.statValue, { color, fontFamily: theme.typography.heading.fontFamily }]}>{formatCompactNumber(value)}</Text>
      <Text numberOfLines={1} style={[styles.statLabel, { color: labelColor }]}>
        {label}
      </Text>
    </View>
  );
}

function Shortcut({
  detail,
  icon,
  label,
  onPress,
  theme,
}: {
  detail?: string;
  icon: SymbolName;
  label: string;
  onPress: () => void;
  theme: AppTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.shortcut,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.xl, opacity: pressed ? 0.85 : 1 },
      ]}>
      <SymbolView tintColor={theme.colors.text} size={22} name={icon} />
      <Text numberOfLines={1} style={[styles.shortcutLabel, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
        {label}
      </Text>
      {detail ? (
        <Text numberOfLines={1} style={[styles.shortcutDetail, { color: theme.colors.warning }]}>
          {detail}
        </Text>
      ) : null}
    </Pressable>
  );
}

function ProfileTab({ active, label, onPress, theme }: { active: boolean; label: string; onPress: () => void; theme: AppTheme }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && { borderBottomColor: theme.colors.text }]}>
      <Text
        style={[
          styles.tabLabel,
          { color: active ? theme.colors.text : theme.colors.textMuted, fontFamily: active ? theme.typography.label.fontFamily : theme.typography.body.fontFamily },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

function PostGridTile({
  onPress,
  post,
  size,
  style,
  theme,
}: {
  onPress: () => void;
  post: Post;
  size: number;
  style: { marginRight: number; marginBottom: number };
  theme: AppTheme;
}) {
  return (
    <Pressable onPress={onPress} style={[{ width: size, height: size, overflow: 'hidden' }, style]}>
      {post.mediaType === 'image' && post.mediaUrl ? (
        <Image contentFit="cover" source={{ uri: post.mediaUrl }} style={StyleSheet.absoluteFillObject} />
      ) : post.mediaType === 'video' ? (
        <View style={[StyleSheet.absoluteFillObject, styles.videoTile, { backgroundColor: theme.colors.accentTint }]}>
          <SymbolView tintColor={theme.colors.text} size={22} name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} />
        </View>
      ) : (
        // Fixed ink background regardless of theme, matching post-media.tsx's
        // text-post card — theme.colors.text flips to near-white in dark
        // mode, which would leave this white caption unreadable against it.
        <View style={[StyleSheet.absoluteFillObject, styles.textTile, { backgroundColor: palette.ink }]}>
          <Text numberOfLines={5} style={styles.textTileCaption}>
            {post.caption}
          </Text>
        </View>
      )}
      {post.likeCount > 0 ? (
        <View pointerEvents="none" style={styles.tileLikeBadge}>
          <SymbolView name={{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }} size={11} tintColor="#FFFFFF" />
          <Text style={styles.tileLikeCount}>{post.likeCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identityCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: 1 },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
  avatarInitials: { fontSize: 20, lineHeight: 26 },
  identityCopy: { flex: 1, minWidth: 0, gap: 2 },
  displayName: { fontSize: 18, lineHeight: 24 },
  email: { fontSize: 13, lineHeight: 18 },
  editLink: { fontSize: 13, lineHeight: 18, marginTop: 4, textDecorationLine: 'underline' },

  shortcutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shortcut: { flexBasis: '45%', flexGrow: 1, minHeight: 92, padding: 14, gap: 6, borderWidth: 1 },
  shortcutLabel: { fontSize: 15, lineHeight: 20 },
  shortcutDetail: { fontSize: 12, lineHeight: 16, fontWeight: '600', marginTop: -2 },

  shopCard: { padding: 18, gap: 16 },
  shopHeader: { gap: 2 },
  shopEyebrow: { fontSize: 11, lineHeight: 14, textTransform: 'uppercase', letterSpacing: 0.6 },
  shopName: { fontSize: 20, lineHeight: 26 },
  shopActions: { flexDirection: 'row', gap: 10 },
  sellerWebLink: { paddingTop: 2, alignItems: 'center' },
  sellerWebText: { fontSize: 13, textAlign: 'center' },
  shopButton: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  shopButtonOutline: { borderWidth: 1.5 },
  shopButtonText: { fontSize: 14, lineHeight: 18, textAlign: 'center' },

  openShopCard: { padding: 18, gap: 10, borderWidth: 1 },
  openShopTitle: { fontSize: 20, lineHeight: 26 },
  openShopBody: { fontSize: 14, lineHeight: 20, marginBottom: 4 },

  sectionTitle: { fontSize: 17, lineHeight: 22, marginBottom: -12 },

  statRow: { flexDirection: 'row', width: '100%' },
  statBlock: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 18, lineHeight: 23 },
  statLabel: { fontSize: 11, lineHeight: 14 },

  tabRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabLabel: { fontSize: 14, lineHeight: 18 },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  videoTile: { alignItems: 'center', justifyContent: 'center' },
  textTile: { padding: 8, justifyContent: 'center' },
  textTileCaption: { color: '#FFFFFF', fontSize: 11, lineHeight: 14 },
  tileLikeBadge: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 3 },
  tileLikeCount: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  emptyGrid: { gap: 12 },

  loadingEmail: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
});
