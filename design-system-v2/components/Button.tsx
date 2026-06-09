/**
 * Design System V2 - Button Component
 *
 * Premium interactive button with modern visual effects and animations.
 *
 * Features:
 * - Multiple variants (primary, secondary, outline, ghost, soft, danger, success, glass, link)
 * - Gradient backgrounds with 40+ gradient options
 * - Colored glow shadows with token-based colors
 * - Animated gradient borders
 * - 3D press effects with scale and translate
 * - Glass/frosted effect
 * - Entrance animations
 * - Shimmer loading effect
 * - Haptic feedback
 * - Icon support (left and right)
 * - Multiple sizes (xs, sm, md, lg, xl)
 * - Pill and rounded shapes
 * - Full accessibility support
 * - Full TypeScript types
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import { logger } from '../../shared/logger';

const log = logger.child('Button');

import React, { useMemo, useEffect, useRef, memo } from 'react';
import {
  AccessibilityRole,
  DimensionValue,
  Pressable,
  ViewStyle,
  StyleProp,
  ActivityIndicator,
  StyleSheet,
  GestureResponderEvent,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  interpolate,
  Extrapolation,
  runOnJS,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { BlurView as DesignSystemBlurView } from './BlurView';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { Ripple } from '../animations/effects/Ripple';
import {
  componentTokens,
  getInteractionRecipe,
  getStateLayerRecipe,
  spacing,
  SpacingKey,
  touchTargets,
} from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { gradients, GradientName } from '../tokens';
import { coloredShadows, getShadowForMode } from '../tokens';
import { blurIntensity } from '../tokens';
import { springConfigs, pressScales, durations } from '../tokens';
import { opacity } from '../tokens';
import { borderWidth as borderWidthTokens } from '../tokens';

type ColoredShadowSize = 'sm' | 'md' | 'lg' | 'xl';
type GradientColorTuple = [string, string, ...string[]];
type ButtonTransform = NonNullable<ViewStyle['transform']>;
type ButtonSpace = SpacingKey | number | string;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);
const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// TYPES
// ============================================================================

export type GlowColor = keyof typeof coloredShadows;

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'soft'
  | 'danger'
  | 'success'
  | 'warning'
  | 'glass'
  | 'glassPrimary'
  | 'glassSecondary'
  | 'link'
  | 'solid' // Legacy alias for primary
  | 'filled'; // Legacy alias for primary

type ResolvedButtonVariant =
  | 'glassPrimary'
  | 'glassSecondary'
  | 'glass'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'warning'
  | 'link';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type ButtonEntrance = 'none' | 'fadeIn' | 'slideUp' | 'zoomIn' | 'bounceIn';

export interface ButtonProps {
  // Content
  title?: string;
  label?: string; // Legacy alias
  icon?: IconName | React.ReactNode;
  leftIcon?: IconName | React.ReactNode; // Legacy alias
  iconRight?: IconName | React.ReactNode;
  rightIcon?: IconName | React.ReactNode; // Legacy alias
  iconPosition?: 'left' | 'right'; // Legacy icon placement control

  // Style
  variant?: ButtonVariant;
  size?: ButtonSize | 'small' | 'medium' | 'large'; // legacy aliases
  fullWidth?: boolean;
  rounded?: boolean;
  pill?: boolean;
  flex?: number; // Legacy layout helper
  flexGrow?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  minHeight?: DimensionValue;
  minWidth?: DimensionValue;
  maxWidth?: DimensionValue;
  opacity?: number;
  alignSelf?: ViewStyle['alignSelf'];
  alignItems?: ViewStyle['alignItems'];
  p?: ButtonSpace;
  px?: ButtonSpace;
  py?: ButtonSpace;
  m?: ButtonSpace;
  mx?: ButtonSpace;
  my?: ButtonSpace;
  mt?: ButtonSpace;
  mb?: ButtonSpace;
  ml?: ButtonSpace;
  mr?: ButtonSpace;
  radius?: number;
  bg?: string;
  borderColor?: string;
  borderWidth?: number;
  justifyContent?: ViewStyle['justifyContent'];
  style?: StyleProp<ViewStyle>;

  // Premium Effects
  gradient?: GradientName;
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal';
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: ColoredShadowSize;
  elevated?: boolean;
  animatedBorder?: boolean;
  animatedBorderColors?: string[];

  // Animation
  entrance?: ButtonEntrance;
  entranceDelay?: number;
  bounceOnPress?: boolean;
  scaleOnPress?: number;

  // State
  loading?: boolean;
  disabled?: boolean;
  shimmer?: boolean;

  // Events
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: () => void;

  // Advanced
  haptic?: boolean;
  ripple?: boolean;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  testID?: string;

  // Custom
  children?: React.ReactNode;
}

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

interface SizeConfig {
  paddingVertical: number;
  paddingHorizontal: number;
  fontSize: number;
  height: number;
  icon: number;
  borderRadius: number;
}

const sizeConfigs: Record<ButtonSize, SizeConfig> = {
  xs: {
    paddingVertical: componentTokens.button.sizes.xs.paddingVertical,
    paddingHorizontal: componentTokens.button.sizes.xs.paddingHorizontal,
    fontSize: componentTokens.button.sizes.xs.fontSize,
    height: componentTokens.button.sizes.xs.height,
    icon: componentTokens.button.sizes.xs.iconSize,
    borderRadius: componentTokens.button.sizes.xs.radius,
  },
  sm: {
    paddingVertical: componentTokens.button.sizes.sm.paddingVertical,
    paddingHorizontal: componentTokens.button.sizes.sm.paddingHorizontal,
    fontSize: componentTokens.button.sizes.sm.fontSize,
    height: componentTokens.button.sizes.sm.height,
    icon: componentTokens.button.sizes.sm.iconSize,
    borderRadius: componentTokens.button.sizes.sm.radius,
  },
  md: {
    paddingVertical: componentTokens.button.sizes.md.paddingVertical,
    paddingHorizontal: componentTokens.button.sizes.md.paddingHorizontal,
    fontSize: componentTokens.button.sizes.md.fontSize,
    height: componentTokens.button.sizes.md.height,
    icon: componentTokens.button.sizes.md.iconSize,
    borderRadius: componentTokens.button.sizes.md.radius,
  },
  lg: {
    paddingVertical: componentTokens.button.sizes.lg.paddingVertical,
    paddingHorizontal: componentTokens.button.sizes.lg.paddingHorizontal,
    fontSize: componentTokens.button.sizes.lg.fontSize,
    height: componentTokens.button.sizes.lg.height,
    icon: componentTokens.button.sizes.lg.iconSize,
    borderRadius: componentTokens.button.sizes.lg.radius,
  },
  xl: {
    paddingVertical: componentTokens.button.sizes.xl.paddingVertical,
    paddingHorizontal: componentTokens.button.sizes.xl.paddingHorizontal,
    fontSize: componentTokens.button.sizes.xl.fontSize,
    height: componentTokens.button.sizes.xl.height,
    icon: componentTokens.button.sizes.xl.iconSize,
    borderRadius: componentTokens.button.sizes.xl.radius,
  },
};

const getLabelLineHeight = (fontSize: number) =>
  Math.max(fontSize + 4, Math.round(fontSize * 1.25));

const getButtonSpace = (value: ButtonSpace | undefined): number | string | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  if (value === 'auto' || value.includes('%')) return value;
  return (spacing as Record<string, number>)[String(value)] ?? value;
};

const resolveButtonVariant = (variant: ButtonVariant): ResolvedButtonVariant => {
  if (variant === 'glass' || variant === 'glassPrimary' || variant === 'glassSecondary') {
    return variant;
  }
  if (
    variant === 'ghost' ||
    variant === 'danger' ||
    variant === 'success' ||
    variant === 'warning' ||
    variant === 'link'
  ) {
    return variant;
  }
  if (variant === 'secondary' || variant === 'outline' || variant === 'soft') {
    return 'glassSecondary';
  }
  return 'glassPrimary';
};

// ============================================================================
// SHIMMER COMPONENT
// ============================================================================

const Shimmer = memo<{
  width: number | string;
  height: number;
  shimmerColor?: string;
  animated?: boolean;
}>(({ width, height, shimmerColor, animated = true }) => {
  const shimmerPos = useSharedValue(0);
  const shimmerWidth = spacing[24];

  useEffect(() => {
    if (animated) {
      shimmerPos.value = withRepeat(
        withTiming(1, { duration: durations.glow, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      shimmerPos.value = 0;
    }

    return () => {
      cancelAnimation(shimmerPos);
    };
  }, [animated, shimmerPos]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(shimmerPos.value, [0, 1], [-shimmerWidth, shimmerWidth * 2]) },
    ],
  }));

  if (!animated) {
    return null;
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AnimatedView
        style={[
          {
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: shimmerWidth,
            backgroundColor: shimmerColor,
          },
          shimmerStyle,
        ]}
      />
    </View>
  );
});

Shimmer.displayName = 'ButtonShimmer';

// ============================================================================
// ANIMATED BORDER COMPONENT
// ============================================================================

interface AnimatedBorderProps {
  colors: GradientColorTuple;
  borderRadius: number;
  borderWidth: number;
  children: React.ReactNode;
}

const AnimatedBorder = memo<AnimatedBorderProps>(
  ({ colors, borderRadius, borderWidth, children }) => {
    const rotation = useSharedValue(0);

    useEffect(() => {
      rotation.value = withRepeat(
        withTiming(360, { duration: durations.wave, easing: Easing.linear }),
        -1,
        false
      );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${rotation.value}deg` }],
    }));

    return (
      <View style={{ borderRadius, overflow: 'hidden' }}>
        <AnimatedView
          style={[
            {
              position: 'absolute',
              top: -borderWidth * 2,
              left: -borderWidth * 2,
              right: -borderWidth * 2,
              bottom: -borderWidth * 2,
            },
            animatedStyle,
          ]}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </AnimatedView>
        <View
          style={{
            margin: borderWidth,
            borderRadius: borderRadius - borderWidth,
            overflow: 'hidden',
          }}
        >
          {children}
        </View>
      </View>
    );
  }
);

AnimatedBorder.displayName = 'AnimatedBorder';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Button Component
 *
 * Premium button with gradients, glow, and animations.
 *
 * @example
 * ```tsx
 * // Basic button
 * <Button title="Click me" onPress={handlePress} accessibilityRole="button" />
 *
 * // Gradient button with glow
 * <Button
 *   title="Premium"
 *   gradient="sunset"
 *   glow
 *   glowColor="coral"
 *   glowIntensity="lg"
 * />
 *
 * // Glass button
 * <Button title="Glass" variant="glass" />
 *
 * // With animated border
 * <Button
 *   title="Animated"
 *   animatedBorder
 *   animatedBorderColors={themeAwareBorderColors}
 * />
 *
 * // Success variant
 * <Button title="Success" variant="success" icon="check" />
 *
 * // With entrance animation
 * <Button title="Animated" entrance="bounceIn" entranceDelay={200} />
 *
 * // Shimmer loading
 * <Button title="Loading..." shimmer />
 * ```
 */
