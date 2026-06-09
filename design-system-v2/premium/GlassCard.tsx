/**
 * Design System V2 - Glass Card Component
 *
 * Pure glassmorphism card with premium effects.
 *
 * Features:
 * - Multiple glass intensity levels
 * - Gradient border options
 * - Glow effects
 * - Animated hover/press states
 * - Frosted glass appearance
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useCallback, useMemo } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, ViewProps, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Rect, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { BlurView as SurfaceBlurView } from '../components/BlurView';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius as br, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type GlassIntensity = 'subtle' | 'light' | 'medium' | 'heavy' | 'frosted';
export type GlassTint = 'auto' | 'light' | 'dark' | 'chromatic';
export type GlowColor = 'none' | 'primary' | 'cyan' | 'indigo' | 'rose' | 'gold' | 'rainbow';
export type BorderStyle = 'none' | 'subtle' | 'gradient' | 'glow';

export interface GlassCardProps extends ViewProps {
  children: React.ReactNode;
  /** Glass blur intensity */
  intensity?: GlassIntensity;
  /** Tint color */
  tint?: GlassTint;
  /** Border radius */
  borderRadius?: number;
  /** Border style */
  border?: BorderStyle;
  /** Glow effect color */
  glow?: GlowColor;
  /** Glow intensity (0-1) */
  glowIntensity?: number;
  /** Card is pressable */
  onPress?: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Custom background opacity */
  backgroundOpacity?: number;
  /** Padding inside card */
  padding?: number;
  /** Animate on mount */
  animated?: boolean;
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 150,
  mass: 1,
};

// ============================================================================
// INTENSITY MAPPING
// ============================================================================

const INTENSITY_MAP: Record<GlassIntensity, { blur: number; opacity: number }> = {
  subtle: { blur: 20, opacity: 0.3 },
  light: { blur: 40, opacity: 0.4 },
  medium: { blur: 60, opacity: 0.5 },
  heavy: { blur: 80, opacity: 0.6 },
  frosted: { blur: 100, opacity: 0.7 },
};

// ============================================================================
// GRADIENT BORDER COMPONENT
// ============================================================================

interface GradientBorderProps {
  width: number;
  height: number;
  borderRadius: number;
  colors: string[];
  borderWidth?: number;
}

const GradientBorder: React.FC<GradientBorderProps> = ({
  width,
  height,
  borderRadius,
  colors,
  borderWidth = 1,
}) => {
  if (width === 0 || height === 0) return null;

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <SvgGradient id="borderGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          {colors.map((color, index) => (
            <Stop
              key={`${color}-${index}`}
              offset={`${(index / (colors.length - 1)) * 100}%`}
              stopColor={color}
            />
          ))}
        </SvgGradient>
      </Defs>
      <Rect
        x={borderWidth / 2}
        y={borderWidth / 2}
        width={width - borderWidth}
        height={height - borderWidth}
        rx={borderRadius}
        ry={borderRadius}
        fill="none"
        stroke="url(#borderGradient)"
        strokeWidth={borderWidth}
      />
    </Svg>
  );
};

