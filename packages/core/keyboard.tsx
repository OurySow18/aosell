import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, type StyleProp, type ViewStyle } from 'react-native';

/**
 * The keyboard must never hide the field being typed in. Spread these on
 * every vertical ScrollView / FlatList holding text fields, and wrap the
 * screen in <KeyboardAvoider>.
 *
 * - iOS: the scroll view adds the keyboard as a bottom inset and scrolls the
 *   focused field above it (automaticallyAdjustKeyboardInsets).
 * - Android (edge-to-edge, the window is not resized): KeyboardAvoider pads
 *   the screen by the keyboard height and the ScrollView keeps the focused
 *   field visible when it shrinks.
 */
export const keyboardScrollProps = {
  automaticallyAdjustKeyboardInsets: true,
  keyboardShouldPersistTaps: 'handled',
  keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : 'on-drag',
} as const;

export function KeyboardAvoider({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <KeyboardAvoidingView enabled={Platform.OS === 'android'} behavior="padding" style={[{ flex: 1 }, style]}>
      {children}
    </KeyboardAvoidingView>
  );
}
