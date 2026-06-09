/**
 * Design System V2 - Card Component (Premium Rewrite)
 *
 * 8 visually distinct variants with real depth, lighting, and 60fps animations.
 * Full backward compatibility with the previous API via variant/prop mapping.
 *
 * Variants:
 * - surface (default) - Subtle premium depth with inner gradient + edge highlight
 * - glass - Real frosted glass via BlurView
 * - elevated - Maximum depth for hero/featured content
 * - outlined - Clean minimal with stronger border
 * - flat - Zero decoration, transparent
 * - glow - Colored shadow spotlight for stats/achievements
 * - gradient - Full gradient background for CTAs
 * - neon - Animated gradient border (wow-factor)
 *
 * @version 9.0.0 - Premium Rewrite
 */

import React, { useMemo, useCallback } from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  ImageStyle,
  Pressable,
  StyleSheet,
  Image,
  ImageSourcePropType,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import type { Theme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useResponsive } from '../hooks/useResponsive';
import { Shimmer } from '../animations/effects/Shimmer';
import Reanimated, {
  FadeIn as ReanimatedFadeIn,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { borderWidth } from '../tokens';
import { opacity } from '../tokens';
import { blurIntensity } from '../tokens';
import { coloredShadows, coloredShadowColors, shadows, glassShadows } from '../tokens';
import { gradients, glassGradients, GradientName } from '../tokens';
import { spacing, borderRadius } from '../tokens';
import {
  componentTokens,
  durations,
  getInteractionRecipe,
  getStateLayerRecipe,
  springConfigs,
  pressScales,
  touchTargets,
} from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';
import { BlurView as DesignSystemBlurView } from './BlurView';
import {
  LiquidGlassCard,
  type LiquidGlassCardAccentPosition,
  type LiquidGlassCardTone,
} from './LiquidGlassCard';

// ============================================================================
// TYPES
// ============================================================================

export type CardVariant =
  | 'surface'
  | 'glass'
  | 'elevated'
  | 'outlined'
  | 'flat'
  | 'glow'
  | 'gradient'
  | 'neon'
  // Legacy variants (mapped internally)
  | 'filled'
  | 'glassmorphism'
  | 'gradientBorder'
  | 'bold'
  | 'dark';

export type CardPadding = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type CardSpace = CardPadding | number;
export type GlowColor =
  | 'coral'
  | 'gold'
  | 'rose'
  | 'purple'
  | 'blue'
  | 'cyan'
  | 'success'
  | 'error'
  | 'primary'
  | 'secondary'
  | 'amber'
  | 'emerald'
  | 'indigo'
  | 'violet'
  | 'teal';
export type PressEffect = 'scale' | 'opacity' | 'lift' | 'bounce' | 'none';
export type CardAnimation = boolean | 'fadeIn' | 'slideUp' | 'scaleUp' | 'bounceIn' | 'zoomIn';
export type CardDensity = 'compact' | 'comfortable' | 'spacious';
export type CardLayoutPreset = 'default' | 'feature' | 'stat' | 'hero';
export type CardAccentPosition = 'top' | 'left' | 'right' | 'bottom';
export type CardMaterial = 'auto' | 'glass' | 'classic';
type ShadowSize = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// Legacy types kept for compatibility
export type { GradientName };

export interface SwipeAction {
  key: string;
  label: string;
  color?: string;
  icon?: React.ReactNode;
  onPress: () => void;
}

export interface CardProps {
  // Content
  children?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;

  // Image
  image?: ImageSourcePropType;
  imageHeight?: number;
  imagePosition?: 'top' | 'bottom' | 'left' | 'right';
  imageStyle?: StyleProp<ImageStyle>;

  // Variant & Style
  variant?: CardVariant;
  padding?: ResponsiveValue<CardPadding>;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>; // Legacy merged into style
  p?: CardSpace;
  px?: CardSpace;
  py?: CardSpace;
  pt?: CardSpace;
  pb?: CardSpace;
  pl?: CardSpace;
  pr?: CardSpace;
  m?: CardSpace;
  mx?: CardSpace;
  my?: CardSpace;
  mt?: CardSpace;
  mb?: CardSpace;
  ml?: CardSpace;
  mr?: CardSpace;

  // Visual
  glowColor?: GlowColor;
  gradient?: GradientName;
  blur?: number;
  glassOpacity?: number;
  shadow?: ShadowSize;
  bg?: string;
  borderColor?: string;
  borderWidth?: number;
  radius?: number;
  material?: CardMaterial;
  density?: ResponsiveValue<CardDensity>;
  layoutPreset?: ResponsiveValue<CardLayoutPreset>;
  accentColor?: string;
  accentPosition?: CardAccentPosition;
  flex?: number | boolean;
  flexBasis?: ViewStyle['flexBasis'];
  flexGrow?: number;
  flexShrink?: number;
  fullWidth?: boolean;
  aspectRatio?: ViewStyle['aspectRatio'];
  width?: ViewStyle['width'];
  height?: ViewStyle['height'];
  minHeight?: ViewStyle['minHeight'];
  minWidth?: ViewStyle['minWidth'];
  maxHeight?: ViewStyle['maxHeight'];
  maxWidth?: ViewStyle['maxWidth'];
  opacity?: number;
  overflow?: ViewStyle['overflow'];
  gap?: ViewStyle['gap'];
  borderStyle?: ViewStyle['borderStyle'];
  position?: ViewStyle['position'];
  top?: ViewStyle['top'];
  right?: ViewStyle['right'];
  bottom?: ViewStyle['bottom'];
  left?: ViewStyle['left'];
  zIndex?: ViewStyle['zIndex'];
  backfaceVisibility?: ViewStyle['backfaceVisibility'];
  transform?: ViewStyle['transform'];
  row?: boolean;
  alignSelf?: ViewStyle['alignSelf'];
  alignItems?: ViewStyle['alignItems'];
  justifyContent?: ViewStyle['justifyContent'];

  // States
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;

  // Interaction
  onPress?: () => void;
  onLongPress?: () => void;
  pressEffect?: PressEffect;
  haptic?: boolean;

  // Animation
  animate?: CardAnimation;
  animateDelay?: number;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: 'button' | 'link' | 'none';
  testID?: string;

  // Legacy props (mapped internally)
  interactive?: boolean;
  animatePress?: boolean;
  animationType?: 'scale' | 'opacity' | 'none';
  fadeInOnMount?: boolean;
  fadeInDuration?: number;
  shimmerEffect?: boolean;
  shimmerSpeed?: number;
  useErrorBoundary?: boolean;
  elevation?: number;
  blurAmount?: number;
  swipeActions?: SwipeAction[];
  swipeEnabled?: boolean;
  onSwipe?: (direction: 'left' | 'right') => void;
}

// ============================================================================
// VARIANT MAPPING (backward compat)
// ============================================================================

type ResolvedVariant =
  | 'surface'
  | 'glass'
  | 'elevated'
  | 'outlined'
  | 'flat'
  | 'glow'
  | 'gradient'
  | 'neon';

const VARIANT_MAP: Record<string, ResolvedVariant> = {
  // New variants
  surface: 'surface',
  glass: 'glass',
  elevated: 'elevated',
  outlined: 'outlined',
  flat: 'flat',
  glow: 'glow',
  gradient: 'gradient',
  neon: 'neon',
  // Legacy â†’ new
  filled: 'surface',
  glassmorphism: 'glass',
  gradientBorder: 'neon',
  bold: 'elevated',
  dark: 'elevated',
};

const resolveVariant = (v: CardVariant): ResolvedVariant => VARIANT_MAP[v] || 'surface';

const AUTO_GLASS_CARD_VARIANTS: ReadonlySet<CardVariant> = new Set([
  'surface',
  'filled',
  'glass',
  'glassmorphism',
  'outlined',
  'elevated',
]);

const isAutoGlassCardVariant = (rawVariant: CardVariant): boolean =>
  AUTO_GLASS_CARD_VARIANTS.has(rawVariant);

const resolveLiquidGlassTone = (
  variant: ResolvedVariant,
  layoutPreset: CardLayoutPreset,
  density: CardDensity
): LiquidGlassCardTone => {
  if (layoutPreset === 'hero' || variant === 'elevated') return 'hero';
  if (layoutPreset === 'stat' || density === 'compact') return 'tile';
  return 'panel';
};

const resolveLiquidGlassAccentPosition = (
  accentColor: string | undefined,
  accentEdge: CardAccentPosition
): LiquidGlassCardAccentPosition => (accentColor ? accentEdge : 'none');

function hasUnsafeLiquidGlassSurfaceStyle(styleProp?: StyleProp<ViewStyle>): boolean {
  const flattened = StyleSheet.flatten(styleProp) as ViewStyle | undefined;
  if (!flattened) return false;

  return (
    flattened.backgroundColor !== undefined ||
    flattened.borderColor !== undefined ||
    flattened.borderWidth !== undefined ||
    flattened.borderTopWidth !== undefined ||
    flattened.borderRightWidth !== undefined ||
    flattened.borderBottomWidth !== undefined ||
    flattened.borderLeftWidth !== undefined ||
    flattened.shadowColor !== undefined ||
    flattened.shadowOpacity !== undefined ||
    flattened.shadowRadius !== undefined ||
    flattened.elevation !== undefined
  );
}

// ============================================================================
// PADDING MAP
// ============================================================================

const PADDING_MAP: Record<CardPadding, number> = {
  none: 0,
  xs: spacing[2], // 8
  sm: componentTokens.card.compactPadding,
  md: componentTokens.card.contentPadding,
  lg: componentTokens.card.largePadding,
  xl: componentTokens.card.largePadding + spacing[2],
};

const DENSITY_PADDING_MAP: Record<CardDensity, Record<CardPadding, number>> = {
  compact: {
    none: 0,
    xs: spacing[1],
    sm: spacing[2],
    md: componentTokens.card.compactPadding,
    lg: componentTokens.card.contentPadding,
    xl: componentTokens.card.largePadding,
  },
  comfortable: PADDING_MAP,
  spacious: {
    none: 0,
    xs: spacing[3],
    sm: componentTokens.card.contentPadding,
    md: componentTokens.card.largePadding,
    lg: componentTokens.card.largePadding + spacing[2],
    xl: componentTokens.card.largePadding + spacing[4],
  },
};

const CARD_MIN_HEIGHT_MAP: Record<CardLayoutPreset, Record<CardDensity, number>> = {
  default: componentTokens.card.layoutMinHeight.default,
  feature: componentTokens.card.layoutMinHeight.feature,
  stat: componentTokens.card.layoutMinHeight.stat,
  hero: componentTokens.card.layoutMinHeight.hero,
};

const PRESET_RADIUS_OFFSET: Record<CardLayoutPreset, number> = {
  default: componentTokens.card.layoutRadiusOffset.default,
  feature: componentTokens.card.layoutRadiusOffset.feature,
  stat: componentTokens.card.layoutRadiusOffset.stat,
  hero: componentTokens.card.layoutRadiusOffset.hero,
};

const resolveLegacySpace = (value: CardSpace | undefined): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return PADDING_MAP[value];
  return spacing[value as keyof typeof spacing] ?? value;
};

