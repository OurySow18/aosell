// ---------------------------------------------------------------------------
// "Mangue" design system (design handoff, sept. 2026) — shared design tokens
// for every AoSell app. Each app's own useAppTheme hook picks light/dark from
// these; contrast ratios verified against the paired background (see
// apps/customer's original copy of this file for the audit notes).
// ---------------------------------------------------------------------------

export const MaxContentWidth = 1180;

export const palette = {
  ink: '#14213D',
  background: '#FAFAF7',
  surface: '#FFFFFF',
  accent: '#FFB400',
  accentTint: '#FFF0C7',
  secondary: '#FF5A5F',
  secondaryStrong: '#E5484D',
  secondaryText: '#C8313A',
} as const;

/** Every color token a screen may use. Values change per theme; names never do. */
export type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textDisabled: string;
  /** Brand color for surfaces (buttons, pills, active tab). Text on it: onAccent. */
  accent: string;
  onAccent: string;
  /** Brand color readable as text or icon on background/surface (≥ 4.5:1). */
  accentText: string;
  accentTint: string;
  accentTintBorder: string;
  secondary: string;
  onSecondary: string;
  secondaryStrong: string;
  secondaryText: string;
  tabBar: string;
  tabIcon: string;
  tabIconActive: string;
  success: string;
  successTint: string;
  warning: string;
  warningTint: string;
  error: string;
  errorTint: string;
  overlay: string;
  imagePlaceholder: string;
  /** Contrasting block (e.g. the "my shop" card): dark in light themes. */
  inverse: string;
  onInverse: string;
  onInverseMuted: string;
  /** Brand color readable on `inverse`. */
  accentOnInverse: string;
  /** Brand color readable on a `text`-colored fill (selected chips, dark pills). */
  accentOnText: string;
  /** Text and icons on a solid success, warning or error fill. */
  onStatus: string;
};

/** Base look. "system" (in the apps) resolves to light or dark. */
export type ThemeBase = 'light' | 'dark' | 'sepia' | 'contrast';
export const THEME_BASES: readonly ThemeBase[] = ['light', 'dark', 'sepia', 'contrast'];

/** Brand color, combinable with every base. */
export type AccentId = 'mangue' | 'bissap' | 'baobab' | 'indigo';
export const ACCENT_IDS: readonly AccentId[] = ['mangue', 'bissap', 'baobab', 'indigo'];
export const DEFAULT_ACCENT: AccentId = 'mangue';

type AccentTones = Pick<ThemeColors, 'accent' | 'onAccent' | 'accentText' | 'accentTint' | 'accentTintBorder'>;

/** Each accent in two tones: for light backgrounds and for dark ones. */
export const ACCENTS: Record<AccentId, { light: AccentTones; dark: AccentTones }> = {
  mangue: {
    light: { accent: palette.accent, onAccent: palette.ink, accentText: '#8A5A00', accentTint: palette.accentTint, accentTintBorder: '#FFD266' },
    dark: { accent: palette.accent, onAccent: palette.ink, accentText: palette.accent, accentTint: '#3A2E0E', accentTintBorder: '#6B5210' },
  },
  bissap: {
    light: { accent: '#B3245B', onAccent: '#FFFFFF', accentText: '#A3204F', accentTint: '#FBE3EC', accentTintBorder: '#F0A9C4' },
    dark: { accent: '#F27BA6', onAccent: palette.ink, accentText: '#F48FB4', accentTint: '#3A1424', accentTintBorder: '#6E2645' },
  },
  baobab: {
    light: { accent: '#2F7D3A', onAccent: '#FFFFFF', accentText: '#276B31', accentTint: '#E2F1E3', accentTintBorder: '#9FD0A6' },
    dark: { accent: '#6CCB7A', onAccent: palette.ink, accentText: '#7BD488', accentTint: '#133020', accentTintBorder: '#285C36' },
  },
  indigo: {
    light: { accent: '#3F4FB3', onAccent: '#FFFFFF', accentText: '#3846A3', accentTint: '#E6E9FA', accentTintBorder: '#AEB7EE' },
    dark: { accent: '#8C9BFF', onAccent: palette.ink, accentText: '#9AA7FF', accentTint: '#1E2550', accentTintBorder: '#3A458C' },
  },
};

type BaseColors = Omit<ThemeColors, keyof AccentTones | 'tabIconActive' | 'imagePlaceholder' | 'accentOnInverse' | 'accentOnText' | 'onStatus'>;

