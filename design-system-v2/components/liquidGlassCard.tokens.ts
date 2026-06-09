import type { Theme } from '../theme';
import {
  blurIntensity,
  borderWidth,
  opacity,
  pressScales,
  semanticOpacity,
  spacing,
} from '../tokens';
import { withOpacity } from '../utils/colorUtils';

export type LiquidGlassCardResolvedTone = 'hero' | 'panel' | 'tile' | 'pill';

type ToneScale = Readonly<Record<LiquidGlassCardResolvedTone, number>>;

const tone = (scale: ToneScale, key: LiquidGlassCardResolvedTone) => scale[key];

export const LIQUID_GLASS_CARD_TOKENS = {
  padding: {
    none: spacing[0],
    sm: spacing[3],
    md: spacing[4],
    lg: spacing[5],
  },
  geometry: {
    accentInset: spacing[4],
    accentInsetWide: spacing[6],
    accentStripThickness: borderWidth.medium,
    androidDepthOpacity: opacity[40],
    bottomShadeBottom: borderWidth.medium,
    bottomShadeHeight: spacing[3],
    bottomShadeInset: spacing[4],
    edgeInset: spacing[4],
    edgeInsetWide: spacing[7],
    edgeLineWidth: borderWidth.hairline,
    reflectionHeight: spacing[5],
    reflectionTop: borderWidth.medium,
    sideHighlightInsetY: spacing[3],
    sideHighlightLeft: borderWidth.hairline,
    sideHighlightWidth: spacing[3],
    topHighlightTop: borderWidth.hairline,
  },
  interaction: {
    disabledOpacity: semanticOpacity.inactive,
    pressedOpacity: opacity[90],
    pressedScale: pressScales.subtle,
  },
  shadow: {
    offsetX: spacing[0],
    opacity: {
      hero: opacity[10],
      panel: opacity[6],
      tile: opacity[5] - 0.015,
      pill: opacity[5] - 0.025,
    },
    radius: {
      hero: spacing[4],
      panel: spacing[3],
      tile: spacing[2],
      pill: spacing[1.5] + borderWidth.hairline,
    },
    offsetY: {
      hero: spacing[2],
      panel: spacing[1],
      tile: spacing[0.5] + borderWidth.hairline,
      pill: spacing[0.5],
    },
    elevation: {
      hero: spacing[1.5],
      panel: spacing[1],
      tile: spacing[0.5],
      pill: spacing[0],
    },
  },
  blur: {
    iosIntensity: {
      hero: blurIntensity['2xl'] + spacing[3],
      panel: blurIntensity['2xl'] + spacing[2],
      tile: blurIntensity['2xl'] + spacing[1],
      pill: blurIntensity['2xl'] + spacing[0.5],
    },
    androidReductionFactor: spacing[2.5] / spacing[1],
  },
  opacity: {
    materialReduced: {
      hero: opacity[90],
      panel: opacity[80] + 0.02,
      tile: opacity[75] + 0.03,
      pill: opacity[75] - 0.01,
    },
    materialBlurred: {
      hero: opacity[15],
      panel: opacity[8],
      tile: opacity[6],
      pill: opacity[5],
    },
    materialFallback: {
      hero: opacity[25],
      panel: opacity[20],
      tile: opacity[15],
      pill: opacity[10] + 0.02,
    },
    fallbackReduced: {
      hero: opacity[95] - 0.01,
      panel: opacity[90] - 0.02,
      tile: opacity[80] + 0.04,
      pill: opacity[80],
    },
    fallbackBlurred: {
      hero: opacity[30],
      panel: opacity[20],
      tile: opacity[15],
      pill: opacity[10] + 0.02,
    },
    fallbackSolid: {
      hero: opacity[50],
      panel: opacity[40],
      tile: opacity[30],
      pill: opacity[25],
    },
    borderDark: {
      hero: opacity[15],
      panel: opacity[10],
      tile: opacity[8],
      pill: opacity[6],
    },
    borderLight: {
      hero: opacity[40],
      panel: opacity[25],
      tile: opacity[20] - 0.02,
      pill: opacity[15],
    },
    lightMaterialFloor: {
      hero: opacity[30],
      panel: opacity[20],
      tile: opacity[10] + 0.02,
      pill: opacity[10],
    },
    lightFallbackFloor: {
      hero: opacity[50],
      panel: opacity[30],
      tile: opacity[20],
      pill: opacity[15],
    },
    softenedTopDark: {
      hero: opacity[15] + 0.01,
      panel: opacity[15] - 0.02,
      tile: opacity[10] + 0.02,
      pill: opacity[10] + 0.005,
    },
    softenedAccentDark: {
      hero: opacity[8],
      panel: opacity[6],
      tile: opacity[5] - 0.03,
      pill: opacity[5] - 0.036,
    },
    softenedBottomDark: {
      hero: opacity[6] + 0.005,
      panel: opacity[5] - 0.002,
      tile: opacity[5] - 0.008,
      pill: opacity[5] - 0.012,
    },
    softenedTopLight: {
      hero: opacity[70],
      panel: opacity[50] - 0.02,
      tile: opacity[25] + 0.01,
      pill: opacity[25] + 0.01,
    },
    softenedMiddleLight: {
      hero: opacity[25] + 0.01,
      panel: opacity[15] + 0.01,
      tile: opacity[8],
      pill: opacity[8],
    },
    softenedBottomLight: {
      hero: opacity[10] + 0.02,
      panel: opacity[5],
      tile: opacity[5],
      pill: opacity[5],
    },
    frostedVeil: {
      hero: opacity[20],
      panel: opacity[15],
      tile: opacity[10],
      pill: opacity[8],
    },
    lensSheen: {
      hero: opacity[15],
      panel: opacity[8],
      tile: opacity[5],
      pill: opacity[5] - 0.02,
    },
    reflection: {
      hero: opacity[15],
      panel: opacity[8],
      tile: opacity[5],
      pill: opacity[5] - 0.015,
    },
    topHighlight: {
      hero: opacity[15] + 0.01,
      panel: opacity[10] + 0.01,
      tile: opacity[10],
      pill: opacity[10] - 0.01,
    },
    bottomShade: {
      hero: opacity[8],
      panel: opacity[5] - 0.005,
      tile: opacity[5] - 0.012,
      pill: opacity[5] - 0.018,
    },
    sideHighlight: {
      hero: opacity[8],
      panel: opacity[5],
      tile: opacity[5] - 0.02,
      pill: opacity[5] - 0.035,
    },
    prism: {
      hero: opacity[5] - 0.02,
      panel: opacity[5] - 0.032,
      tile: opacity[5] - 0.04,
      pill: opacity[5] - 0.044,
    },
    accentWash: {
      hero: opacity[6],
      panel: opacity[5] - 0.02,
      tile: opacity[5] - 0.035,
      pill: opacity[5] - 0.04,
    },
    edgeGlow: {
      hero: opacity[20],
      panel: opacity[15],
      tile: opacity[10],
      pill: opacity[8],
    },
    edgeHighlight: {
      hero: opacity[20],
      panel: opacity[15],
      tile: opacity[10],
      pill: opacity[8],
    },
    accent: {
      hero: opacity[30] - 0.02,
      panel: opacity[20] - 0.02,
      tile: opacity[10] + 0.02,
      pill: opacity[8],
    },
    compactColorLiftReduced: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
    compactColorLift: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
    compactColorLiftLight: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
    compactWhiteLiftReduced: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
    compactWhiteLift: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
    compactWhiteLiftLight: {
      hero: opacity[0],
      panel: opacity[0],
      tile: opacity[0],
      pill: opacity[0],
    },
  },
  gradientPoints: {
    verticalStart: { x: 0.5, y: 0 },
    verticalEnd: { x: 0.5, y: 1 },
    prismStart: { x: 0, y: 0.1 },
    prismEnd: { x: 1, y: 0.9 },
    accentStart: { x: 0, y: 0 },
    accentEnd: { x: 1, y: 1 },
    compactLiftStart: { x: 0, y: 1 },
    compactLiftEnd: { x: 1, y: 0 },
    frostedStart: { x: 0.35, y: 0 },
    frostedEnd: { x: 0.75, y: 1 },
    lensStart: { x: 0, y: 0.12 },
    lensEnd: { x: 0.92, y: 1 },
    reflectionStart: { x: 0.18, y: 0 },
    reflectionEnd: { x: 0.82, y: 1 },
    horizontalStart: { x: 0, y: 0 },
    horizontalEnd: { x: 1, y: 0 },
    edgeVerticalStart: { x: 0, y: 0 },
    edgeVerticalEnd: { x: 0, y: 1 },
  },
} as const;

