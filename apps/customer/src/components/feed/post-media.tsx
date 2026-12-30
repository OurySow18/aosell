import { CaptionText } from '@/components/feed/caption-text';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/hooks/use-locale';
import { useVideoSound } from '@/providers/video-sound-provider';
import type { Post } from '@/types/domain';

const DOUBLE_TAP_WINDOW_MS = 280;

/** Like Instagram: the photo keeps its own shape, between 4:5 (portrait) and 1.91:1 (landscape). */
export function postMediaAspect(post: Pick<Post, 'mediaWidth' | 'mediaHeight' | 'mediaType'>) {
  if (post.mediaWidth && post.mediaHeight) return Math.min(1.91, Math.max(0.8, post.mediaWidth / post.mediaHeight));
  return post.mediaType === 'video' ? 0.8 : 1;
}

function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

/** Text posts, as on Facebook: short text big and centred, longer text smaller so it all fits. */
function textCardSize(caption: string) {
  const length = caption.trim().length;
  if (length <= 60) return { fontSize: 24, lineHeight: 31, textAlign: 'center' as const };
  if (length <= 160) return { fontSize: 19, lineHeight: 26, textAlign: 'center' as const };
  return { fontSize: 16, lineHeight: 23, textAlign: 'left' as const };
}

export function PostMedia({
  post,
  isActive = false,
  onDoubleTap,
  onSingleTap,
}: {
  post: Post;
  isActive?: boolean;
  onDoubleTap?: () => void;
  onSingleTap?: () => void;
}) {
  const theme = useAppTheme();
  const lastTapRef = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
      }
    },
    []
  );

  function handlePress() {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_WINDOW_MS) {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
        singleTapTimer.current = null;
      }
      onDoubleTap?.();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      if (onSingleTap) {
        singleTapTimer.current = setTimeout(() => {
          singleTapTimer.current = null;
          onSingleTap();
        }, DOUBLE_TAP_WINDOW_MS);
      }
    }
  }

  if (post.mediaType === 'text') {
    // `inverse` is dark in every theme, so the caption's white text stays readable.
    return (
      <View style={[styles.textCard, { backgroundColor: theme.colors.inverse, borderRadius: theme.radii.xl }]}>
        <CaptionText caption={post.caption} style={[styles.textCardCaption, textCardSize(post.caption), { fontFamily: theme.typography.title.fontFamily }]} />
      </View>
    );
  }

  return (
    <Pressable onPress={handlePress} style={[styles.mediaFrame, { aspectRatio: postMediaAspect(post), backgroundColor: theme.colors.accentTint }]}>
      {post.mediaType === 'video' && post.mediaUrl ? (
        <VideoMedia isActive={isActive} posterUri={post.posterUrl} theme={theme} uri={post.mediaUrl} />
      ) : post.mediaUrl ? (
        <Image contentFit="cover" source={{ uri: post.mediaUrl }} style={StyleSheet.absoluteFillObject} transition={250} />
      ) : null}

      {post.mediaType === 'video' && typeof post.mediaDurationSeconds === 'number' ? (
        <View style={[styles.durationBadge, { backgroundColor: 'rgba(20,33,61,0.75)' }]}>
          <Text style={[styles.durationText, { fontFamily: theme.typography.micro.fontFamily }]}>
            {formatDuration(post.mediaDurationSeconds)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function VideoMedia({
  uri,
  posterUri,
  isActive,
  theme,
}: {
  uri: string;
  posterUri?: string;
  isActive: boolean;
  theme: ReturnType<typeof useAppTheme>;
}) {
  const { t } = useLocale();
  const { soundOn, toggleSound } = useVideoSound();
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = !soundOn;
  });

  useEffect(() => {
    if (isActive) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, player]);

  // The player is created once per uri (useVideoPlayer's factory only runs
  // on mount), so the global sound preference — which can change afterwards,
  // or already be "on" when a later video mounts — has to be re-applied here
  // too, not just at creation.
  useEffect(() => {
    player.muted = !soundOn;
  }, [player, soundOn]);

  return (
    <>
      <VideoView contentFit="cover" nativeControls={false} player={player} pointerEvents="none" style={StyleSheet.absoluteFillObject} />
      {/* The cover frame (written by the server after conversion) shows while
          the video is paused, so a still video is never a dark empty box. */}
      {!isActive && posterUri ? (
        <Image contentFit="cover" pointerEvents="none" source={{ uri: posterUri }} style={StyleSheet.absoluteFillObject} transition={200} />
      ) : null}
      {!isActive ? (
        <View style={[styles.playOverlay, { backgroundColor: posterUri ? 'rgba(20,33,61,0.25)' : 'rgba(20,33,61,0.7)' }]}>
          <View style={styles.playTriangle}>
            <SymbolView tintColor="#FFFFFF" size={26} name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} />
          </View>
        </View>
      ) : null}
      <Pressable
        accessibilityLabel={soundOn ? t('postCard.muteAction') : t('postCard.unmuteAction')}
        hitSlop={10}
        onPress={toggleSound}
        style={[styles.soundButton, { backgroundColor: 'rgba(20,33,61,0.75)' }]}>
        <SymbolView
          tintColor="#FFFFFF"
          size={16}
          name={soundOn ? { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' } : { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' }}
        />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  mediaFrame: {
    width: '100%',
    overflow: 'hidden',
  },
  textCard: {
    minHeight: 220,
    paddingHorizontal: 24,
    paddingVertical: 28,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  // Full width and allowed to shrink, so long text wraps instead of running off the card.
  textCardCaption: {
    color: '#FFFFFF',
    width: '100%',
    flexShrink: 1,
  },
  durationBadge: {
    position: 'absolute',
    right: 10,
    top: 10,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 14,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playTriangle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundButton: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