// ============================================================================
// COMPONENT
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

const CardInternal = React.forwardRef<View, CardProps>((props, ref) => {
  const {
    children,
    header,
    footer,
    image,
    imageHeight = 200,
    imagePosition = 'top',
    imageStyle,
    variant: rawVariant = 'surface',
    padding: paddingProp = 'md',
    p,
    px,
    py,
    pt,
    pb,
    pl,
    pr,
    m,
    mx,
    my,
    mt,
    mb,
    ml,
    mr,
    style,
    containerStyle,
    glowColor = 'coral',
    gradient: gradientName = 'primary',
    blur: blurProp,
    glassOpacity: glassOpacityProp,
    shadow: shadowProp,
    bg,
    borderColor: borderColorProp,
    borderWidth: borderWidthProp,
    radius,
    material = 'auto',
    density: densityProp = 'comfortable',
    layoutPreset: layoutPresetProp = 'default',
    accentColor,
    accentPosition,
    flex,
    flexBasis,
    flexGrow,
    flexShrink,
    fullWidth,
    aspectRatio,
    width,
    height,
    minHeight,
    minWidth,
    maxHeight,
    maxWidth,
    opacity: opacityProp,
    overflow,
    gap,
    borderStyle: borderStyleProp,
    position,
    top,
    right,
    bottom,
    left,
    zIndex,
    backfaceVisibility,
    transform,
    row,
    alignSelf,
    alignItems,
    justifyContent,
    selected = false,
    disabled = false,
    loading = false,
    skeleton = false,
    onPress,
    onLongPress,
    pressEffect: pressEffectProp,
    haptic = true,
    animate: animateProp,
    animateDelay,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    testID,
    // Legacy props
    interactive,
    animatePress,
    animationType,
    fadeInOnMount,
    shimmerEffect,
    shimmerSpeed = 1000,
    elevation,
    blurAmount,
  } = props;

  const { theme } = useTheme();
  const { width: viewportWidth } = useResponsive();
  const { event: triggerHapticEvent } = useHaptic();
  const prefersReducedMotion = useReducedMotion();
  const { reduceTransparency, screenReader } = useAccessibilitySnapshot();
  const interaction = getInteractionRecipe('card');
  const stateRecipe = getStateLayerRecipe(disabled ? 'disabled' : loading ? 'loading' : 'default');
  const shouldAnimateMotion = !prefersReducedMotion && !screenReader;

  // Resolve variant
  const variant = resolveVariant(rawVariant);
  const resolvedDensity = resolveResponsiveValue(densityProp, viewportWidth) ?? 'comfortable';
  const resolvedLayoutPreset = resolveResponsiveValue(layoutPresetProp, viewportWidth) ?? 'default';
  const resolvedPaddingToken = resolveResponsiveValue(paddingProp, viewportWidth) ?? 'md';
  const resolvedCardMinHeight = CARD_MIN_HEIGHT_MAP[resolvedLayoutPreset][resolvedDensity];

  // Resolve interactivity
  const isInteractive = !!(onPress || onLongPress || interactive);

  // Resolve press effect
  const pressEffect = useMemo((): PressEffect => {
    if (pressEffectProp) return pressEffectProp;
    if (animationType === 'opacity') return 'opacity';
    if (animationType === 'none') return 'none';
    if (animatePress === false) return 'none';
    return 'scale';
  }, [pressEffectProp, animationType, animatePress]);

  // Resolve animate
  const animate = useMemo((): CardAnimation => {
    if (animateProp !== undefined) return animateProp;
    if (fadeInOnMount) return 'fadeIn';
    return false;
  }, [animateProp, fadeInOnMount]);

  // Resolve blur
  const blurValue = blurProp ?? blurAmount ?? blurIntensity.md;
  const glassOpacity = glassOpacityProp ?? opacity[50];

  // â”€â”€ Press Animation (Reanimated 60fps) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const pressProgress = useSharedValue(0);

  const handlePressIn = useCallback(() => {
    if (disabled || pressEffect === 'none') return;
    if (haptic) triggerHapticEvent('itemSelect');
    pressProgress.value = shouldAnimateMotion ? withSpring(1, interaction.spring) : 0;
  }, [
    disabled,
    haptic,
    interaction.spring,
    pressEffect,
    pressProgress,
    shouldAnimateMotion,
    triggerHapticEvent,
  ]);

  const handlePressOut = useCallback(() => {
    if (disabled || pressEffect === 'none') return;
    pressProgress.value = shouldAnimateMotion ? withSpring(0, interaction.spring) : 0;
  }, [disabled, interaction.spring, pressEffect, pressProgress, shouldAnimateMotion]);

  const handlePress = useCallback(() => {
    if (disabled || loading) return;
    onPress?.();
  }, [disabled, loading, onPress]);

  const pressAnimatedStyle = useAnimatedStyle(() => {
    const p = pressProgress.value;
    switch (pressEffect) {
      case 'scale':
        return { transform: [{ scale: 1 - p * (1 - interaction.pressScale) }] } as any;
      case 'lift':
        return {
          transform: [
            { scale: 1 - p * (1 - interaction.pressScale) },
            { translateY: -p * (spacing[0.5] || 2) },
          ],
          opacity: 1 - p * opacity[5],
        } as any;
      case 'opacity':
        return { opacity: 1 - p * opacity[25] } as any;
      case 'bounce':
        return { transform: [{ scale: 1 - p * (1 - pressScales.bouncy) }] } as any;
      default:
        return {} as any;
    }
  });

  // â”€â”€ Entrance Animation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const entering = useMemo(() => {
    if (!animate || !shouldAnimateMotion) return undefined;
    const delay = animateDelay ?? 0;
    if (animate === 'slideUp') {
      return FadeInUp.duration(durations.normal).springify().delay(delay);
    }
    if (animate === 'scaleUp') {
      return ReanimatedFadeIn.duration(durations.fast).delay(delay);
    }
    if (animate === 'bounceIn') {
      return FadeInUp.duration(durations.normal)
        .springify()
        .damping(springConfigs.bouncy.damping)
        .stiffness(springConfigs.bouncy.stiffness)
        .delay(delay);
    }
    if (animate === 'zoomIn') {
      return ReanimatedFadeIn.duration(durations.normal).delay(delay);
    }
    // true or 'fadeIn'
    return ReanimatedFadeIn.duration(durations.fast).delay(delay);
  }, [animate, animateDelay, shouldAnimateMotion]);

  // â”€â”€ Variant Styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const isGlass = variant === 'glass';
  const isGradient = variant === 'gradient';
  const isNeon = variant === 'neon';
  const isGlow = variant === 'glow';
  const isFlat = variant === 'flat';
  const isOutlined = variant === 'outlined';
  const accentEdge = accentPosition ?? (resolvedLayoutPreset === 'stat' ? 'left' : 'top');
  const hasUnsafeLiquidGlassVisualOverride =
    !!image ||
    !!bg ||
    borderColorProp !== undefined ||
    borderWidthProp !== undefined ||
    shadowProp !== undefined ||
    elevation !== undefined ||
    blurProp !== undefined ||
    blurAmount !== undefined ||
    glassOpacityProp !== undefined ||
    skeleton ||
    shimmerEffect ||
    isGradient ||
    isNeon ||
    isGlow ||
    isFlat ||
    hasUnsafeLiquidGlassSurfaceStyle(containerStyle) ||
    hasUnsafeLiquidGlassSurfaceStyle(style);
  const shouldUseLiquidGlassMaterial =
    material === 'glass' ||
    (material === 'auto' &&
      isAutoGlassCardVariant(rawVariant) &&
      !hasUnsafeLiquidGlassVisualOverride);
  const liquidGlassTone = resolveLiquidGlassTone(variant, resolvedLayoutPreset, resolvedDensity);
  const liquidGlassAccentPosition = resolveLiquidGlassAccentPosition(accentColor, accentEdge);

  // Whether to render inner highlight gradient (top-down white gradient for depth)
  const showInnerHighlight =
    !skeleton && (isGlass || variant === 'elevated' || isGradient || isNeon);
  // Whether to render edge highlight (top/left bright border for bevel)
  const showEdgeHighlight = !skeleton && (isGlass || variant === 'elevated' || isOutlined);

  const resolvedRadius =
    radius ??
    (variant === 'elevated' || variant === 'glass'
      ? componentTokens.card.radiusLarge
      : componentTokens.card.radius) + PRESET_RADIUS_OFFSET[resolvedLayoutPreset];
  const resolvedPadding =
    DENSITY_PADDING_MAP[resolvedDensity][resolvedPaddingToken] ?? PADDING_MAP.md;

  const glowShadow = useMemo(() => {
    if (!isGlow) return {};
    const cs = coloredShadows[glowColor as keyof typeof coloredShadows];
    return cs?.lg || coloredShadows.coral.lg;
  }, [isGlow, glowColor]);

  const resolvedShadow = useMemo((): ViewStyle => {
    // Explicit shadow prop takes priority
    if (shadowProp) {
      const themeShadows = theme.isDark ? theme.shadows : shadows;
      return (themeShadows as any)[shadowProp] || {};
    }
    // Elevation legacy prop
    if (elevation && elevation > 0) {
      return (theme.shadows as any)[`elevation${elevation}`] || theme.shadows.md || {};
    }
    // Variant defaults
    switch (variant) {
      case 'surface':
        return theme.isDark
          ? (theme.shadows as any)[resolvedLayoutPreset === 'hero' ? 'sm' : 'xs'] ||
              theme.shadows.sm ||
              {}
          : (shadows as any)[resolvedLayoutPreset === 'hero' ? 'sm' : 'xs'] || shadows.sm || {};
      case 'elevated':
        return theme.isDark ? theme.shadows.lg || {} : shadows.lg || {};
      case 'glass':
        return glassShadows.card || {};
      case 'glow':
        return glowShadow;
      case 'gradient':
        return theme.isDark ? theme.shadows.md || {} : shadows.md || {};
      case 'neon':
        return coloredShadows.primary.md || {};
      default:
        return {};
    }
  }, [shadowProp, elevation, variant, theme, glowShadow, resolvedLayoutPreset]);

  const containerStyles = useMemo((): ViewStyle => {
    const base: ViewStyle = {
      borderRadius: resolvedRadius,
      overflow: 'hidden' as const,
      opacity:
        opacityProp !== undefined
          ? opacityProp * stateRecipe.contentOpacity
          : stateRecipe.contentOpacity,
      minHeight: resolvedCardMinHeight,
    };

    // Background
    if (bg) {
      base.backgroundColor = bg;
    } else if (skeleton || shimmerEffect) {
      base.backgroundColor = theme.colors.surface.secondary;
    } else {
      switch (variant) {
        case 'surface':
          base.backgroundColor =
            resolvedLayoutPreset === 'hero'
              ? theme.colors.surface.primary
              : theme.colors.surface.secondary;
          break;
        case 'glass':
          base.backgroundColor = 'transparent';
          break;
        case 'elevated':
          base.backgroundColor = theme.colors.surface.primary;
          break;
        case 'outlined':
          base.backgroundColor = theme.colors.surface.primary;
          break;
        case 'flat':
          base.backgroundColor = 'transparent';
          break;
        case 'glow':
          base.backgroundColor = theme.colors.surface.secondary;
          break;
        case 'gradient':
          base.backgroundColor = 'transparent';
          break;
        case 'neon':
          base.backgroundColor = 'transparent';
          break;
      }
    }

    // Border
    if (borderColorProp) {
      base.borderWidth = borderWidthProp ?? borderWidth.thin;
      base.borderColor = borderColorProp;
    } else if (selected) {
      base.borderWidth = borderWidthProp ?? borderWidth.medium;
      base.borderColor = theme.colors.interactive.primary;
    } else {
      switch (variant) {
        case 'surface':
          base.borderWidth = borderWidthProp ?? borderWidth.thin;
          base.borderColor = withOpacity(
            theme.colors.border.secondary,
            theme.isDark ? opacity[40] : opacity[70]
          );
          break;
        case 'glass':
          base.borderWidth = borderWidthProp ?? borderWidth.thin;
          base.borderColor = withOpacity(theme.colors.border.secondary, opacity[50]);
          break;
        case 'outlined':
          base.borderWidth = borderWidthProp ?? borderWidth.thin;
          base.borderColor = theme.colors.border.primary;
          break;
        case 'glow': {
          const glowC = getGlowHex(glowColor, theme);
          base.borderWidth = borderWidthProp ?? borderWidth.thin;
          base.borderColor = withOpacity(glowC, opacity[20]);
          break;
        }
        case 'flat':
        case 'gradient':
        case 'neon':
          base.borderWidth = 0;
          base.borderColor = 'transparent';
          break;
        case 'elevated':
          base.borderWidth = borderWidthProp ?? borderWidth.thin;
          base.borderColor = theme.colors.border.secondary;
          break;
      }
    }

    // Shadow
    Object.assign(base, resolvedShadow);

    // Selected glow
    if (selected) {
      Object.assign(base, coloredShadows.primary.md);
    }

    // Flex
    if (flex === true) base.flex = 1;
    else if (typeof flex === 'number') base.flex = flex;
    if (flexBasis !== undefined) base.flexBasis = flexBasis;
    if (flexGrow !== undefined) base.flexGrow = flexGrow;
    if (flexShrink !== undefined) base.flexShrink = flexShrink;
    if (aspectRatio !== undefined) base.aspectRatio = aspectRatio;
    if (width !== undefined) base.width = width;
    if (height !== undefined) base.height = height;
    if (minHeight !== undefined) base.minHeight = minHeight;
    if (minWidth !== undefined) base.minWidth = minWidth;
    if (maxHeight !== undefined) base.maxHeight = maxHeight;
    if (maxWidth !== undefined) base.maxWidth = maxWidth;
    if (fullWidth) base.width = '100%';

    // Layout / legacy shorthands
    if (row) base.flexDirection = 'row';
    if (overflow !== undefined) base.overflow = overflow;
    if (gap !== undefined) base.gap = gap;
    if (borderStyleProp !== undefined) base.borderStyle = borderStyleProp;
    if (position !== undefined) base.position = position;
    if (top !== undefined) base.top = top;
    if (right !== undefined) base.right = right;
    if (bottom !== undefined) base.bottom = bottom;
    if (left !== undefined) base.left = left;
    if (zIndex !== undefined) base.zIndex = zIndex;
    if (backfaceVisibility !== undefined) base.backfaceVisibility = backfaceVisibility;
    if (transform !== undefined) base.transform = transform;
    if (alignSelf) base.alignSelf = alignSelf;
    if (alignItems) base.alignItems = alignItems;
    if (justifyContent) base.justifyContent = justifyContent;
    if (m !== undefined) base.margin = resolveLegacySpace(m);
    if (mx !== undefined) base.marginHorizontal = resolveLegacySpace(mx);
    if (my !== undefined) base.marginVertical = resolveLegacySpace(my);
    if (mt !== undefined) base.marginTop = resolveLegacySpace(mt);
    if (mb !== undefined) base.marginBottom = resolveLegacySpace(mb);
    if (ml !== undefined) base.marginLeft = resolveLegacySpace(ml);
    if (mr !== undefined) base.marginRight = resolveLegacySpace(mr);

    return base;
  }, [
    variant,
    theme,
    disabled,
    skeleton,
    shimmerEffect,
    bg,
    borderColorProp,
    borderWidthProp,
    selected,
    resolvedRadius,
    resolvedShadow,
    glowColor,
    flex,
    flexBasis,
    flexGrow,
    flexShrink,
    fullWidth,
    aspectRatio,
    width,
    height,
    minHeight,
    minWidth,
    maxHeight,
    maxWidth,
    opacityProp,
    row,
    overflow,
    gap,
    borderStyleProp,
    position,
    top,
    right,
    bottom,
    left,
    zIndex,
    backfaceVisibility,
    transform,
    alignSelf,
    alignItems,
    justifyContent,
    m,
    mx,
    my,
    mt,
    mb,
    ml,
    mr,
    resolvedCardMinHeight,
    resolvedLayoutPreset,
    stateRecipe.contentOpacity,
  ]);

  // â”€â”€ Content Styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const contentStyle = useMemo((): ViewStyle => {
    const s: ViewStyle = {};
    const basePadding = p !== undefined ? resolveLegacySpace(p) : resolvedPadding;
    if (basePadding !== undefined) s.padding = basePadding;
    if (px !== undefined) s.paddingHorizontal = resolveLegacySpace(px);
    if (py !== undefined) s.paddingVertical = resolveLegacySpace(py);
    if (pt !== undefined) s.paddingTop = resolveLegacySpace(pt);
    if (pb !== undefined) s.paddingBottom = resolveLegacySpace(pb);
    if (pl !== undefined) s.paddingLeft = resolveLegacySpace(pl);
    if (pr !== undefined) s.paddingRight = resolveLegacySpace(pr);
    if (row || imagePosition === 'left' || imagePosition === 'right') {
      s.flexDirection = 'row';
    }
    return s;
  }, [resolvedPadding, p, px, py, pt, pb, pl, pr, row, imagePosition]);

  // â”€â”€ Inner highlight gradient colors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const innerHighlightColors = useMemo(() => {
    if (!showInnerHighlight) return null;
    const highlightBase = theme.colors.text.onSecondary;
    const topOpacity = theme.isDark ? opacity[5] : opacity[10];
    const midOpacity = theme.isDark ? 0.02 : 0.03;
    // Elevated gets stronger highlight
    const multiplier = variant === 'elevated' ? 1.33 : 1;
    return [
      withOpacity(highlightBase, topOpacity * multiplier),
      withOpacity(highlightBase, midOpacity * multiplier),
      'transparent',
    ] as const;
  }, [showInnerHighlight, theme.isDark, theme.colors.text.onSecondary, variant]);

  // â”€â”€ Edge highlight â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const edgeHighlightStyle = useMemo((): ViewStyle | null => {
    if (!showEdgeHighlight) return null;
    const isDark = theme.isDark;
    const highlightColor = theme.colors.text.onSecondary;
    // Glass gets brighter edges
    const isGlassVar = variant === 'glass';
    return {
      ...StyleSheet.absoluteFillObject,
      borderRadius: resolvedRadius,
      borderTopWidth: borderWidth.hairline,
      borderTopColor: withOpacity(
        highlightColor,
        isDark ? (isGlassVar ? opacity[20] : opacity[10]) : isGlassVar ? opacity[30] : opacity[20]
      ),
      borderLeftWidth: borderWidth.hairline,
      borderLeftColor: withOpacity(
        highlightColor,
        isDark ? (isGlassVar ? opacity[10] : opacity[5]) : isGlassVar ? opacity[20] : opacity[10]
      ),
      borderRightWidth: borderWidth.hairline,
      borderRightColor: withOpacity(highlightColor, isDark ? 0.03 : opacity[5]),
      borderBottomWidth: 0,
    };
  }, [showEdgeHighlight, theme.isDark, theme.colors.text.onSecondary, variant, resolvedRadius]);

  // â”€â”€ Glow tint overlay â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const glowTintColors = useMemo(() => {
    if (!isGlow) return null;
    const c = getGlowHex(glowColor, theme);
    return [withOpacity(c, opacity[5]), 'transparent'] as const;
  }, [isGlow, glowColor, theme]);

  const accentTintColors = useMemo(() => {
    if (!accentColor) return null;
    return [
      withOpacity(accentColor, theme.isDark ? opacity[10] : opacity[6]),
      'transparent',
    ] as const;
  }, [accentColor, theme.isDark]);

  const accentRailStyle = useMemo((): ViewStyle | null => {
    if (!accentColor) return null;
    const thickness = resolvedLayoutPreset === 'hero' ? 3 : 2;
    const inset = resolvedLayoutPreset === 'hero' ? spacing[3] : spacing[2];
    const roundedRadius = thickness * 999;
    switch (accentEdge) {
      case 'left':
        return {
          position: 'absolute',
          left: spacing[1.5] || 6,
          top: inset,
          bottom: inset,
          width: thickness,
          borderRadius: roundedRadius,
          backgroundColor: accentColor,
        };
      case 'right':
        return {
          position: 'absolute',
          right: spacing[1.5] || 6,
          top: inset,
          bottom: inset,
          width: thickness,
          borderRadius: roundedRadius,
          backgroundColor: accentColor,
        };
      case 'bottom':
        return {
          position: 'absolute',
          left: inset,
          right: inset,
          bottom: spacing[1.5] || 6,
          height: thickness,
          borderRadius: roundedRadius,
          backgroundColor: accentColor,
        };
      case 'top':
      default:
        return {
          position: 'absolute',
          left: inset,
          right: inset,
          top: spacing[1.5] || 6,
          height: thickness,
          borderRadius: roundedRadius,
          backgroundColor: accentColor,
        };
    }
  }, [accentColor, accentEdge, resolvedLayoutPreset]);

  // â”€â”€ Header / Footer styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const headerStyle = useMemo(
    (): ViewStyle => ({
      paddingHorizontal: resolvedPadding,
      paddingVertical:
        resolvedDensity === 'compact' ? spacing[2] : componentTokens.card.compactPadding,
      borderBottomWidth: borderWidth.hairline,
      borderBottomColor: theme.colors.border.secondary,
    }),
    [resolvedDensity, resolvedPadding, theme]
  );

  const footerStyle = useMemo(
    (): ViewStyle => ({
      paddingHorizontal: resolvedPadding,
      paddingVertical:
        resolvedDensity === 'compact' ? spacing[2] : componentTokens.card.compactPadding,
      borderTopWidth: borderWidth.hairline,
      borderTopColor: theme.colors.border.secondary,
    }),
    [resolvedDensity, resolvedPadding, theme]
  );

  // â”€â”€ Loading overlay â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const loadingOverlayStyle = useMemo(
    (): ViewStyle => ({
      ...StyleSheet.absoluteFillObject,
      backgroundColor: withOpacity(theme.colors.background.primary, opacity[80]),
      justifyContent: 'center',
      alignItems: 'center',
    }),
    [theme]
  );

  // Side image width
  const sideImageWidth = spacing[32]; // 128px

  // â”€â”€ Render helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const renderImage = () => {
    if (!image) return null;
    return (
      <Image
        source={image}
        accessible={false}
        importantForAccessibility="no"
        style={[
          {
            width: imagePosition === 'left' || imagePosition === 'right' ? sideImageWidth : '100%',
            height: imageHeight,
          },
          imageStyle,
        ]}
        resizeMode="cover"
        testID={testID ? `${testID}-image` : undefined}
      />
    );
  };

  const renderSkeleton = () => {
    if (shimmerEffect) {
      return (
        <Shimmer
          width="100%"
          height="100%"
          duration={shimmerSpeed}
          baseColor={theme.colors.surface.secondary}
          highlightColor={theme.colors.surface.tertiary}
        />
      );
    }
    if (!skeleton) return null;
    return (
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: withOpacity(theme.colors.surface.tertiary, opacity[50]) },
        ]}
      />
    );
  };

  const renderContentBlock = () => (
    <>
      {imagePosition === 'top' && renderImage()}
      {header && <View style={headerStyle}>{header}</View>}
      <View style={contentStyle}>
        {imagePosition === 'left' && renderImage()}
        <View
          style={imagePosition === 'left' || imagePosition === 'right' ? styles.flex : undefined}
        >
          {children}
        </View>
        {imagePosition === 'right' && renderImage()}
      </View>
      {footer && <View style={footerStyle}>{footer}</View>}
      {imagePosition === 'bottom' && renderImage()}
    </>
  );

  const renderStateOverlays = () => (
    <>
      {loading && (
        <View accessible accessibilityLabel="Loading" style={loadingOverlayStyle}>
          <ActivityIndicator
            size="small"
            color={theme.colors.text.primary}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading card"
          />
        </View>
      )}
      {(skeleton || shimmerEffect) && !image && renderSkeleton()}
    </>
  );

  const renderInnerHighlight = () => {
    if (!innerHighlightColors) return null;
    return (
      <LinearGradient
        colors={[...innerHighlightColors]}
        locations={[0, 0.15, 0.4]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
        pointerEvents="none"
      />
    );
  };

  const renderEdgeHighlight = () => {
    if (!edgeHighlightStyle) return null;
    return <View style={edgeHighlightStyle} pointerEvents="none" />;
  };

  const renderAccentTint = () => {
    if (!accentTintColors) return null;
    return (
      <LinearGradient
        colors={[...accentTintColors]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
        pointerEvents="none"
      />
    );
  };

  const renderAccentRail = () => {
    if (!accentRailStyle) return null;
    return <View style={accentRailStyle} pointerEvents="none" />;
  };

  // â”€â”€ Card body â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const frameStyles = useMemo(
    () => [
      extractCardFrameStyle(containerStyles),
      extractCardFrameStyle(containerStyle),
      extractCardFrameStyle(style),
    ],
    [containerStyles, containerStyle, style]
  );

  const mergedStyle = useMemo(
    () => [
      extractCardSurfaceStyle(containerStyles),
      extractCardSurfaceStyle(containerStyle),
      extractCardSurfaceStyle(style),
    ],
    [containerStyles, containerStyle, style]
  );

  let cardBody: React.ReactNode;

  if (shouldUseLiquidGlassMaterial) {
    cardBody = (
      <LiquidGlassCard
        ref={ref}
        padding="none"
        radius={resolvedRadius}
        tone={liquidGlassTone}
        active={selected}
        disabled={disabled || loading}
        accentColor={accentColor}
        accentPosition={liquidGlassAccentPosition}
        style={frameStyles}
        testID={!isInteractive ? testID : undefined}
      >
        {renderContentBlock()}
        {renderStateOverlays()}
      </LiquidGlassCard>
    );
  } else if (isGlass) {
    const frostedGradient = theme.isDark
      ? (glassGradients?.glassDark ?? gradients.glassDark ?? gradients.primary)
      : (glassGradients?.glassLight ?? gradients.glassLight ?? gradients.primary);

    // â”€â”€â”€ Glass variant: BlurView â”€â”€â”€
    cardBody = (
      <DesignSystemBlurView
        customIntensity={blurValue}
        tint={theme.isDark ? 'dark' : 'light'}
        borderRadius={resolvedRadius}
        animated={shouldAnimateMotion}
        overlayColor={theme.colors.surface.secondary}
        overlayOpacity={reduceTransparency ? 0.18 : 0.08}
        style={[
          ...(isInteractive ? mergedStyle : [...frameStyles, ...mergedStyle]),
          {
            backgroundColor:
              glassOpacityProp != null
                ? withOpacity(theme.colors.surface.elevated, glassOpacity)
                : theme.colors.glass.background,
          },
        ]}
        ref={ref as any}
        testID={!isInteractive ? testID : undefined}
      >
        {/* Frosted overlay */}
        <LinearGradient
          colors={[...frostedGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
          pointerEvents="none"
        />
        {renderAccentTint()}
        {renderEdgeHighlight()}
        {renderAccentRail()}
        {renderContentBlock()}
        {renderStateOverlays()}
      </DesignSystemBlurView>
    );
  } else if (isNeon) {
    // â”€â”€â”€ Neon variant: Gradient border â”€â”€â”€
    const neonGradientColors = (gradients[gradientName] || gradients.primary) as unknown as [
      string,
      string,
      ...string[],
    ];
    const insetMargin = spacing[0.5] || 2;
    cardBody = (
      <View
        style={isInteractive ? mergedStyle : [...frameStyles, ...mergedStyle]}
        ref={ref}
        testID={!isInteractive ? testID : undefined}
      >
        {/* Gradient fill (becomes border via inset) */}
        <LinearGradient
          colors={neonGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
        />
        {/* Inner surface (creates the border gap) */}
        <View
          style={[
            StyleSheet.absoluteFillObject,
            {
              margin: insetMargin,
              borderRadius: resolvedRadius - insetMargin,
              backgroundColor: theme.colors.surface.primary,
            },
          ]}
        />
        {renderAccentTint()}
        {renderInnerHighlight()}
        {renderEdgeHighlight()}
        {renderAccentRail()}
        {renderContentBlock()}
        {renderStateOverlays()}
      </View>
    );
  } else {
    // â”€â”€â”€ All other variants â”€â”€â”€
    cardBody = (
      <View
        style={isInteractive ? mergedStyle : [...frameStyles, ...mergedStyle]}
        ref={ref}
        testID={!isInteractive ? testID : undefined}
      >
        {/* Gradient fill for gradient variant */}
        {isGradient && (
          <LinearGradient
            colors={
              (gradients[gradientName] || gradients.primary) as unknown as [
                string,
                string,
                ...string[],
              ]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
          />
        )}
        {renderAccentTint()}
        {/* Glow colored tint overlay */}
        {glowTintColors && (
          <LinearGradient
            colors={[...glowTintColors]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: resolvedRadius }]}
            pointerEvents="none"
          />
        )}
        {renderInnerHighlight()}
        {renderEdgeHighlight()}
        {renderAccentRail()}
        {renderContentBlock()}
        {renderStateOverlays()}
      </View>
    );
  }

  // â”€â”€ Wrap with Pressable if interactive â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (isInteractive) {
    const derivedAccessibilityLabel =
      accessibilityLabel ??
      (typeof header === 'string' || typeof header === 'number' ? String(header) : undefined) ??
      'Card';

    cardBody = (
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={onLongPress}
        hitSlop={spacing[2]}
        style={styles.interactiveFrame}
        disabled={disabled || loading}
        testID={testID}
        accessible
        accessibilityRole={accessibilityRole === 'none' ? undefined : accessibilityRole || 'button'}
        accessibilityLabel={derivedAccessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled, selected, busy: loading }}
        accessibilityLiveRegion={loading ? 'polite' : 'none'}
      >
        {cardBody}
      </Pressable>
    );
  }

  // â”€â”€ Wrap with animated view â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const needsAnimatedWrapper = isInteractive || entering;

  if (needsAnimatedWrapper) {
    const hasPressStyle = isInteractive && pressEffect !== 'none';

    // Separate layout animation from animated styles to avoid Reanimated
    // warning about opacity being overwritten by layout animation
    if (entering && hasPressStyle) {
      return (
        <AnimatedView entering={entering} style={frameStyles}>
          <AnimatedView style={pressAnimatedStyle}>{cardBody}</AnimatedView>
        </AnimatedView>
      );
    }

    return (
      <AnimatedView
        entering={entering}
        style={hasPressStyle ? [frameStyles, pressAnimatedStyle] : frameStyles}
      >
        {cardBody}
      </AnimatedView>
    );
  }

  return <>{cardBody}</>;
});