export function getLiquidGlassCardToneValue(
  scale: ToneScale,
  toneKey: LiquidGlassCardResolvedTone
): number {
  return tone(scale, toneKey);
}

export function resolveLiquidGlassCardColors(
  theme: Theme,
  accentColor: string,
  toneKey: LiquidGlassCardResolvedTone,
  active: boolean,
  reduceTransparency: boolean,
  shouldRenderBlur: boolean
) {
  const { opacity: toneOpacity } = LIQUID_GLASS_CARD_TOKENS;
  const highlightColor = theme.colors.text.onPrimary;
  const shadeColor = theme.colors.background.sunken;
  const glassBase = theme.colors.glass.backgroundSubtle;
  const glassSurface = theme.colors.glass.background;
  const surfaceFallback = theme.colors.surface.elevated;
  const surfaceQuiet = theme.colors.surface.secondary;
  const activeAccentOpacity = active ? opacity[100] : opacity[0];
  const inactiveEdgeColor = theme.isDark ? highlightColor : theme.colors.text.primary;
  const materialAlpha = reduceTransparency
    ? tone(toneOpacity.materialReduced, toneKey)
    : shouldRenderBlur
      ? tone(toneOpacity.materialBlurred, toneKey)
      : tone(toneOpacity.materialFallback, toneKey);
  const fallbackAlpha = reduceTransparency
    ? tone(toneOpacity.fallbackReduced, toneKey)
    : shouldRenderBlur
      ? tone(toneOpacity.fallbackBlurred, toneKey)
      : tone(toneOpacity.fallbackSolid, toneKey);
  const surfaceColor = withOpacity(
    theme.isDark ? glassBase : highlightColor,
    theme.isDark
      ? materialAlpha
      : Math.max(materialAlpha, tone(toneOpacity.lightMaterialFloor, toneKey))
  );
  const fallbackSurfaceColor = withOpacity(
    theme.isDark ? glassSurface : surfaceFallback,
    theme.isDark
      ? fallbackAlpha
      : Math.max(fallbackAlpha, tone(toneOpacity.lightFallbackFloor, toneKey))
  );
  const borderColor = active
    ? withOpacity(accentColor, theme.isDark ? opacity[40] + 0.04 : opacity[50])
    : theme.isDark
      ? withOpacity(theme.colors.glass.border, tone(toneOpacity.borderDark, toneKey))
      : withOpacity(highlightColor, tone(toneOpacity.borderLight, toneKey));
  const softenedGradient = theme.isDark
    ? ([
        withOpacity(highlightColor, tone(toneOpacity.softenedTopDark, toneKey)),
        withOpacity(glassSurface, tone(toneOpacity.softenedAccentDark, toneKey)),
        withOpacity(shadeColor, tone(toneOpacity.softenedBottomDark, toneKey)),
      ] as const)
    : ([
        withOpacity(highlightColor, tone(toneOpacity.softenedTopLight, toneKey)),
        withOpacity(surfaceFallback, tone(toneOpacity.softenedMiddleLight, toneKey)),
        withOpacity(surfaceQuiet, tone(toneOpacity.softenedBottomLight, toneKey)),
      ] as const);

  return {
    shadowColor: theme.colors.glass.shadow,
    surfaceColor,
    fallbackSurfaceColor,
    borderColor,
    softenedGradient,
    highlightColor,
    shadeColor,
    frostedVeil: [
      withOpacity(highlightColor, theme.isDark ? opacity[25] - 0.01 : opacity[70] - 0.02),
      withOpacity(highlightColor, theme.isDark ? opacity[8] - 0.01 : opacity[20]),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    prismWash: [
      withOpacity(highlightColor, tone(toneOpacity.prism, toneKey)),
      withOpacity(highlightColor, theme.isDark ? opacity[5] - 0.032 : opacity[20] - 0.02),
      withOpacity(surfaceQuiet, tone(toneOpacity.prism, toneKey)),
    ] as const,
    accentTintWash: [
      withOpacity(accentColor, tone(toneOpacity.accentWash, toneKey) * activeAccentOpacity),
      withOpacity(
        highlightColor,
        (theme.isDark ? opacity[5] - 0.035 : opacity[8]) * activeAccentOpacity
      ),
      withOpacity(accentColor, opacity[0]),
    ] as const,
    lensSheen: [
      withOpacity(highlightColor, theme.isDark ? opacity[10] : opacity[30]),
      withOpacity(highlightColor, theme.isDark ? opacity[5] - 0.035 : opacity[6]),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    reflection: [
      withOpacity(highlightColor, theme.isDark ? opacity[8] : opacity[25]),
      withOpacity(highlightColor, theme.isDark ? opacity[5] - 0.04 : opacity[5]),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    sideHighlight: [
      withOpacity(highlightColor, theme.isDark ? opacity[8] - 0.01 : opacity[25] + 0.01),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    topHighlight: withOpacity(highlightColor, theme.isDark ? opacity[15] : opacity[40]),
    bottomShade: withOpacity(shadeColor, theme.isDark ? opacity[8] : opacity[5]),
    edgeGlow: active
      ? withOpacity(accentColor, tone(toneOpacity.edgeGlow, toneKey))
      : withOpacity(inactiveEdgeColor, theme.isDark ? opacity[6] : opacity[15]),
    edgeTop: [
      withOpacity(active ? accentColor : highlightColor, active ? opacity[8] : opacity[5] - 0.035),
      withOpacity(
        highlightColor,
        theme.isDark ? tone(toneOpacity.edgeHighlight, toneKey) : opacity[30]
      ),
      withOpacity(
        active ? accentColor : inactiveEdgeColor,
        active ? opacity[8] : opacity[5] - 0.045
      ),
    ] as const,
    edgeSideLeft: [
      withOpacity(highlightColor, theme.isDark ? opacity[5] - 0.02 : opacity[15]),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    edgeSideRight: [
      withOpacity(highlightColor, theme.isDark ? opacity[5] - 0.03 : opacity[10]),
      withOpacity(highlightColor, opacity[0]),
    ] as const,
    edgeBottom: [
      withOpacity(
        active ? accentColor : inactiveEdgeColor,
        active ? opacity[5] : opacity[5] - 0.04
      ),
      withOpacity(shadeColor, theme.isDark ? opacity[6] : opacity[5] - 0.025),
      withOpacity(accentColor, opacity[0]),
    ] as const,
  };
}

export function resolveLiquidGlassCardCompactLiftColors(
  theme: Theme,
  accentColor: string,
  colorLiftOpacity: number,
  whiteLiftOpacity: number
) {
  const highlightColor = theme.colors.text.onPrimary;

  return [
    withOpacity(accentColor, colorLiftOpacity),
    withOpacity(highlightColor, whiteLiftOpacity),
    withOpacity(theme.colors.glass.backgroundSubtle, whiteLiftOpacity),
    withOpacity(accentColor, opacity[0]),
  ] as const;
}
