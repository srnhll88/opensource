import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';

import type { Theme } from '../../theme';
import {
  blurIntensity,
  borderRadius,
  borderWidth,
  controlSizes,
  durations,
  fontSizeScale,
  fontWeights,
  iconSize,
  opacity,
  spacing,
  springConfigs,
  touchTargets,
} from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';

export const LIQUID_GLASS_BOTTOM_TAB_TOKENS = {
  layout: {
    screenMargin: spacing[4],
    maxDockWidth: spacing[80] + spacing[5],
    minDockWidth: spacing[60] + spacing[3],
    dockHeight: touchTargets.spacious + spacing[0.5],
    dockPaddingX: spacing[1],
    dockPaddingY: spacing[1],
    dockBottomGap: spacing[2.5],
    reservedTopGap: spacing[5],
    itemMinWidth: touchTargets.comfortable,
    itemPreferredWidth: spacing[16],
    itemMaxWidth: spacing[16] + spacing[2.5],
    itemHeight: touchTargets.spacious - spacing[1.5],
    itemContentMinWidth: touchTargets.minimum,
    itemContentPaddingTop: borderWidth.hairline,
    itemContentPaddingBottom: borderWidth.hairline,
    itemContentPaddingHorizontal: spacing[0.5],
    indicatorInsetX: spacing[1],
    indicatorOverhangX: spacing[0],
    indicatorHeight: touchTargets.comfortable,
    indicatorMinWidth: touchTargets.spacious,
    indicatorHaloOutset: spacing[0],
    badgeMinSize: controlSizes.badge.sizeSm + spacing[0.5],
    badgeOffsetTop: spacing[1] + borderWidth.hairline,
    badgeOffsetRight: spacing[3],
    badgePaddingHorizontal: spacing[1] + borderWidth.hairline,
    iconSize: iconSize.lg,
    iconStageWidth: spacing[8],
    iconStageHeight: spacing[6],
    iconGlowWidth: spacing[5] + spacing[0.5],
    iconGlowHeight: spacing[4],
    iconGlowShadowOffsetY: spacing[1],
    iconGlowShadowOpacity: opacity[6],
    iconGlowShadowRadius: spacing[1],
    iconGlowElevation: borderWidth.hairline,
    iconWrapWidth: spacing[7] + spacing[0.5],
    iconWrapHeight: spacing[6],
    labelMarginTop: spacing[0],
    labelPaddingHorizontal: spacing[0.5],
    touchHitSlop: spacing[2],
  },
  chrome: {
    compactScaleReduction: opacity[8],
    shadowOffsetY: spacing[2.5],
    shadowOpacity: opacity[15],
    shadowRadius: spacing[4] + spacing[0.5],
    elevation: spacing[2.5],
    androidDepthOpacity: opacity[40],
    reflectionTop: spacing[1],
    reflectionInsetX: spacing[7],
    reflectionHeight: spacing[3] - borderWidth.hairline,
    reflectionOpacity: opacity[20],
    topHighlightTop: borderWidth.hairline,
    topHighlightInsetX: spacing[7],
    topHighlightHeight: borderWidth.hairline,
    topHighlightOpacity: opacity[30],
    bottomShadeInsetX: spacing[6],
    bottomShadeBottom: borderWidth.medium,
    bottomShadeHeight: spacing[2] + borderWidth.hairline,
    bottomShadeOpacity: opacity[15],
  },
  indicator: {
    haloShadowOffsetY: spacing[2.5],
    haloShadowOpacity: opacity[0],
    haloShadowRadius: spacing[1],
    haloElevation: borderWidth.hairline,
    haloOpacityBase: opacity[0] + 0.008,
    haloOpacityPulse: opacity[0] + 0.014,
    haloScaleXPulse: opacity[0] + 0.03,
    haloScaleYPulse: opacity[0] + 0.05,
    haloCoreOpacity: opacity[5],
    shadowOffsetY: spacing[1],
    shadowOpacity: opacity[0] + 0.014,
    shadowRadius: spacing[1],
    elevation: borderWidth.hairline,
    highlightTop: borderWidth.hairline,
    highlightInsetX: spacing[4] + spacing[0.5],
    highlightHeight: spacing[1] + borderWidth.hairline,
    shadeInsetX: spacing[3],
    shadeBottom: spacing[0.5] + borderWidth.hairline,
    shadeHeight: spacing[0.5] + borderWidth.hairline,
    shadeOpacity: opacity[10] - 0.01,
  },
  itemMotion: {
    inactivePressScale: opacity[95] + 0.035,
    activePressScale: opacity[95] - 0.01,
    restScale: opacity[95] + opacity[5],
    inactiveOpacity: opacity[80] + 0.04,
    activeOpacityLift: opacity[15] + 0.01,
    activeIconTranslateY: -(borderWidth.hairline - spacing[0.5] / spacing[8]),
    activeIconScaleLift: opacity[5] - 0.025,
    iconGlowOpacity: opacity[25] - 0.01,
    iconGlowBaseScale: opacity[90] - 0.02,
    iconGlowScaleLift: opacity[8],
    labelTranslateYBase: spacing[0.5] / spacing[4],
  },
  colors: {
    transparentSurface: 'transparent',
  },
  gradientPoints: {
    verticalStart: { x: opacity[50], y: opacity[0] },
    verticalEnd: { x: opacity[50], y: opacity[100] },
    diagonalStart: { x: opacity[20] - 0.02, y: opacity[0] },
    diagonalEnd: { x: opacity[80] + 0.02, y: opacity[100] },
    indicatorStart: { x: opacity[10], y: opacity[0] },
    indicatorEnd: { x: opacity[90], y: opacity[100] },
  },
  radii: {
    dock: borderRadius.full,
    indicator: borderRadius.full,
    badge: borderRadius.full,
  },
  blur: {
    iosIntensity: blurIntensity['2xl'] - spacing[2.5],
    androidIntensity: blurIntensity.xl - spacing[2],
    androidReductionFactor: spacing[2.5] / spacing[1],
  },
  motion: {
    indicatorSpring: springConfigs.tab,
    itemSpring: springConfigs.responsive,
    pressSpring: springConfigs.button,
    releaseSpring: springConfigs.buttonRelease,
    hideDuration: durations.fast,
    labelDuration: durations.quick,
    pulseInDuration: durations.quick,
    pulseOutDuration: durations.moderate,
  },
  typography: {
    labelFontSize: fontSizeScale['2xs'],
    labelLineHeight: fontSizeScale.xs,
    labelFontWeight: fontWeights.bold,
    badgeFontSize: fontSizeScale['2xs'],
    badgeLineHeight: fontSizeScale.xs,
    badgeFontWeight: fontWeights.bold,
  },
} as const;

