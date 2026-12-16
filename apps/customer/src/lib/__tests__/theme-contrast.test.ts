import { ACCENT_IDS, THEME_BASES, buildTheme } from '@aosell/core/theme';

function luminance(hex: string) {
  const value = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('theme contrast (WCAG)', () => {
  for (const base of THEME_BASES) {
    for (const accent of ACCENT_IDS) {
      const theme = buildTheme(base, accent);
      const c = theme.colors;
      // AA (4.5:1) everywhere, AAA (7:1) in the high-contrast theme.
      const textMin = theme.highContrast ? 7 : 4.5;

      it(`${base} + ${accent}`, () => {
        const pairs: [string, string, string, number][] = [
          ['text/background', c.text, c.background, textMin],
          ['text/surface', c.text, c.surface, textMin],
          ['text/surfaceMuted', c.text, c.surfaceMuted, textMin],
          ['textMuted/background', c.textMuted, c.background, textMin],
          ['textMuted/surface', c.textMuted, c.surface, textMin],
          ['onAccent/accent', c.onAccent, c.accent, 4.5],
          ['accentText/background', c.accentText, c.background, textMin],
          ['accentText/surface', c.accentText, c.surface, textMin],
          ['text/accentTint', c.text, c.accentTint, textMin],
          ['onSecondary/secondary', c.onSecondary, c.secondary, 4.5],
          ['secondaryText/surface', c.secondaryText, c.surface, textMin],
          ['success/successTint', c.success, c.successTint, textMin],
          ['warning/warningTint', c.warning, c.warningTint, textMin],
          ['error/errorTint', c.error, c.errorTint, textMin],
          ['success/surface', c.success, c.surface, 4.5],
          ['error/surface', c.error, c.surface, 4.5],
          ['onInverse/inverse', c.onInverse, c.inverse, textMin],
          ['onInverseMuted/inverse', c.onInverseMuted, c.inverse, 4.5],
          ['accentOnInverse/inverse', c.accentOnInverse, c.inverse, 4.5],
          ['tabIconActive/accent', c.tabIconActive, c.accent, 4.5],
          ['tabIcon/tabBar', c.tabIcon, c.tabBar, 4.5],
          ['accentOnText/text', c.accentOnText, c.text, 4.5],
          ['background/text', c.background, c.text, textMin],
          ['accentText/accentTint', c.accentText, c.accentTint, 4.5],
          ['onStatus/success', c.onStatus, c.success, 4.5],
          ['onStatus/warning', c.onStatus, c.warning, 4.5],
          ['onStatus/error', c.onStatus, c.error, 4.5],
          ['white/inverse', '#FFFFFF', c.inverse, textMin],
        ];
        const failures = pairs
          .map(([name, fg, bg, min]) => ({ name, ratio: Math.round(contrast(fg, bg) * 100) / 100, min }))
          .filter(({ ratio, min }) => ratio < min);
        expect(failures).toEqual([]);
      });
    }
  }

  it('high contrast borders stay visible (≥ 3:1)', () => {
    const c = buildTheme('contrast').colors;
    expect(contrast(c.border, c.background)).toBeGreaterThanOrEqual(3);
  });
});
