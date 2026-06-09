import { themes } from '../../design-system-v2/theme/themes';
import { ColorContrastChecker } from '../../design-system-v2/accessibility/utils/colorContrastChecker';

describe('Design System Theme Contrast Ratios (WCAG AA Compliance)', () => {
  const themeNames = Object.keys(themes) as (keyof typeof themes)[];

  themeNames.forEach((themeName) => {
    describe(`Theme: ${themeName}`, () => {
      const theme = themes[themeName];
      const colors = theme.colors;

      const pairs = [
        {
          name: 'text.primary on background.primary',
          fg: colors.text.primary,
          bg: colors.background.primary,
          textSize: 'normal' as const,
        },
        {
          name: 'text.secondary on background.primary',
          fg: colors.text.secondary,
          bg: colors.background.primary,
          textSize: 'normal' as const,
        },
        {
          name: 'text.primary on surface.primary',
          fg: colors.text.primary,
          bg: colors.surface.primary,
          textSize: 'normal' as const,
        },
        {
          name: 'text.secondary on surface.primary',
          fg: colors.text.secondary,
          bg: colors.surface.primary,
          textSize: 'normal' as const,
        },
      ];

      pairs.forEach((pair) => {
        it(`should meet WCAG AA (>= 4.5:1) for ${pair.name}`, () => {
          const ratio = ColorContrastChecker.getContrastRatio(pair.fg, pair.bg);
          const meets = ColorContrastChecker.meetsWCAG(ratio, 'AA', pair.textSize);
          expect({
            pair: pair.name,
            fg: pair.fg,
            bg: pair.bg,
            ratio: ratio.toFixed(2),
            meets,
          }).toEqual({
            pair: pair.name,
            fg: pair.fg,
            bg: pair.bg,
            ratio: expect.any(String),
            meets: true,
          });
        });
      });
    });
  });
});
