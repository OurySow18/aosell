import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { buildTheme, type Theme } from '@/constants/theme';
import { useThemeModeContext } from '@/providers/theme-mode-provider';

export { type ThemeMode } from '@/providers/theme-mode-provider';

export function useThemeMode() {
  return useThemeModeContext();
}

/**
 * The current theme of the "Mangue" design system: the base chosen in
 * Paramètres → Apparence (light, dark, sepia, high contrast, or "system") with
 * the chosen accent. `useColorScheme()` returns null on the first web render
 * before hydration, so "system" stays light until the effect confirms the real
 * scheme (avoids a light/dark mismatch flash on static web export).
 */
export function useAppTheme(): Theme {
  const [hasHydrated, setHasHydrated] = useState(false);
  const scheme = useColorScheme();
  const { themeMode, accent } = useThemeModeContext();

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const base = themeMode === 'system' ? (hasHydrated && scheme === 'dark' ? 'dark' : 'light') : themeMode;
  return buildTheme(base, accent);
}

export type AppTheme = Theme;
