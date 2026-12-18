import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Circle, Path, Rect, Svg } from 'react-native-svg';

import { useSellerUi, type SellerTheme } from './context';

export const fonts = {
  heading: 'Poppins_700Bold',
  headingSemi: 'Poppins_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** Tablet in landscape and desktop: columns, sidebar, tables. */
export const WIDE_BREAKPOINT = 900;

export function useIsWide() {
  const { width } = useWindowDimensions();
  return width >= WIDE_BREAKPOINT;
}

export type IconName =
  | 'orders'
  | 'catalogue'
  | 'sales'
  | 'shop'
  | 'check'
  | 'chevronRight'
  | 'chevronLeft'
  | 'alert'
  | 'search'
  | 'clock'
  | 'bike'
  | 'phone'
  | 'lock'
  | 'close'
  | 'chevronDown';

const stroke = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  const s = { ...stroke, stroke: color };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'orders' ? <Path d="M4 5h16M4 12h16M4 19h10" {...s} /> : null}
      {name === 'catalogue' ? <Path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" {...s} /> : null}
      {name === 'sales' ? <Path d="M5 20V10M12 20V4M19 20v-7" {...s} /> : null}
      {name === 'shop' ? <Path d="M3 10l9-6 9 6v10H3zM9 20v-6h6v6" {...s} /> : null}
      {name === 'check' ? <Path d="M5 12.5l4.5 4.5L19 7" {...s} strokeWidth={3} /> : null}
      {name === 'chevronRight' ? <Path d="M9 6l6 6-6 6" {...s} /> : null}
      {name === 'chevronLeft' ? <Path d="M15 6l-6 6 6 6" {...s} /> : null}
      {name === 'chevronDown' ? <Path d="M6 9l6 6 6-6" {...s} /> : null}
      {name === 'close' ? <Path d="M6 6l12 12M18 6L6 18" {...s} /> : null}
      {name === 'alert' ? <Path d="M12 3l10 18H2zM12 10v5M12 18v.5" {...s} /> : null}
      {name === 'search' ? (
        <>
          <Circle cx="11" cy="11" r="7" {...s} />
          <Path d="M20 20l-4-4" {...s} />
        </>
      ) : null}
      {name === 'clock' ? (
        <>
          <Circle cx="12" cy="12" r="9" {...s} />
          <Path d="M12 7v5l3 2" {...s} />
        </>
      ) : null}
      {name === 'bike' ? (
        <>
          <Circle cx="6" cy="17" r="3.5" {...s} />
          <Circle cx="18" cy="17" r="3.5" {...s} />
          <Path d="M6 17l4-8h3l3 8M10 9h4" {...s} />
        </>
      ) : null}
      {name === 'phone' ? <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" {...s} /> : null}
      {name === 'lock' ? (
        <>
          <Rect x="5" y="11" width="14" height="10" rx="2" {...s} />
          <Path d="M8 11V8a4 4 0 0 1 8 0v3" {...s} />
        </>
      ) : null}
    </Svg>
  );
}

export type Tone = 'success' | 'warning' | 'error' | 'muted' | 'accent';

export function toneColors(theme: SellerTheme, tone: Tone) {
  switch (tone) {
    case 'success':
      return { fg: theme.colors.success, bg: theme.colors.successTint };
    case 'warning':
      return { fg: theme.colors.warning, bg: theme.colors.warningTint };
    case 'error':
      return { fg: theme.colors.error, bg: theme.colors.errorTint };
    case 'accent':
      return { fg: theme.colors.onAccent, bg: theme.colors.accent };
    default:
      return { fg: theme.colors.textMuted, bg: theme.colors.surfaceMuted };
  }
}

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  const { theme } = useSellerUi();
  const colors = toneColors(theme, tone);
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, { color: colors.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { theme } = useSellerUi();
  return <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }, style]}>{children}</View>;
}

export function Title({ children, size = 22 }: { children: ReactNode; size?: number }) {
  const { theme } = useSellerUi();
  return (
    <Text accessibilityRole="header" style={{ color: theme.colors.text, fontFamily: fonts.heading, fontSize: size, lineHeight: Math.round(size * 1.3) }}>
      {children}
    </Text>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const { theme } = useSellerUi();
  return (
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.colors.text }]}>
      {children}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<any> }) {
  const { theme } = useSellerUi();
  return <Text style={[styles.muted, { color: theme.colors.textMuted }, style]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  flex,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'dark';
  disabled?: boolean;
  busy?: boolean;
  flex?: number;
}) {
  const { theme } = useSellerUi();
  const look = {
    primary: { bg: theme.colors.accent, fg: theme.colors.onAccent, border: theme.colors.accent },
    secondary: { bg: theme.colors.surface, fg: theme.colors.text, border: theme.colors.borderStrong },
    danger: { bg: theme.colors.surface, fg: theme.colors.error, border: theme.colors.error },
    dark: { bg: theme.colors.text, fg: theme.colors.background, border: theme.colors.text },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.bg, borderColor: look.border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        flex !== undefined ? { flex } : null,
      ]}>
      {busy ? <ActivityIndicator color={look.fg} /> : <Text style={[styles.buttonText, { color: look.fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, count }: { label: string; selected: boolean; onPress: () => void; count?: number }) {
  const { theme } = useSellerUi();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected ? { backgroundColor: theme.colors.text, borderColor: theme.colors.text } : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}>
      <Text style={[styles.chipText, { color: selected ? theme.colors.background : theme.colors.text }]}>
        {label}
        {count !== undefined ? ` · ${count}` : ''}
      </Text>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label, disabled }: { value: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  const { theme } = useSellerUi();
  return (
    <Switch
      accessibilityLabel={label}
      disabled={disabled}
      onValueChange={onChange}
      thumbColor="#FFFFFF"
      trackColor={{ false: theme.colors.borderStrong, true: theme.colors.success }}
      value={value}
    />
  );
}

export function ScreenMessage({ title, body, action }: { title: string; body?: string; action?: { label: string; onPress: () => void } }) {
  const { theme } = useSellerUi();
  return (
    <View style={styles.message}>
      <Icon name="lock" size={28} color={theme.colors.textMuted} />
      <Text style={[styles.messageTitle, { color: theme.colors.text }]}>{title}</Text>
      {body ? <Muted style={{ textAlign: 'center' }}>{body}</Muted> : null}
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14 },
  sectionTitle: { fontFamily: fonts.headingSemi, fontSize: 16, lineHeight: 22 },
  muted: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  button: { minHeight: 48, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  chip: { minHeight: 36, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
  chipText: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, maxWidth: 460, alignSelf: 'center' },
  messageTitle: { fontFamily: fonts.headingSemi, fontSize: 18, lineHeight: 24, textAlign: 'center' },
});
