import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { formatRelativeTime } from '@/lib/utils/format';
import { useAosell } from '@/providers/aosell-provider';
import { PostRepository } from '@/repositories/post-repository';
import type { PostComment } from '@/types/domain';

/**
 * Comments in a sheet over the post, as on Instagram or TikTok: the feed
 * stays where it is, the list scrolls, and the field stays pinned above the
 * keyboard (KeyboardAvoidingView inside the modal, on iOS and Android).
 */
export function CommentsSheet({ postId, visible, onClose }: { postId: string; visible: boolean; onClose: () => void }) {
  const theme = useAppTheme();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const { currentUser, addPostComment } = useAosell();
  const [comments, setComments] = useState<PostComment[] | undefined>();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<FlatList<PostComment>>(null);

  // Live list while the sheet is open only.
  useEffect(() => {
    if (!visible || !postId) return;
    setComments(undefined);
    return PostRepository.subscribeComments(postId, setComments);
  }, [visible, postId]);

  async function handleSend() {
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setError('');
    try {
      await addPostComment(postId, body);
      setDraft('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
    } catch {
      setError(t('commentsSheet.sendFailed'));
    } finally {
      setIsSending(false);
    }
  }

  function signIn() {
    onClose();
    router.push({ pathname: '/auth', params: { mode: 'signin' } });
  }

  const count = comments?.length ?? 0;
  const canSend = Boolean(draft.trim()) && !isSending;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {/* Tap above the sheet to close it. */}
        <Pressable accessibilityRole="button" accessibilityLabel={t('commentsSheet.close')} onPress={onClose} style={styles.backdrop} />
        <KeyboardAvoidingView behavior="padding" style={styles.avoider}>
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.radii.xl, borderTopRightRadius: theme.radii.xl }]}>
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
            <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
              <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                {count ? `${t('postDetail.commentsTitle')} · ${count}` : t('postDetail.commentsTitle')}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('commentsSheet.close')} hitSlop={10} onPress={onClose} style={styles.close}>
                <SymbolView tintColor={theme.colors.text} size={18} name={{ ios: 'xmark', android: 'close', web: 'close' }} />
              </Pressable>
            </View>

            {comments === undefined ? (
              <View style={styles.center}>
                <ActivityIndicator color={theme.colors.textMuted} />
              </View>
            ) : (
              <FlatList
                ref={listRef}
                data={comments}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
                contentContainerStyle={[styles.list, !comments.length && styles.center]}
                ListEmptyComponent={
                  <Text style={[styles.empty, { color: theme.colors.textMuted }]}>{t('postDetail.noComments')}</Text>
                }
                renderItem={({ item }) => (
                  <View style={styles.comment}>
                    <View style={[styles.avatar, { backgroundColor: theme.colors.accentTint }]}>
                      <Text style={[styles.avatarText, { color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                        {item.authorDisplayNameSnapshot.trim().charAt(0).toUpperCase() || '?'}
                      </Text>
                    </View>
                    <View style={styles.commentBody}>
                      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                        <Text style={{ color: theme.colors.text, fontFamily: theme.typography.label.fontFamily }}>{item.authorDisplayNameSnapshot}</Text>
                        {'  '}
                        {formatRelativeTime(item.createdAt)}
                      </Text>
                      <Text style={[styles.text, { color: theme.colors.text }]}>{item.body}</Text>
                    </View>
                  </View>
                )}
              />
            )}

            <View style={[styles.inputBar, { borderTopColor: theme.colors.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
              {error ? <Text style={[styles.error, { color: theme.colors.error }]}>{error}</Text> : null}
              {currentUser ? (
                <View style={styles.inputRow}>
                  <TextInput
                    accessibilityLabel={t('postDetail.commentPlaceholder')}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder={t('postDetail.commentPlaceholder')}
                    placeholderTextColor={theme.colors.textMuted}
                    multiline
                    maxLength={1000}
                    style={[styles.input, { color: theme.colors.text, backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.pill }]}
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
                <Pressable accessibilityRole="button" onPress={signIn} style={[styles.signIn, { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md }]}>
                  <Text style={[styles.sendText, { color: theme.colors.onAccent, fontFamily: theme.typography.label.fontFamily }]}>{t('commentsSheet.signIn')}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  backdrop: { flex: 1, minHeight: 80 },
  avoider: { height: '72%' },
  sheet: { flex: 1, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 16, lineHeight: 22 },
  close: { position: 'absolute', right: 16, top: 10, padding: 4 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 16, paddingVertical: 12, gap: 16 },
  empty: { fontSize: 14, lineHeight: 20, textAlign: 'center', paddingHorizontal: 24 },
  comment: { flexDirection: 'row', gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14 },
  commentBody: { flex: 1, gap: 2 },
  meta: { fontSize: 12, lineHeight: 17 },
  text: { fontSize: 14, lineHeight: 20 },
  inputBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 10, gap: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: { flex: 1, minHeight: 40, maxHeight: 110, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 15 },
  send: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  sendText: { fontSize: 15 },
  signIn: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 13, lineHeight: 18 },
});