const BASES: Record<ThemeBase, { dark: boolean; highContrast: boolean; colors: BaseColors }> = {
  light: {
    dark: false,
    highContrast: false,
    colors: {
      background: palette.background,
      surface: palette.surface,
      surfaceMuted: '#F2F1EC',
      border: '#E8E6DF',
      borderStrong: '#D5D3CC',
      text: palette.ink,          // 15,3:1
      textMuted: '#5B6478',       // 5,7:1
      textDisabled: '#9AA1B0',    // non informatif uniquement
      secondary: palette.secondary,
      onSecondary: palette.ink,
      secondaryStrong: palette.secondaryStrong,
      secondaryText: palette.secondaryText,
      tabBar: palette.surface,
      tabIcon: '#5B6478',
      success: '#177A41',
      successTint: '#E3F4E9',
      warning: '#A34A08',   // 4,9:1 sur warningTint
      warningTint: '#FDEBD9',
      error: '#C62828',
      errorTint: '#FBE4E4',
      overlay: 'rgba(20,33,61,0.55)',
      inverse: palette.ink,
      onInverse: '#FFFFFF',
      onInverseMuted: '#C9CEDA',
    },
  },
  dark: {
    dark: true,
    highContrast: false,
    colors: {
      background: '#0E1628',
      surface: '#17223A',
      surfaceMuted: '#1D2942',
      border: '#26314A',
      borderStrong: '#35415C',
      text: '#F3F1EA',
      textMuted: '#A3ABBD',
      textDisabled: '#5F6880',
      secondary: '#FF6B70',
      onSecondary: palette.ink,
      secondaryStrong: '#FF6B70',
      secondaryText: '#FF8A8E',
      tabBar: '#121C31',
      tabIcon: '#A3ABBD',
      success: '#4CC38A',
      successTint: '#12301F',
      warning: '#F0A04B',
      warningTint: '#3A2710',
      error: '#FF7A7A',
      errorTint: '#3A1717',
      overlay: 'rgba(0,0,0,0.6)',
      inverse: '#17223A',
      onInverse: '#F3F1EA',
      onInverseMuted: '#A3ABBD',
    },
  },
  // Warm paper tones, less blue light, for reading in the evening.
  sepia: {
    dark: false,
    highContrast: false,
    colors: {
      background: '#F5EEDC',
      surface: '#FBF7EC',
      surfaceMuted: '#EDE4CD',
      border: '#E2D6B8',
      borderStrong: '#CFC09C',
      text: '#3A2C1A',
      textMuted: '#69553A',
      textDisabled: '#A8987A',
      secondary: '#F47A73',
      onSecondary: '#3A2C1A',
      secondaryStrong: '#D9474B',
      secondaryText: '#A82A2F',
      tabBar: '#FBF7EC',
      tabIcon: '#69553A',
      success: '#2C6A2E',
      successTint: '#E4EDD5',
      warning: '#924608',
      warningTint: '#F6E1C6',
      error: '#AD251D',
      errorTint: '#F6DCD5',
      overlay: 'rgba(58,44,26,0.55)',
      inverse: '#3A2C1A',
      onInverse: '#FBF7EC',
      onInverseMuted: '#DCCDB0',
    },
  },
  // WCAG AAA: text ≥ 7:1, borders ≥ 3:1, borders drawn everywhere.
  contrast: {
    dark: false,
    highContrast: true,
    colors: {
      background: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceMuted: '#F0F0F0',
      border: '#6B6B6B',
      borderStrong: '#000000',
      text: '#000000',
      textMuted: '#2E2E2E',
      textDisabled: '#5C5C5C',
      secondary: '#FF5A5F',
      onSecondary: '#000000',
      secondaryStrong: '#B0001E',
      secondaryText: '#9E0019',
      tabBar: '#FFFFFF',
      tabIcon: '#2E2E2E',
      success: '#0A5A1F',
      successTint: '#E3F4E9',
      warning: '#6E3200',
      warningTint: '#FDEBD9',
      error: '#9E0019',
      errorTint: '#FBE4E4',
      overlay: 'rgba(0,0,0,0.7)',
      inverse: '#000000',
      onInverse: '#FFFFFF',
      onInverseMuted: '#E0E0E0',
    },
  },
};

