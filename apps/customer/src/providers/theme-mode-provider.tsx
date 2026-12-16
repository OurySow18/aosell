import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { ACCENT_IDS, DEFAULT_ACCENT, THEME_BASES, type AccentId, type ThemeBase } from '@/constants/theme';

/** What the person picks: a base look, or "system" to follow the phone's light/dark setting. */
export type ThemeMode = 'system' | ThemeBase;

const MODE_KEY = 'aosell.themeMode';
const ACCENT_KEY = 'aosell.themeAccent';
const VALID_MODES: string[] = ['system', ...THEME_BASES];

type ThemeModeContextValue = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  accent: AccentId;
  setAccent: (accent: AccentId) => Promise<void>;
};

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [accent, setAccentState] = useState<AccentId>(DEFAULT_ACCENT);

  useEffect(() => {
    let isMounted = true;

    AsyncStorage.multiGet([MODE_KEY, ACCENT_KEY])
      .then(([[, storedMode], [, storedAccent]]) => {
        if (!isMounted) {
          return;
        }
        if (storedMode && VALID_MODES.includes(storedMode)) {
          setThemeModeState(storedMode as ThemeMode);
        }
        if (storedAccent && (ACCENT_IDS as readonly string[]).includes(storedAccent)) {
          setAccentState(storedAccent as AccentId);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo<ThemeModeContextValue>(
    () => ({
      themeMode,
      async setThemeMode(nextMode) {
        setThemeModeState(nextMode);
        await AsyncStorage.setItem(MODE_KEY, nextMode);
      },
      accent,
      async setAccent(nextAccent) {
        setAccentState(nextAccent);
        await AsyncStorage.setItem(ACCENT_KEY, nextAccent);
      },
    }),
    [themeMode, accent],
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeModeContext() {
  const context = useContext(ThemeModeContext);

  if (!context) {
    throw new Error('useThemeModeContext must be used within ThemeModeProvider');
  }

  return context;
}
