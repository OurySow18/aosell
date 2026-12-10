import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-theme';

export type DialogButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogRequest = { title: string; message?: string; buttons: DialogButton[] };

type DialogApi = {
  /** Same shape as Alert.alert, but drawn by the app so it also works on the web. */
  show: (title: string, message?: string, buttons?: DialogButton[]) => void;
};

const DialogContext = createContext<DialogApi | null>(null);

/**
 * Confirmations and small menus. React Native's Alert does nothing on the web,
 * so every app dialog goes through here (one at a time; a button may open the
 * next dialog, e.g. "More" → "Delete?").
 */
export function DialogProvider({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  const [current, setCurrent] = useState<DialogRequest | null>(null);

  const show = useCallback<DialogApi['show']>((title, message, buttons) => {
    setCurrent({ title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] });
  }, []);

  const api = useMemo(() => ({ show }), [show]);

  function press(button: DialogButton) {
    setCurrent(null);
    // Let this dialog close first, so a button can open the next one.
    if (button.onPress) setTimeout(button.onPress, 0);
  }

  const cancel = current?.buttons.find((button) => button.style === 'cancel');
  // Cancel last on the right is the iOS habit; we keep the main action
  // rightmost and cancel first, on every platform.
  const ordered = current ? [...current.buttons].sort((a, b) => Number(b.style === 'cancel') - Number(a.style === 'cancel')) : [];

  return (
    <DialogContext.Provider value={api}>
      {children}
      <Modal animationType="fade" onRequestClose={() => (cancel ? press(cancel) : setCurrent(null))} transparent visible={current !== null}>
        <Pressable
          accessibilityLabel={cancel?.text}
          onPress={() => (cancel ? press(cancel) : setCurrent(null))}
          style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
          {current ? (
            <Pressable
              accessibilityRole="alert"
              onPress={() => undefined}
              style={[styles.card, { backgroundColor: theme.colors.surface, borderRadius: theme.radii.xl }]}>
              <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
                {current.title}
              </Text>
              {current.message ? (
                <Text style={[styles.message, { color: theme.colors.textMuted, fontFamily: theme.typography.body.fontFamily }]}>{current.message}</Text>
              ) : null}
              <View style={[styles.buttons, ordered.length > 2 && styles.buttonsStacked]}>
                {ordered.map((button) => {
                  const destructive = button.style === 'destructive';
                  const isCancel = button.style === 'cancel';
                  return (
                    <Pressable
                      key={button.text}
                      accessibilityRole="button"
                      onPress={() => press(button)}
                      style={({ pressed }) => [
                        styles.button,
                        ordered.length <= 2 && { flex: 1 },
                        {
                          borderRadius: theme.radii.lg,
                          borderColor: destructive ? theme.colors.error : theme.colors.borderStrong,
                          backgroundColor: isCancel ? theme.colors.surface : destructive ? theme.colors.errorTint : theme.colors.surfaceMuted,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}>
                      <Text style={[styles.buttonText, { color: destructive ? theme.colors.error : theme.colors.text, fontFamily: theme.typography.label.fontFamily }]}>
                        {button.text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error('useDialog must be used within DialogProvider');
  return value;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, padding: 20, gap: 10 },
  title: { fontSize: 18, lineHeight: 24 },
  message: { fontSize: 15, lineHeight: 21 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  buttonsStacked: { flexDirection: 'column-reverse' },
  button: { minHeight: 48, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  buttonText: { fontSize: 15 },
});