export function buildColors(base: ThemeBase, accent: AccentId = DEFAULT_ACCENT): ThemeColors {
  const { dark, highContrast, colors } = BASES[base];
  const tones = ACCENTS[accent][dark ? 'dark' : 'light'];
  // The inverse block is dark in light themes, so it takes the dark-tone accent.
  const inverseTones = ACCENTS[accent].dark;
  return {
    ...colors,
    ...tones,
    // High contrast: tints get the full accent as their border.
    accentTintBorder: highContrast ? colors.borderStrong : tones.accentTintBorder,
    accentText: highContrast && !dark ? darkenForContrast(accent) : tones.accentText,
    tabIconActive: tones.onAccent, // sits on an accent pill
    imagePlaceholder: tones.accentTint,
    accentOnInverse: inverseTones.accentText,
    // `text` is dark in light themes and light in the dark one: take the opposite tone.
    accentOnText: ACCENTS[accent][dark ? 'light' : 'dark'].accentText,
    onStatus: dark ? palette.ink : '#FFFFFF',
  };
}

/** Stronger accent text for the high-contrast base (≥ 7:1 on white). */
function darkenForContrast(accent: AccentId): string {
  return { mangue: '#6B4500', bissap: '#8A1A45', baobab: '#1E5726', indigo: '#2C3784' }[accent];
}

/** Kept for the apps that only follow the system light/dark setting. */
/**
 * Light chips laid over photos and videos. Photos are not themed, so these
 * stay the same in every theme: never put `theme.colors.text` on them.
 */
export const onPhoto = {
  chip: 'rgba(255,255,255,0.94)',
  text: palette.ink,
  textMuted: '#5B6478',
} as const;

export const lightColors: ThemeColors = buildColors('light');
export const darkColors: ThemeColors = buildColors('dark');

export const radii = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  sheet: 24,
  pill: 999,
} as const;

export const spacing = {
  0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48,
  screenX: 20,
  section: 28,
  hitTarget: 44,
} as const;

export const typography = {
  fontFamily: {
    heading: 'Poppins_700Bold',
    headingSemi: 'Poppins_600SemiBold',
    headingHeavy: 'Poppins_800ExtraBold',
    body: 'Inter_400Regular',
    bodyMedium: 'Inter_500Medium',
    bodySemi: 'Inter_600SemiBold',
  },
  display: { fontFamily: 'Poppins_700Bold', fontSize: 28, lineHeight: 34 },
  title:   { fontFamily: 'Poppins_700Bold', fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: 'Poppins_600SemiBold', fontSize: 17, lineHeight: 24 },
  body:    { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 },
  label:   { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
  micro:   { fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
} as const;

export const shadows = {
  none: {},
  sm: { shadowColor: '#14213D', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 1 },
  md: { shadowColor: '#14213D', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
  lg: { shadowColor: '#14213D', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.12, shadowRadius: 28, elevation: 10 },
  accent: { shadowColor: '#FFB400', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 6 },
};

export const sizes = {
  buttonHeight: { sm: 36, md: 48, lg: 56 },
  inputHeight: 52,
  chipHeight: 36,
  tabBarHeight: 84,
  avatar: { sm: 32, md: 40, lg: 64 },
} as const;

export const motion = {
  fast: 120,
  base: 200,
  slow: 320,
  pressedScale: 0.97,
  disabledOpacity: 0.4,
} as const;

export type Theme = {
  base: ThemeBase;
  accentId: AccentId;
  dark: boolean;
  highContrast: boolean;
  /** Cards draw a border instead of relying on a shadow (dark and high contrast). */
  outlined: boolean;
  colors: ThemeColors;
  radii: typeof radii;
  spacing: typeof spacing;
  typography: typeof typography;
  shadows: typeof shadows;
  sizes: typeof sizes;
  motion: typeof motion;
};

const themeCache = new Map<string, Theme>();

/** Same object for the same base + accent, so memoized styles stay stable. */
export function buildTheme(base: ThemeBase, accent: AccentId = DEFAULT_ACCENT): Theme {
  const key = `${base}:${accent}`;
  const cached = themeCache.get(key);
  if (cached) return cached;
  const { dark, highContrast } = BASES[base];
  const colors = buildColors(base, accent);
  const theme: Theme = {
    base,
    accentId: accent,
    dark,
    highContrast,
    outlined: dark || highContrast,
    colors,
    radii,
    spacing,
    typography,
    shadows: { ...shadows, accent: { ...shadows.accent, shadowColor: colors.accent } },
    sizes,
    motion,
  };
  themeCache.set(key, theme);
  return theme;
}

export const lightTheme: Theme = buildTheme('light');
export const darkTheme: Theme = buildTheme('dark');