export type LiquidGlassBottomTabColorTokens = {
  dockSurface: string;
  dockFallbackSurface: string;
  dockGradient: readonly [string, string, string];
  dockBorder: string;
  dockInnerBorder: string;
  dockTopHighlight: string;
  dockBottomShade: string;
  reflection: readonly [string, string, string];
  shadowColor: string;
  activeTint: string;
  inactiveTint: string;
  labelActive: string;
  labelInactive: string;
  indicatorSurface: string;
  indicatorGradient: readonly [string, string, string];
  indicatorBorder: string;
  indicatorHighlight: string;
  indicatorShade: string;
  halo: string;
  haloStrong: string;
  iconGlow: string;
  badgeBackground: string;
  badgeText: string;
  badgeBorder: string;
};

export function resolveLiquidGlassBottomTabColors(
  theme: Theme,
  reduceTransparency: boolean
): LiquidGlassBottomTabColorTokens {
  const accent = theme.colors.interactive.primary;
  const isDark = theme.isDark;
  const glassAlpha = reduceTransparency ? 0.95 : isDark ? 0.5 : 0.54;
  const fallbackAlpha = reduceTransparency ? 0.98 : isDark ? 0.74 : 0.66;
  const baseSurface = theme.colors.glass.backgroundSubtle;
  const fallbackSurface = theme.colors.glass.background;
  const quietSurface = theme.colors.surface.secondary;
  const highlightColor = theme.colors.text.onPrimary;
  const shadeColor = theme.colors.background.sunken;
  const mutedHighlight = theme.colors.text.secondary;
  const activeContent = theme.colors.text.primary;

  return {
    dockSurface: withOpacity(baseSurface, glassAlpha),
    dockFallbackSurface: withOpacity(fallbackSurface, fallbackAlpha),
    dockGradient: isDark
      ? [
          withOpacity(highlightColor, reduceTransparency ? 0.08 : 0.065),
          withOpacity(mutedHighlight, reduceTransparency ? 0.08 : 0.028),
          withOpacity(quietSurface, reduceTransparency ? 0.7 : 0.18),
        ]
      : [
          withOpacity(highlightColor, reduceTransparency ? 0.92 : 0.82),
          withOpacity(fallbackSurface, reduceTransparency ? 0.8 : 0.42),
          withOpacity(quietSurface, reduceTransparency ? 0.68 : 0.34),
        ],
    dockBorder: isDark
      ? withOpacity(theme.colors.glass.border, reduceTransparency ? 0.28 : 0.14)
      : withOpacity(highlightColor, reduceTransparency ? 0.84 : 0.62),
    dockInnerBorder: isDark
      ? withOpacity(theme.colors.glass.border, 0.065)
      : withOpacity(theme.colors.border.primary, 0.2),
    dockTopHighlight: withOpacity(highlightColor, isDark ? 0.11 : 0.62),
    dockBottomShade: withOpacity(shadeColor, isDark ? 0.06 : 0.06),
    reflection: [
      withOpacity(highlightColor, isDark ? 0.055 : 0.54),
      withOpacity(highlightColor, isDark ? 0.012 : 0.16),
      withOpacity(highlightColor, 0),
    ],
    shadowColor: theme.colors.glass.shadow,
    activeTint: accent,
    inactiveTint: isDark ? withOpacity(activeContent, 0.82) : theme.colors.text.secondary,
    labelActive: accent,
    labelInactive: isDark ? withOpacity(activeContent, 0.78) : theme.colors.text.secondary,
    indicatorSurface: isDark
      ? withOpacity(accent, reduceTransparency ? 0.12 : 0.055)
      : withOpacity(highlightColor, reduceTransparency ? 0.82 : 0.46),
    indicatorGradient: isDark
      ? [
          withOpacity(highlightColor, reduceTransparency ? 0.09 : 0.03),
          withOpacity(accent, reduceTransparency ? 0.07 : 0.028),
          withOpacity(shadeColor, reduceTransparency ? 0.035 : 0.028),
        ]
      : [
          withOpacity(highlightColor, reduceTransparency ? 0.96 : 0.78),
          withOpacity(fallbackSurface, reduceTransparency ? 0.82 : 0.48),
          withOpacity(accent, reduceTransparency ? 0.14 : 0.1),
        ],
    indicatorBorder: isDark ? withOpacity(accent, 0.09) : withOpacity(highlightColor, 0.64),
    indicatorHighlight: withOpacity(highlightColor, isDark ? 0.045 : 0.56),
    indicatorShade: withOpacity(shadeColor, isDark ? 0.05 : 0.05),
    halo: withOpacity(highlightColor, reduceTransparency ? 0.01 : isDark ? 0.008 : 0.05),
    haloStrong: withOpacity(accent, reduceTransparency ? 0.01 : isDark ? 0.016 : 0.052),
    iconGlow: withOpacity(accent, isDark ? 0.024 : 0.05),
    badgeBackground: theme.colors.semantic.error,
    badgeText: theme.colors.text.inverse,
    badgeBorder: withOpacity(highlightColor, isDark ? 0.24 : 0.9),
  };
}

export const MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS: BottomTabNavigationOptions = {
  headerShown: false,
  lazy: true,
  freezeOnBlur: true,
  tabBarHideOnKeyboard: true,
  tabBarStyle: {
    position: 'absolute',
    backgroundColor: LIQUID_GLASS_BOTTOM_TAB_TOKENS.colors.transparentSurface,
    borderTopWidth: borderWidth.none,
    elevation: borderWidth.none,
  },
};
