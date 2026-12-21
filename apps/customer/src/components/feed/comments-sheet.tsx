import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { formatRelativeTime } from '@/lib/utils/format';
import { useAosell } from '@/providers/aosell-provider';
import { PostRepository } from '@/repositories/post-repository';
import type { Post, PostComment } from '@/types/domain';

type AppTheme = ReturnType<typeof useAppTheme>;
type ReplyTarget = { parentId: string; name: string; mention?: string };
/** Optimistic like: what the user did, and the server count it was based on. */
type LikeOverride = { liked: boolean; baseCount: number };

const LIKED_RED = '#FF3B5C';

/**
 * Comments in a sheet over the post, as on Instagram / TikTok: the feed stays
 * where it is, the field stays pinned above the keyboard. A comment can be
 * liked (heart on the right), answered (one level of replies, folded under
 * "View N replies"), reported, and hidden by the post's creator — then only
 * its author still sees it. Long press opens the actions.
 */
export function CommentsSheet({ post, visible, onClose }: { post: Pick<Post, 'id' | 'sellerId'>; visible: boolean; onClose: () => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const { currentUser, currentSellerProfile, getSellerById, addPostComment } = useAosell();
  const [comments, setComments] = useState<PostComment[] | undefined>();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyTarget | undefined>();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [likeOverrides, setLikeOverrides] = useState<Record<string, LikeOverride>>({});
  const [menuFor, setMenuFor] = useState<PostComment | undefined>();
  const checkedLikes = useRef(new Set<string>());
  const listRef = useRef<FlatList<PostComment>>(null);
  const inputRef = useRef<TextInput>(null);

  const isPostCreator = currentSellerProfile?.id === post.sellerId;
  const creatorUserId = getSellerById(post.sellerId)?.ownerUserId;
  const userId = currentUser?.id;

  // Live list while the sheet is open only.
  useEffect(() => {
    if (!visible || !post.id) return;
    setComments(undefined);
    setReplyTo(undefined);
    setMenuFor(undefined);
    return PostRepository.subscribeComments(post.id, setComments);
  }, [visible, post.id]);

  // Which comments this user liked: checked once per comment.
  useEffect(() => {
    if (!comments || !userId) return;
    const toCheck = comments.map((comment) => comment.id).filter((id) => !checkedLikes.current.has(id));
    if (!toCheck.length) return;
    toCheck.forEach((id) => checkedLikes.current.add(id));
    PostRepository.likedComments(post.id, toCheck, userId)
      .then((liked) => {
        if (liked.size) setLikedIds((current) => new Set([...current, ...liked]));
      })
      .catch(() => {
        // Not readable (rules not yet deployed, offline): hearts just start empty; check again next time.
        toCheck.forEach((id) => checkedLikes.current.delete(id));
      });
  }, [comments, userId, post.id]);

  // Hidden comments: the post's creator and the comment's author still see them.
  const canSee = (comment: PostComment) => !comment.hidden || isPostCreator || comment.authorUserId === userId;
  const { threads, repliesByParent, total } = useMemo(() => {
    const visibleComments = (comments ?? []).filter(canSee);
    const tops = visibleComments.filter((comment) => !comment.parentId);
    const replies = new Map<string, PostComment[]>();
    for (const comment of visibleComments) {
      if (comment.parentId) replies.set(comment.parentId, [...(replies.get(comment.parentId) ?? []), comment]);
    }
    const shown = tops.reduce((sum, top) => sum + 1 + (replies.get(top.id)?.length ?? 0), 0);
    return { threads: tops, repliesByParent: replies, total: shown };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments, isPostCreator, userId]);

  function requireSignIn() {
    onClose();
    router.push({ pathname: '/auth', params: { mode: 'signin' } });
  }

  function isLiked(comment: PostComment) {
    return likeOverrides[comment.id]?.liked ?? likedIds.has(comment.id);
  }

  function likeCount(comment: PostComment) {
    const server = comment.likeCount ?? 0;
    const override = likeOverrides[comment.id];
    // Once the server count has moved, it already includes the user's tap.
    if (!override || server !== override.baseCount) return server;
    const wasLiked = likedIds.has(comment.id);
    return Math.max(0, server + (override.liked === wasLiked ? 0 : override.liked ? 1 : -1));
  }

  async function toggleLike(comment: PostComment) {
    if (!userId) return requireSignIn();
    const next = !isLiked(comment);
    setLikeOverrides((current) => ({ ...current, [comment.id]: { liked: next, baseCount: comment.likeCount ?? 0 } }));
    try {
      await PostRepository.setCommentLiked(post.id, comment.id, userId, next);
    } catch {
      setLikeOverrides((current) => ({ ...current, [comment.id]: { liked: !next, baseCount: comment.likeCount ?? 0 } }));
    }
  }

  function startReply(comment: PostComment) {
    if (!userId) return requireSignIn();
    // One level: answering a reply stays in its thread and names who is answered.
    const parentId = comment.parentId ?? comment.id;
    setReplyTo({ parentId, name: comment.authorDisplayNameSnapshot, mention: comment.parentId ? comment.authorDisplayNameSnapshot : undefined });
    setExpanded((current) => new Set(current).add(parentId));
    setMenuFor(undefined);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function report(comment: PostComment) {
    setMenuFor(undefined);
    onClose();
    router.push({ pathname: '/report', params: { type: 'comment', id: comment.id, parentId: post.id, sellerId: post.sellerId } } as never);
  }

  async function toggleHidden(comment: PostComment) {
    setMenuFor(undefined);
    try {
      await PostRepository.setCommentHidden(post.id, comment.id, !comment.hidden);
    } catch {
      setError(t('commentsSheet.actionFailed'));
    }
  }

  async function handleSend() {
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setError('');
    try {
      await addPostComment(post.id, body, replyTo ? { parentId: replyTo.parentId, replyToName: replyTo.mention } : undefined);
      setDraft('');
      if (!replyTo) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
      setReplyTo(undefined);
    } catch {
      setError(t('commentsSheet.sendFailed'));
    } finally {
      setIsSending(false);
    }
  }

  function renderComment(comment: PostComment, isReply: boolean) {
    return (
      <CommentRow
        key={comment.id}
        comment={comment}
        isReply={isReply}
        isCreator={Boolean(creatorUserId) && comment.authorUserId === creatorUserId}
        liked={isLiked(comment)}
        likes={likeCount(comment)}
        showHiddenNote={Boolean(comment.hidden) && isPostCreator}
        onLike={() => void toggleLike(comment)}
        onReply={() => startReply(comment)}
        onMenu={() => setMenuFor(comment)}
        theme={theme}
        t={t}
      />
    );
  }

  const canSend = Boolean(draft.trim()) && !isSending;
  const menuIsOwn = menuFor?.authorUserId === userId;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => (menuFor ? setMenuFor(undefined) : onClose())} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('commentsSheet.close')} onPress={onClose} style={styles.backdrop} />
        <KeyboardAvoidingView behavior="padding" style={styles.avoider}>
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20 }]}>
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
            <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
              <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                {total ? t('commentsSheet.titleCount', { count: total }) : t('postDetail.commentsTitle')}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('commentsSheet.close')} hitSlop={10} onPress={onClose} style={styles.close}>
                <SymbolView tintColor={theme.colors.text} size={16} name={{ ios: 'xmark', android: 'close', web: 'close' }} />
              </Pressable>
            </View>

            {comments === undefined ? (
              <View style={styles.center}>
                <ActivityIndicator color={theme.colors.textMuted} />
              </View>
            ) : (
              <FlatList
                ref={listRef}
                data={threads}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
                contentContainerStyle={[styles.list, !threads.length && styles.center]}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <Text style={[styles.emptyTitle, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>{t('commentsSheet.emptyTitle')}</Text>
                    <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>{t('commentsSheet.emptyText')}</Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const replies = repliesByParent.get(item.id) ?? [];
                  const open = expanded.has(item.id);
                  return (
                    <View style={styles.thread}>
                      {renderComment(item, false)}
                      {open ? replies.map((reply) => renderComment(reply, true)) : null}
                      {replies.length ? (
                        <Pressable
                          accessibilityRole="button"
                          hitSlop={6}
                          onPress={() =>
                            setExpanded((current) => {
                              const next = new Set(current);
                              if (open) next.delete(item.id);
                              else next.add(item.id);
                              return next;
                            })
                          }
                          style={styles.repliesToggle}>
                          <View style={[styles.repliesLine, { backgroundColor: theme.colors.textMuted }]} />
                          <Text style={[styles.action, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
                            {open ? t('commentsSheet.hideReplies') : t('commentsSheet.viewReplies', { count: replies.length })}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                }}
              />
            )}

            <View style={[styles.inputBar, { borderTopColor: theme.colors.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
              {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}
              {replyTo ? (
                <View style={[styles.replyBanner, { backgroundColor: theme.colors.surfaceMuted }]}>
                  <Text numberOfLines={1} style={[styles.replyBannerText, { color: theme.colors.textMuted }]}>
                    {t('commentsSheet.replyingTo')}{' '}
                    <Text style={{ color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }}>{replyTo.name}</Text>
                  </Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={t('commentsSheet.cancelReply')} hitSlop={10} onPress={() => setReplyTo(undefined)}>
                    <SymbolView tintColor={theme.colors.textMuted} size={14} name={{ ios: 'xmark', android: 'close', web: 'close' }} />
                  </Pressable>
                </View>
              ) : null}
              {currentUser ? (
                <View style={styles.inputRow}>
                  <TextInput
                    ref={inputRef}
                    accessibilityLabel={t('postDetail.commentPlaceholder')}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder={replyTo ? t('commentsSheet.replyPlaceholder', { name: replyTo.name }) : t('postDetail.commentPlaceholder')}
                    placeholderTextColor={theme.colors.textMuted}
                    multiline
                    maxLength={1000}
                    style={[styles.input, { color: theme.colors.text, backgroundColor: theme.colors.surfaceMuted }]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canSend }}
                    disabled={!canSend}
                    onPress={() => void handleSend()}
                    hitSlop={8}
                    style={styles.send}>
                    {isSending ? (
                      <ActivityIndicator color={theme.colors.accentText} />
                    ) : (
                      <Text style={[styles.sendText, { color: canSend ? theme.colors.accentText : theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>
                        {t('commentsSheet.publish')}
                      </Text>
                    )}
                  </Pressable>
                </View>
              ) : (
                <Pressable accessibilityRole="button" onPress={requireSignIn} style={[styles.signIn, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }]}>
                  <Text style={[styles.sendText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>{t('commentsSheet.signIn')}</Text>
                </Pressable>
              )}
            </View>

            {/* Actions of a comment (long press), as a small sheet inside the sheet. */}
            {menuFor ? (
              <View style={StyleSheet.absoluteFill}>
                <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')} onPress={() => setMenuFor(undefined)} style={[StyleSheet.absoluteFill, styles.menuDim]} />
                <View style={[styles.menu, { backgroundColor: theme.colors.surface, paddingBottom: Math.max(insets.bottom, 12) }]}>
                  <Text numberOfLines={2} style={[styles.menuPreview, { color: theme.colors.textMuted }]}>
                    {menuFor.authorDisplayNameSnapshot} : {menuFor.body}
                  </Text>
                  <MenuItem label={t('commentsSheet.reply')} icon={{ ios: 'arrowshape.turn.up.left', android: 'reply', web: 'reply' }} onPress={() => startReply(menuFor)} theme={theme} />
                  {isPostCreator && !menuIsOwn ? (
                    <MenuItem
                      label={menuFor.hidden ? t('commentsSheet.unhide') : t('commentsSheet.hide')}
                      icon={menuFor.hidden ? { ios: 'eye', android: 'visibility', web: 'visibility' } : { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' }}
                      onPress={() => void toggleHidden(menuFor)}
                      theme={theme}
                    />
                  ) : null}
                  {!menuIsOwn ? (
                    <MenuItem label={t('commentsSheet.report')} icon={{ ios: 'flag', android: 'flag', web: 'flag' }} onPress={() => report(menuFor)} theme={theme} danger />
                  ) : null}
                  <MenuItem label={t('common.cancel')} onPress={() => setMenuFor(undefined)} theme={theme} muted />
                </View>
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function CommentRow({
  comment,
  isReply,
  isCreator,
  liked,
  likes,
  showHiddenNote,
  onLike,
  onReply,
  onMenu,
  theme,
  t,
}: {
  comment: PostComment;
  isReply: boolean;
  isCreator: boolean;
  liked: boolean;
  likes: number;
  showHiddenNote: boolean;
  onLike: () => void;
  onReply: () => void;
  onMenu: () => void;
  theme: AppTheme;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const avatarSize = isReply ? 26 : 34;

  function like() {
    if (!liked) {
      scale.setValue(0.6);
      Animated.spring(scale, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
    }
    onLike();
  }

  return (
    <Pressable
      onLongPress={onMenu}
      delayLongPress={350}
      accessibilityActions={[{ name: 'longpress', label: t('commentsSheet.moreActions') }]}
      onAccessibilityAction={(event) => event.nativeEvent.actionName === 'longpress' && onMenu()}
      style={({ pressed }) => [styles.comment, isReply && styles.reply, showHiddenNote && styles.hiddenComment, pressed && { backgroundColor: theme.colors.surfaceMuted }]}>
      <View style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: theme.colors.accentTint }]}>
        <Text style={[styles.avatarText, { fontSize: isReply ? 11 : 14, color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
          {comment.authorDisplayNameSnapshot.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      </View>

      <View style={styles.commentBody}>
        <View style={styles.metaRow}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
            {comment.authorDisplayNameSnapshot}
          </Text>
          {isCreator ? (
            <View style={[styles.creatorBadge, { backgroundColor: theme.colors.accentTint }]}>
              <Text style={[styles.creatorText, { color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }]}>{t('commentsSheet.creator')}</Text>
            </View>
          ) : null}
          <Text style={[styles.time, { color: theme.colors.textMuted }]}>{formatRelativeTime(comment.createdAt)}</Text>
        </View>
        <Text style={[styles.text, { color: theme.colors.text }]}>
          {comment.replyToName ? (
            <Text style={{ color: theme.colors.accentText, fontFamily: theme.typography.label.fontFamily }}>@{comment.replyToName} </Text>
          ) : null}
          {comment.body}
        </Text>
        <View style={styles.actionsRow}>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onReply}>
            <Text style={[styles.action, { color: theme.colors.textMuted, fontFamily: theme.typography.label.fontFamily }]}>{t('commentsSheet.reply')}</Text>
          </Pressable>
          {showHiddenNote ? <Text style={[styles.hiddenNote, { color: theme.colors.textMuted }]}>{t('commentsSheet.hiddenNote')}</Text> : null}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={liked ? t('commentsSheet.unlike') : t('commentsSheet.like')}
        accessibilityState={{ selected: liked }}
        hitSlop={10}
        onPress={like}
        style={styles.likeBox}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <SymbolView
            tintColor={liked ? LIKED_RED : theme.colors.textMuted}
            size={16}
            name={liked ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' } : { ios: 'heart', android: 'favorite_border', web: 'favorite_border' }}
          />
        </Animated.View>
        {likes ? <Text style={[styles.likeCount, { color: theme.colors.textMuted }]}>{likes}</Text> : null}
      </Pressable>
    </Pressable>
  );
}

function MenuItem({
  label,
  icon,
  onPress,
  theme,
  danger,
  muted,
}: {
  label: string;
  icon?: { ios: string; android: string; web: string };
  onPress: () => void;
  theme: AppTheme;
  danger?: boolean;
  muted?: boolean;
}) {
  const color = danger ? theme.colors.error : muted ? theme.colors.textMuted : theme.colors.text;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.colors.surfaceMuted }]}>
      {icon ? <SymbolView tintColor={color} size={18} name={icon as never} /> : null}
      <Text style={[styles.menuText, { color, fontFamily: theme.typography.label.fontFamily }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  backdrop: { flex: 1, minHeight: 80 },
  avoider: { height: '75%' },
  sheet: { flex: 1, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginTop: 8 },
  header: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 15, lineHeight: 20 },
  close: { position: 'absolute', right: 16, top: 12, padding: 4 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingTop: 8, paddingBottom: 16 },
  emptyBox: { alignItems: 'center', gap: 6, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, lineHeight: 22 },
  emptyText: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  thread: { gap: 0 },
  comment: { flexDirection: 'row', gap: 10, paddingVertical: 10, paddingLeft: 16, paddingRight: 12 },
  reply: { paddingLeft: 60 },
  hiddenComment: { opacity: 0.55 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: {},
  commentBody: { flex: 1, gap: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  name: { fontSize: 13, lineHeight: 17, maxWidth: '70%' },
  creatorBadge: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  creatorText: { fontSize: 10, lineHeight: 14 },
  time: { fontSize: 12, lineHeight: 17 },
  text: { fontSize: 14, lineHeight: 20 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 2 },
  action: { fontSize: 12, lineHeight: 17 },
  hiddenNote: { fontSize: 12, lineHeight: 17, fontStyle: 'italic' },
  likeBox: { width: 32, alignItems: 'center', paddingTop: 4, gap: 2 },
  likeCount: { fontSize: 11, lineHeight: 14 },
  repliesToggle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 60, paddingVertical: 6 },
  repliesLine: { width: 24, height: StyleSheet.hairlineWidth * 2, opacity: 0.6 },
  inputBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 10, gap: 8 },
  replyBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  replyBannerText: { flex: 1, fontSize: 13, lineHeight: 18 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: { flex: 1, minHeight: 40, maxHeight: 110, borderRadius: 20, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 15 },
  send: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  sendText: { fontSize: 15 },
  signIn: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 13, lineHeight: 18 },
  menuDim: { backgroundColor: 'rgba(0,0,0,0.35)' },
  menu: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 8 },
  menuPreview: { fontSize: 13, lineHeight: 18, paddingHorizontal: 20, paddingVertical: 10 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 52 },
  menuText: { fontSize: 16, lineHeight: 21 },
});
