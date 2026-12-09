import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { captionCodes, splitCaptionCodes } from '@aosell/core/listing-codes';
import { ListingCodeRepository, type ListingCodeTarget } from '@aosell/core/repositories/listing-code-repository';

import { useLocale } from '@/hooks/use-locale';

/**
 * A post caption where every listing code ("DGT8MH") that matches a real
 * listing becomes a link to it. Codes that match nothing stay plain text.
 */
export function CaptionText({
  caption,
  style,
  numberOfLines,
  prefix,
}: {
  caption: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Rendered before the caption inside the same text (e.g. the shop name). */
  prefix?: ReactNode;
}) {
  const { t } = useLocale();
  const parts = useMemo(() => splitCaptionCodes(caption), [caption]);
  const codes = useMemo(() => captionCodes(caption), [caption]);
  const [targets, setTargets] = useState<Record<string, ListingCodeTarget>>({});

  useEffect(() => {
    if (!codes.length) return;
    let active = true;
    void Promise.all(codes.map((code) => ListingCodeRepository.resolve(code))).then((found) => {
      if (!active) return;
      setTargets(Object.fromEntries(found.flatMap((target) => (target ? [[target.code, target]] : []))));
    });
    return () => {
      active = false;
    };
  }, [codes]);

  return (
    <Text numberOfLines={numberOfLines} style={style}>
      {prefix}
      {parts.map((part, index) => {
        const target = part.code ? targets[part.code] : undefined;
        if (!target) return part.text;
        return (
          <Text
            key={index}
            accessibilityRole="link"
            accessibilityLabel={t('listingCode.openLink', { code: target.code, title: target.title ?? '' })}
            onPress={() => router.push(`/listing/${target.listingId}`)}
            style={{ fontWeight: '700', textDecorationLine: 'underline' }}>
            {part.text}
          </Text>
        );
      })}
    </Text>
  );
}
