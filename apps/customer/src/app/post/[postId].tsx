import { CaptionText } from '@/components/feed/caption-text';
import { useIsFocused } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CommentsSheet } from '@/components/feed/comments-sheet';
import { PostMedia } from '@/components/feed/post-media';
import { AppButton } from '@/components/ui/app-button';
import { AppScreen } from '@/components/ui/app-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { sharePost } from '@/lib/posts';
import { useAosell } from '@/providers/aosell-provider';
import { useDialog } from '@/providers/dialog-provider';

export default function PostDetailScreen() {
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = Array.isArray(params.postId) ? params.postId[0] : params.postId ?? '';
  const theme = useAppTheme();
  const { t } = useLocale();
  const dialog = useDialog();
  const { currentSellerProfile, getPostById, getSellerById, deletePost } = useAosell();
  const post = getPostById(postId);
  const [showComments, setShowComments] = useState(false);
  const isFocused = useIsFocused();

  if (!post) {
    return (
      <AppScreen>
        <EmptyState title={t('postDetail.notFoundTitle')} description={t('postDetail.notFoundDescription')} />
      </AppScreen>
    );
  }

  const seller = getSellerById(post.sellerId);
  const isOwner = currentSellerProfile?.id === post.sellerId;

  function handleShare() {
    if (!post) {
      return;
    }
    void sharePost(post);
  }

  function handleDelete() {
    dialog.show(t('postDetail.deleteTitle'), t('postDetail.deleteDescription'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          void deletePost(postId).then(() => router.back());
        },
      },
    ]);
  }

  return (
    <AppScreen>
      {/* Opened from a shared link: a video plays straight away (muted, like the
          feed), and a tap opens it full screen in the reels viewer. */}
      <PostMedia
        isActive={isFocused}
        onSingleTap={post.mediaType === 'video' ? () => router.push({ pathname: '/reels', params: { postId: post.id } }) : undefined}
        post={post}
      />

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.heading, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
            {seller?.brandName ?? t('listingDetail.sellerFallback')}
          </Text>
          {post.mediaType !== 'text' && post.caption ? (
            <CaptionText caption={post.caption} style={[styles.body, { color: theme.colors.textMuted, fontFamily: theme.typography.body.fontFamily }]} />
          ) : null}
        </View>
        <View style={styles.headerActions}>
          <AppButton label={t('postCard.shareAction')} variant="ghost" onPress={handleShare} />
          {isOwner ? <AppButton label={t('common.modify')} variant="secondary" onPress={() => router.push(`/post/edit/${post.id}`)} /> : null}
          {isOwner ? <AppButton label={t('common.delete')} variant="danger" onPress={handleDelete} /> : null}
        </View>
      </View>

      {/* Same comments sheet as the feed: likes, replies, report, hide. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => setShowComments(true)}
        style={[styles.commentsCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
        <Text style={[styles.heading, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
          {post.commentCount ? t('commentsSheet.titleCount', { count: post.commentCount }) : t('postDetail.commentsTitle')}
        </Text>
        <Text style={[styles.bodySmall, { color: theme.colors.textMuted }]}>
          {post.commentCount ? t('postCard.viewComments', { count: post.commentCount }) : t('postDetail.commentPlaceholder')}
        </Text>
      </Pressable>
      <CommentsSheet post={post} visible={showComments} onClose={() => setShowComments(false)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  headerCopy: { flex: 1, gap: 4 },
  headerActions: { gap: 8 },
  commentsCard: { borderWidth: 1, padding: 16, gap: 4 },
  heading: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 15, lineHeight: 21 },
  bodySmall: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 15, lineHeight: 20 },
});