export const Button = memo<ButtonProps>(
  ({
    title,
    label,
    icon,
    leftIcon,
    iconRight,
    rightIcon,
    iconPosition = 'left',
    variant: variantProp = 'glassPrimary',
    size: sizeProp = 'md',
    fullWidth = false,
    rounded = false,
    pill = false,
    flex,
    flexGrow,
    width,
    height,
    minHeight,
    minWidth,
    maxWidth,
    opacity: opacityProp,
    alignSelf,
    alignItems,
    p,
    px,
    py,
    m,
    mx,
    my,
    mt,
    mb,
    ml,
    mr,
    radius,
    bg,
    borderColor,
    borderWidth,
    justifyContent,
    style,
    // Premium effects
    gradient,
    gradientDirection = 'horizontal',
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',
    elevated = false,
    animatedBorder = false,
    animatedBorderColors,
    // Animation
    entrance = 'none',
    entranceDelay = 0,
    bounceOnPress = true,
    scaleOnPress,
    // State
    loading = false,
    disabled = false,
    shimmer = false,
    // Events
    onPress,
    onLongPress,
    // Advanced
    haptic = true,
    ripple = true,
    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole = 'button',
    testID,
    // Custom
    children,
  }) => {
    const { theme } = useTheme();
    const { trigger: hapticTrigger } = useHaptic();
    const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
    const interaction = getInteractionRecipe('button');
    const isMounted = useRef(true);
    const shouldAnimateVisuals = !reduceMotion && !screenReader;
    const variant = resolveButtonVariant(variantProp);
    const isGlassButtonVariant =
      variant === 'glass' ||
      variant === 'glassPrimary' ||
      variant === 'glassSecondary' ||
      variant === 'ghost';
    const isGlassActionVariant = variant === 'glassPrimary' || variant === 'glassSecondary';
    const size =
      sizeProp === 'small'
        ? 'sm'
        : sizeProp === 'medium'
          ? 'md'
          : sizeProp === 'large'
            ? 'lg'
            : sizeProp;
    const resolvedTitle = title ?? label;
    const resolvedLeftIcon = iconPosition === 'right' ? leftIcon : (icon ?? leftIcon);
    const resolvedRightIcon =
      iconRight ?? rightIcon ?? (iconPosition === 'right' ? icon : undefined);
    // Fallback to 'md' if invalid size is passed (e.g., 'small' instead of 'sm')
    const config = sizeConfigs[size] || sizeConfigs.md;
    const contentFontSize =
      variant === 'glassPrimary'
        ? config.fontSize
        : isGlassActionVariant
          ? Math.max(
              config.fontSize - componentTokens.button.glassAction.compactFontStep,
              sizeConfigs.sm.fontSize
            )
          : config.fontSize;
    const contentIconSize =
      variant === 'glassPrimary'
        ? config.icon
        : isGlassActionVariant
          ? Math.max(
              config.icon - componentTokens.button.glassAction.compactIconStep,
              sizeConfigs.sm.icon
            )
          : config.icon;
    const stateRecipe = getStateLayerRecipe(
      disabled ? 'disabled' : loading ? 'loading' : 'default'
    );
    const resolvedScaleOnPress = scaleOnPress ?? interaction.pressScale;
    const verticalHitSlop = Math.max(0, Math.round((touchTargets.minimum - config.height) / 2));
    const transparentSurface = withOpacity(theme.colors.text.primary, opacity[0]);

    // Dev warning for invalid size
    if (__DEV__ && !sizeConfigs[size]) {
      log.warn(
        `[Button] Invalid size "${sizeProp}". Valid sizes: xs, sm, md, lg, xl (or small/medium/large aliases). Falling back to "md".`
      );
    }

    // Animation Values
    const scale = useSharedValue(entrance === 'none' ? 1 : 0);
    const opacityAnim = useSharedValue(entrance === 'none' ? 1 : 0);
    const translateY = useSharedValue(entrance === 'slideUp' ? 20 : 0);
    const pressScale = useSharedValue(1);
    const pressTranslateY = useSharedValue(0);

    // Cleanup animations on unmount
    useEffect(() => {
      isMounted.current = true;
      return () => {
        isMounted.current = false;
        cancelAnimation(scale);
        cancelAnimation(opacityAnim);
        cancelAnimation(translateY);
        cancelAnimation(pressScale);
        cancelAnimation(pressTranslateY);
      };
    }, []);

    // Entrance animation
    useEffect(() => {
      if (entrance === 'none' || !shouldAnimateVisuals) {
        scale.value = 1;
        opacityAnim.value = 1;
        translateY.value = 0;
        return;
      }

      const delay = entranceDelay;

      switch (entrance) {
        case 'fadeIn':
          opacityAnim.value = withDelay(delay, withTiming(1, { duration: durations.normal }));
          scale.value = 1;
          break;
        case 'slideUp':
          opacityAnim.value = withDelay(delay, withTiming(1, { duration: durations.normal }));
          translateY.value = withDelay(delay, withSpring(0, springConfigs.button));
          scale.value = 1;
          break;
        case 'zoomIn':
          opacityAnim.value = withDelay(delay, withTiming(1, { duration: durations.normal }));
          scale.value = withDelay(delay, withSpring(1, springConfigs.button));
          break;
        case 'bounceIn':
          opacityAnim.value = withDelay(delay, withTiming(1, { duration: durations.fast }));
          scale.value = withDelay(
            delay,
            withSequence(
              withTiming(1.1, { duration: durations.quick }),
              withSpring(1, springConfigs.bouncy)
            )
          );
          break;
      }
    }, [entrance, entranceDelay, opacityAnim, scale, shouldAnimateVisuals, translateY]);

    // Get glow shadow style
    const glowShadow = useMemo(() => {
      if (!glow || !coloredShadows[glowColor]) return {};
      const level: ColoredShadowSize = glowIntensity ?? 'md';
      return coloredShadows[glowColor][level] ?? {};
    }, [glow, glowColor, glowIntensity]);

    // Handlers
    const handlePressIn = () => {
      if (disabled || loading || !isMounted.current) return;
      const effectiveScaleOnPress =
        variant === 'ghost' || isGlassActionVariant ? pressScales.light : resolvedScaleOnPress;
      if (bounceOnPress && shouldAnimateVisuals) {
        pressScale.value = withSpring(effectiveScaleOnPress, interaction.spring);
      }
      if (elevated && shouldAnimateVisuals) {
        pressTranslateY.value = withTiming(2, { duration: durations.fastest });
      }
      if (haptic) runOnJS(hapticTrigger)('light');
    };

    const handlePressOut = () => {
      if (disabled || loading || !isMounted.current) return;
      if (!shouldAnimateVisuals) {
        pressScale.value = 1;
        pressTranslateY.value = 0;
        return;
      }
      if (bounceOnPress) {
        pressScale.value = withSpring(1, springConfigs.buttonRelease);
      }
      if (elevated) {
        pressTranslateY.value = withTiming(0, { duration: durations.fastest });
      }
    };

    // Animated styles
    const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      opacity: opacityAnim.value,
      transform: [
        { scale: scale.value * pressScale.value },
        { translateY: translateY.value + pressTranslateY.value },
      ] as ButtonTransform,
    }));

    // Variant styles
    const variantStyles = useMemo(() => {
      const colors = theme.colors;

      if (gradient) {
        return {
          bg: transparentSurface,
          text: colors.text.onSecondary,
          border: transparentSurface,
        };
      }

      switch (variant) {
        case 'ghost':
          return {
            bg: withOpacity(colors.text.primary, opacity[5]),
            text: colors.text.primary,
            border: transparentSurface,
          };
        case 'danger':
          return {
            bg: colors.semantic.error,
            text: colors.text.inverse,
            border: transparentSurface,
          };
        case 'success':
          return {
            bg: colors.semantic.success,
            text: colors.text.inverse,
            border: transparentSurface,
          };
        case 'warning':
          return {
            bg: colors.semantic.warning,
            text: colors.text.primary,
            border: transparentSurface,
          };
        case 'glass':
          return {
            bg: transparentSurface,
            text: colors.text.primary,
            border: withOpacity(colors.border.primary, opacity[25]),
          };
        case 'glassPrimary':
          return {
            bg: withOpacity(colors.interactive.primary, theme.isDark ? opacity[30] : opacity[20]),
            text: theme.isDark ? colors.text.primary : colors.interactive.primary,
            border: withOpacity(
              colors.interactive.primary,
              theme.isDark ? opacity[50] : opacity[60]
            ),
          };
        case 'glassSecondary':
          return {
            bg: withOpacity(colors.surface.elevated, theme.isDark ? opacity[25] : opacity[50]),
            text: colors.interactive.primary,
            border: withOpacity(
              colors.interactive.primary,
              theme.isDark ? opacity[15] : opacity[20]
            ),
          };
        case 'link':
          return {
            bg: transparentSurface,
            text: colors.text.link,
            border: transparentSurface,
          };
        default:
          return {
            bg: colors.interactive.primary,
            text: colors.primary.contrast,
            border: transparentSurface,
          };
      }
    }, [variant, theme, gradient, transparentSurface]);

    // Determine border radius
    const getBorderRadius = () => {
      if (radius !== undefined) return radius;
      if (pill) return config.height / 2;
      if (rounded) return config.height / 2;
      return config.borderRadius;
    };

    // Gradient direction props
    const gradientProps = useMemo(() => {
      switch (gradientDirection) {
        case 'vertical':
          return { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
        case 'diagonal':
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };
        case 'horizontal':
        default:
          return { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };
      }
    }, [gradientDirection]);

    // Base container style
    const containerStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: alignItems ?? 'center',
      justifyContent: justifyContent ?? 'center',
      backgroundColor:
        bg ??
        (gradient
          ? transparentSurface
          : disabled
            ? theme.colors.interactive.disabled
            : variantStyles.bg),
      borderColor: borderColor ?? (disabled ? theme.colors.border.disabled : variantStyles.border),
      borderWidth: borderWidth ?? (isGlassButtonVariant ? borderWidthTokens.thin : 0),
      borderRadius: getBorderRadius(),
      paddingVertical:
        p !== undefined
          ? (getButtonSpace(p) as number)
          : py !== undefined
            ? (getButtonSpace(py) as number)
            : config.paddingVertical,
      paddingHorizontal:
        p !== undefined
          ? (getButtonSpace(p) as number)
          : px !== undefined
            ? (getButtonSpace(px) as number)
            : config.paddingHorizontal,
      minHeight: minHeight ?? height ?? config.height,
      minWidth,
      maxWidth,
      width: fullWidth ? '100%' : width,
      opacity:
        opacityProp !== undefined
          ? opacityProp * stateRecipe.contentOpacity
          : stateRecipe.contentOpacity,
      overflow: 'hidden',
      ...(variant === 'glassPrimary' && !disabled ? getShadowForMode('md', theme.isDark) : {}),
      ...(variant === 'glassSecondary' && !disabled ? getShadowForMode('sm', theme.isDark) : {}),
      ...(glow && !disabled ? glowShadow : {}),
      ...(elevated && !glow && !disabled ? getShadowForMode('md', theme.isDark) : {}),
    };

    // Render button content
    const renderContent = () => (
      <>
        {/* Inner highlight for depth */}
        {(gradient || isGlassActionVariant) && !disabled && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { overflow: 'hidden', borderRadius: getBorderRadius() },
            ]}
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <LinearGradient
              colors={[
                withOpacity(
                  variantStyles.text,
                  variant === 'glassPrimary'
                    ? componentTokens.button.glassAction.highlightOpacity.primary
                    : isGlassActionVariant
                      ? componentTokens.button.glassAction.highlightOpacity.secondary
                      : componentTokens.button.glassAction.highlightOpacity.standard
                ),
                withOpacity(
                  variantStyles.text,
                  componentTokens.button.glassAction.highlightOpacity.fade
                ),
                withOpacity(variantStyles.text, opacity[0]),
              ]}
              start={componentTokens.button.glassAction.highlightGradientStart}
              end={componentTokens.button.glassAction.highlightGradientEnd}
              style={styles.glassActionHighlight}
            />
          </View>
        )}

        {/* Shimmer Effect */}
        {shimmer && !disabled && (
          <Shimmer
            width="100%"
            height={config.height}
            shimmerColor={withOpacity(theme.colors.text.onSecondary, opacity[30])}
            animated={shouldAnimateVisuals}
          />
        )}

        {/* Ripple Effect */}
        {ripple &&
          !disabled &&
          !loading &&
          variant !== 'link' &&
          variant !== 'ghost' &&
          !gradient && (
            <View
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <Ripple
                rippleColor={
                  isGlassButtonVariant ? theme.colors.primary.main : theme.colors.text.onSecondary
                }
                rippleOpacity={isGlassButtonVariant ? opacity[10] : opacity[20]}
              >
                <View style={{ flex: 1 }} />
              </Ripple>
            </View>
          )}

        {/* Content */}
        {loading ? (
          <>
            <ActivityIndicator
              color={variantStyles.text}
              size="small"
              style={resolvedTitle || children ? { marginRight: spacing[2] } : undefined}
            />
            {resolvedTitle && (
              <Text
                size={contentFontSize}
                lineHeight={getLabelLineHeight(contentFontSize)}
                weight="semibold"
                color={variantStyles.text}
                style={{ letterSpacing: 0, includeFontPadding: false }}
              >
                {resolvedTitle}
              </Text>
            )}
            {!resolvedTitle && children}
          </>
        ) : (
          <>
            {/* Left Icon */}
            {resolvedLeftIcon && (
              <View style={{ marginRight: resolvedTitle || children ? spacing[2] : 0 }}>
                {typeof resolvedLeftIcon === 'string' ? (
                  <Icon
                    name={resolvedLeftIcon as IconName}
                    size={contentIconSize}
                    color={variantStyles.text}
                  />
                ) : (
                  resolvedLeftIcon
                )}
              </View>
            )}

            {/* Text Title */}
            {resolvedTitle && (
              <Text
                size={contentFontSize}
                lineHeight={getLabelLineHeight(contentFontSize)}
                weight="semibold"
                color={variantStyles.text}
                style={{ letterSpacing: 0, includeFontPadding: false }}
              >
                {resolvedTitle}
              </Text>
            )}

            {/* Right Icon */}
            {resolvedRightIcon && (
              <View style={{ marginLeft: resolvedTitle || children ? spacing[2] : 0 }}>
                {typeof resolvedRightIcon === 'string' ? (
                  <Icon
                    name={resolvedRightIcon as IconName}
                    size={contentIconSize}
                    color={variantStyles.text}
                  />
                ) : (
                  resolvedRightIcon
                )}
              </View>
            )}

            {/* Children */}
            {children &&
              (typeof children === 'string' ? (
                <Text
                  size={contentFontSize}
                  lineHeight={getLabelLineHeight(contentFontSize)}
                  weight="semibold"
                  color={variantStyles.text}
                  style={{ letterSpacing: 0, includeFontPadding: false }}
                >
                  {children}
                </Text>
              ) : (
                children
              ))}
          </>
        )}
      </>
    );

    // Render inner content based on variant
    const renderInnerContent = () => {
      // Glass variant
      if (isGlassButtonVariant) {
        return (
          <DesignSystemBlurView
            customIntensity={isGlassActionVariant ? blurIntensity.lg : blurIntensity.md}
            tint={theme.isDark ? 'dark' : 'light'}
            overlayColor={theme.colors.glass.background}
            overlayOpacity={
              variant === 'glassPrimary'
                ? reduceTransparency
                  ? componentTokens.button.glassAction.overlayOpacity.primaryReduced
                  : componentTokens.button.glassAction.overlayOpacity.primary
                : isGlassActionVariant
                  ? reduceTransparency
                    ? componentTokens.button.glassAction.overlayOpacity.secondaryReduced
                    : componentTokens.button.glassAction.overlayOpacity.secondary
                  : reduceTransparency
                    ? componentTokens.button.glassAction.overlayOpacity.defaultReduced
                    : componentTokens.button.glassAction.overlayOpacity.default
            }
            borderRadius={getBorderRadius()}
            animated={shouldAnimateVisuals}
            style={containerStyle}
          >
            {renderContent()}
          </DesignSystemBlurView>
        );
      }

      // Gradient variant
      if (gradient) {
        const gradientColors = (gradients[gradient] ||
          gradients.sunset) as unknown as GradientColorTuple;

        return (
          <LinearGradient colors={gradientColors} {...gradientProps} style={containerStyle}>
            {renderContent()}
          </LinearGradient>
        );
      }

      // Standard variant
      return <View style={containerStyle}>{renderContent()}</View>;
    };

    // Wrap with animated border if needed
    const buttonContent = animatedBorder
      ? (() => {
          const fallbackAurora = gradients.aurora?.[0] || theme.colors.interactive.primary;
          const borderColors = (animatedBorderColors || [
            ...(gradients.aurora || [
              theme.colors.interactive.primary,
              theme.colors.interactive.secondary,
              theme.colors.semantic.info,
            ]),
            fallbackAurora,
          ]) as GradientColorTuple;
          return (
            <AnimatedBorder colors={borderColors} borderRadius={getBorderRadius()} borderWidth={2}>
              {renderInnerContent()}
            </AnimatedBorder>
          );
        })()
      : renderInnerContent();

    // Wrap Pressable in AnimatedView to avoid transform conflicts with layout animations
    return (
      <AnimatedView
        style={[
          animatedStyle,
          fullWidth ? { width: '100%' } : null,
          width !== undefined ? { width } : null,
          maxWidth !== undefined ? { maxWidth } : null,
          flex !== undefined ? { flex } : null,
          flexGrow !== undefined ? { flexGrow } : null,
          alignSelf !== undefined ? { alignSelf } : null,
          m !== undefined ? { margin: getButtonSpace(m) as ViewStyle['margin'] } : null,
          mx !== undefined
            ? { marginHorizontal: getButtonSpace(mx) as ViewStyle['marginHorizontal'] }
            : null,
          my !== undefined
            ? { marginVertical: getButtonSpace(my) as ViewStyle['marginVertical'] }
            : null,
          mt !== undefined ? { marginTop: getButtonSpace(mt) as ViewStyle['marginTop'] } : null,
          mb !== undefined
            ? { marginBottom: getButtonSpace(mb) as ViewStyle['marginBottom'] }
            : null,
          ml !== undefined ? { marginLeft: getButtonSpace(ml) as ViewStyle['marginLeft'] } : null,
          mr !== undefined ? { marginRight: getButtonSpace(mr) as ViewStyle['marginRight'] } : null,
          style,
        ]}
      >
        <Pressable
          style={fullWidth ? { width: '100%' } : undefined}
          hitSlop={{
            top: verticalHitSlop,
            bottom: verticalHitSlop,
            left: spacing[2],
            right: spacing[2],
          }}
          onPress={disabled || loading ? undefined : onPress}
          onLongPress={disabled || loading ? undefined : onLongPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          accessibilityRole={accessibilityRole}
          accessibilityLabel={accessibilityLabel || resolvedTitle}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ disabled: disabled || loading, busy: loading }}
          accessibilityLiveRegion={loading ? 'polite' : 'none'}
          testID={testID}
        >
          {buttonContent}
        </Pressable>
      </AnimatedView>
    );
  }
);

Button.displayName = 'Button';

const styles = StyleSheet.create({
  glassActionHighlight: {
    position: 'absolute',
    ...componentTokens.button.glassAction.highlightStyle,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default Button;