// ============================================================================
// GLASS CARD COMPONENT
// ============================================================================

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  intensity = 'medium',
  tint = 'auto',
  borderRadius = br.xl,
  border = 'subtle',
  glow = 'none',
  glowIntensity = 0.5,
  onPress,
  disabled = false,
  backgroundOpacity,
  padding = spacing[4],
  animated = true,
  style,
  ...viewProps
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const scale = useSharedValue(1);
  const [layout, setLayout] = React.useState({ width: 0, height: 0 });
  const shouldAnimate = animated && !reduceMotion && !screenReader;

  // Get intensity values
  const { blur, opacity } = INTENSITY_MAP[intensity];
  const finalOpacity = backgroundOpacity ?? opacity;

  // Determine tint
  const blurTint = useMemo(() => {
    if (tint === 'auto') {
      return isDark ? 'dark' : 'light';
    }
    if (tint === 'chromatic') {
      return isDark ? 'dark' : 'light'; // Chromatic handled separately
    }
    return tint;
  }, [tint, isDark]);

  // Get glow colors
  const glowColors = useMemo(() => {
    switch (glow) {
      case 'primary':
        return [theme.colors.primary.main];
      case 'cyan':
        return [theme.colors.accent.cyan];
      case 'indigo':
        return [theme.colors.accent.indigo];
      case 'rose':
        return [theme.colors.accent.rose];
      case 'gold':
        return [theme.colors.accent.gold];
      case 'rainbow':
        return [
          theme.colors.accent.rose,
          theme.colors.accent.gold,
          theme.colors.accent.cyan,
          theme.colors.accent.indigo,
        ];
      default:
        return null;
    }
  }, [glow, theme]);
  const primaryGlowColor = glowColors?.[0] ?? theme.colors.primary.main;

  // Get border gradient colors
  const borderGradientColors = useMemo(() => {
    if (border === 'gradient') {
      return [theme.colors.primary.main, theme.colors.accent.cyan, theme.colors.accent.indigo];
    }
    if (border === 'glow' && glowColors) {
      return glowColors.length > 1 ? glowColors : [...glowColors, ...glowColors];
    }
    return null;
  }, [border, glowColors, theme]);

  // Press handlers
  const handlePressIn = useCallback(() => {
    if (!disabled && onPress) {
      if (!screenReader) {
        selection();
      }
      scale.value = shouldAnimate ? withSpring(0.98, SPRING_CONFIG) : 0.98;
    }
  }, [disabled, onPress, scale, screenReader, selection, shouldAnimate]);

  const handlePressOut = useCallback(() => {
    scale.value = shouldAnimate ? withSpring(1, SPRING_CONFIG) : 1;
  }, [scale, shouldAnimate]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Handle layout
  const handleLayout = useCallback((event: any) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  }, []);

  // Background color with opacity
  const backgroundColor = useMemo(() => {
    const baseColor = isDark ? theme.colors.surface.elevated : theme.colors.surface.primary;
    return withOpacity(baseColor, finalOpacity);
  }, [isDark, theme, finalOpacity]);

  // Chromatic effect overlay
  const chromaticOverlay = useMemo(() => {
    if (tint !== 'chromatic') return null;

    return (
      <LinearGradient
        colors={[
          withOpacity(theme.colors.accent.rose, 0.06),
          withOpacity(theme.colors.accent.cyan, 0.06),
          withOpacity(theme.colors.accent.indigo, 0.06),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
    );
  }, [tint, theme, borderRadius]);

  // Container styles
  const containerStyle: ViewStyle = {
    borderRadius,
    overflow: 'hidden',
    minHeight: touchTargets.minimum,
    ...(border === 'subtle' && {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark
        ? withOpacity(theme.colors.border.primary, 0.5)
        : withOpacity(theme.colors.border.primary, 0.38),
    }),
    // Glow effect: iOS uses colored shadows, Android uses colored border
    ...(glow !== 'none' &&
      glowColors &&
      Platform.select({
        ios: {
          shadowColor: primaryGlowColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: glowIntensity,
          shadowRadius: 20,
        },
        android: {
          // Android elevation doesn't support colored shadows
          // Use a colored border to simulate glow effect
          borderWidth: 1.5,
          borderColor: withOpacity(primaryGlowColor, glowIntensity * 0.6),
        },
      })),
  };

  const CardWrapper = onPress ? Pressable : View;

  const content = (
    <CardWrapper
      onPress={onPress}
      onPressIn={onPress ? handlePressIn : undefined}
      onPressOut={onPress ? handlePressOut : undefined}
      disabled={onPress ? disabled : undefined}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { disabled } : undefined}
      style={onPress ? style : undefined}
      {...viewProps}
    >
      <Animated.View
        style={[containerStyle, shouldAnimate && animatedStyle, onPress ? undefined : style]}
        onLayout={handleLayout}
      >
        {/* Blur layer */}
        <SurfaceBlurView
          customIntensity={blur}
          tint={blurTint}
          borderRadius={borderRadius}
          overlayOpacity={0.04}
          style={StyleSheet.absoluteFill}
        />

        {/* Background color layer */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor, borderRadius }]} />

        {/* Chromatic overlay */}
        {chromaticOverlay}

        {/* Gradient border */}
        {(border === 'gradient' || border === 'glow') && borderGradientColors && (
          <GradientBorder
            width={layout.width}
            height={layout.height}
            borderRadius={borderRadius}
            colors={borderGradientColors}
            borderWidth={border === 'glow' ? 2 : 1}
          />
        )}

        {/* Content */}
        <View style={{ padding }}>{children}</View>

        {/* Disabled overlay */}
        {disabled && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark ? withOpacity('#000000', 0.4) : withOpacity('#FFFFFF', 0.4),
                borderRadius,
              },
            ]}
          />
        )}
      </Animated.View>
    </CardWrapper>
  );

  return content;
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const FrostedGlassCard: React.FC<Omit<GlassCardProps, 'intensity'>> = (props) => (
  <GlassCard {...props} intensity="frosted" />
);

export const SubtleGlassCard: React.FC<Omit<GlassCardProps, 'intensity'>> = (props) => (
  <GlassCard {...props} intensity="subtle" />
);

export const GlowGlassCard: React.FC<Omit<GlassCardProps, 'glow' | 'border'>> = (props) => (
  <GlassCard {...props} glow="primary" border="glow" />
);

export const ChromaticGlassCard: React.FC<Omit<GlassCardProps, 'tint' | 'border'>> = (props) => (
  <GlassCard {...props} tint="chromatic" border="gradient" />
);

export const RainbowGlassCard: React.FC<Omit<GlassCardProps, 'glow' | 'border'>> = (props) => (
  <GlassCard {...props} glow="rainbow" border="glow" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  // No additional styles needed - all inline for flexibility
});

export default GlassCard;