CardInternal.displayName = 'Card';

// ============================================================================
// EXPORTS
// ============================================================================

export const Card = React.memo(CardInternal) as typeof CardInternal;
export const CardBase = Card; // Legacy alias
export default Card;

// ============================================================================
// HELPERS
// ============================================================================

function getGlowHex(glowColor: GlowColor, theme: Theme): string {
  if (glowColor === 'primary') return theme.colors.interactive.primary;
  return (coloredShadowColors as Record<string, string>)[glowColor] || coloredShadowColors.coral;
}

const CARD_FRAME_STYLE_KEYS: ReadonlyArray<keyof ViewStyle> = [
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'flex',
  'flexBasis',
  'flexGrow',
  'flexShrink',
  'alignSelf',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'opacity',
  'transform',
];

function splitCardStyle(styleProp?: StyleProp<ViewStyle>): {
  frameStyle: ViewStyle;
  surfaceStyle: ViewStyle;
} {
  const flattened = StyleSheet.flatten(styleProp) as ViewStyle | undefined;
  if (!flattened) {
    return { frameStyle: {}, surfaceStyle: {} };
  }

  const frameStyle: ViewStyle = {};
  const mutableFrameStyle = frameStyle as Record<string, unknown>;
  const surfaceStyleRecord = { ...flattened } as Record<string, unknown>;

  for (const key of CARD_FRAME_STYLE_KEYS) {
    const value = flattened[key];
    if (value !== undefined) {
      mutableFrameStyle[key] = value;
      delete surfaceStyleRecord[key];
    }
  }

  return { frameStyle, surfaceStyle: surfaceStyleRecord as ViewStyle };
}

function extractCardFrameStyle(styleProp?: StyleProp<ViewStyle>): ViewStyle {
  return splitCardStyle(styleProp).frameStyle;
}

function extractCardSurfaceStyle(styleProp?: StyleProp<ViewStyle>): ViewStyle {
  return splitCardStyle(styleProp).surfaceStyle;
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  flex: { flex: 1 },
  interactiveFrame: {
    minHeight: touchTargets.minimum,
    width: '100%',
  },
});
