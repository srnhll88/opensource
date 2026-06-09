/**
 * Design System V2 - Neon Button Component
 *
 * Glowing neon button with cyberpunk aesthetics.
 *
 * Features:
 * - Animated neon glow effect
 * - Multiple color options
 * - Pulse animation
 * - Flicker effect
 * - Text glow
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useCallback, useMemo, useEffect } from 'react';
import { Text, Pressable, StyleSheet, View, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  interpolate,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, typography, iconSize, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import Icon from '../components/Icon';

// ============================================================================
// TYPES
// ============================================================================

export type NeonColor =
  | 'cyan'
  | 'rose'
  | 'indigo'
  | 'gold'
  | 'green'
  | 'purple'
  | 'orange'
  | 'white';
export type NeonSize = 'sm' | 'md' | 'lg' | 'xl';
export type NeonVariant = 'solid' | 'outline' | 'ghost';

export interface NeonButtonProps {
  children?: React.ReactNode;
  label?: string;
  color?: NeonColor;
  size?: NeonSize;
  variant?: NeonVariant;
  icon?: string;
  iconPosition?: 'left' | 'right';
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Enable pulse animation */
  pulse?: boolean;
  /** Enable flicker effect */
  flicker?: boolean;
  /** Glow intensity (0-1) */
  glowIntensity?: number;
  /** Full width button */
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 12,
  stiffness: 180,
  mass: 1,
};

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

const SIZE_CONFIG: Record<
  NeonSize,
  {
    paddingV: number;
    paddingH: number;
    fontSize: number;
    iconSize: number;
    borderRadius: number;
    borderWidth: number;
  }
> = {
  sm: {
    paddingV: spacing[2],
    paddingH: spacing[3],
    fontSize: typography.fontSize.sm,
    iconSize: iconSize.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  md: {
    paddingV: spacing[3],
    paddingH: spacing[4],
    fontSize: typography.fontSize.md,
    iconSize: iconSize.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
  },
  lg: {
    paddingV: spacing[4],
    paddingH: spacing[6],
    fontSize: typography.fontSize.lg,
    iconSize: iconSize.xl,
    borderRadius: borderRadius.xl,
    borderWidth: 2.5,
  },
  xl: {
    paddingV: spacing[5],
    paddingH: spacing[8],
    fontSize: typography.fontSize.xl,
    iconSize: iconSize['2xl'],
    borderRadius: borderRadius['2xl'],
    borderWidth: 3,
  },
};

// ============================================================================
// COLOR CONFIGURATION
// ============================================================================

const getNeonColors = (color: NeonColor, theme: any) => {
  const colorMap: Record<NeonColor, { main: string; light: string; dark: string }> = {
    cyan: {
      main: theme.colors.accent.cyan,
      light: '#00FFFF',
      dark: '#008B8B',
    },
    rose: {
      main: theme.colors.accent.rose,
      light: '#FF69B4',
      dark: '#C71585',
    },
    indigo: {
      main: theme.colors.accent.indigo,
      light: '#9370DB',
      dark: '#4B0082',
    },
    gold: {
      main: theme.colors.accent.gold,
      light: '#FFD700',
      dark: '#B8860B',
    },
    green: {
      main: theme.colors.semantic.success,
      light: '#00FF00',
      dark: '#228B22',
    },
    purple: {
      main: '#A855F7',
      light: '#E879F9',
      dark: '#7C3AED',
    },
    orange: {
      main: '#F97316',
      light: '#FB923C',
      dark: '#EA580C',
    },
    white: {
      main: '#FFFFFF',
      light: '#FFFFFF',
      dark: '#E5E5E5',
    },
  };

  return colorMap[color];
};

// ============================================================================
// NEON BUTTON COMPONENT
// ============================================================================

export const NeonButton: React.FC<NeonButtonProps> = ({
  children,
  label,
  color = 'cyan',
  size = 'md',
  variant = 'solid',
  icon,
  iconPosition = 'left',
  onPress,
  disabled = false,
  loading = false,
  pulse = false,
  flicker = false,
  glowIntensity = 0.6,
  fullWidth = false,
  style,
  textStyle,
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(glowIntensity);
  const flickerOpacity = useSharedValue(1);
  const shouldAnimate = !reduceMotion && !screenReader;

  const sizeConfig = SIZE_CONFIG[size];
  const neonColors = getNeonColors(color, theme);

  // Pulse animation
  useEffect(() => {
    if (pulse && !disabled && shouldAnimate) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(glowIntensity * 0.5, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(glowIntensity, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      cancelAnimation(glowOpacity);
      glowOpacity.value = withTiming(glowIntensity, { duration: 200 });
    }

    return () => cancelAnimation(glowOpacity);
  }, [pulse, disabled, glowIntensity, shouldAnimate, glowOpacity]);

  // Flicker animation
  useEffect(() => {
    if (flicker && !disabled && shouldAnimate) {
      const flickerSequence = () => {
        flickerOpacity.value = withSequence(
          withTiming(0.7, { duration: 50 }),
          withTiming(1, { duration: 50 }),
          withDelay(
            Math.random() * 3000 + 1000,
            withSequence(
              withTiming(0.5, { duration: 30 }),
              withTiming(1, { duration: 30 }),
              withTiming(0.8, { duration: 30 }),
              withTiming(1, { duration: 30 })
            )
          )
        );
      };

      flickerSequence();
      const interval = setInterval(flickerSequence, 4000 + Math.random() * 2000);

      return () => clearInterval(interval);
    } else {
      cancelAnimation(flickerOpacity);
      flickerOpacity.value = 1;
    }

    return undefined;
  }, [flicker, disabled, flickerOpacity, shouldAnimate]);

  // Press handlers
  const handlePressIn = useCallback(() => {
    if (!disabled) {
      if (!screenReader) {
        selection();
      }
      scale.value = shouldAnimate ? withSpring(0.95, SPRING_CONFIG) : 0.95;
      glowOpacity.value = shouldAnimate
        ? withTiming(glowIntensity * 1.5, { duration: 100 })
        : glowIntensity * 1.5;
    }
  }, [disabled, glowIntensity, glowOpacity, scale, screenReader, selection, shouldAnimate]);

  const handlePressOut = useCallback(() => {
    scale.value = shouldAnimate ? withSpring(1, SPRING_CONFIG) : 1;
    if (!pulse) {
      glowOpacity.value = shouldAnimate
        ? withTiming(glowIntensity, { duration: 200 })
        : glowIntensity;
    }
  }, [glowIntensity, glowOpacity, pulse, scale, shouldAnimate]);

  // Animated styles
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: flickerOpacity.value,
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    shadowOpacity: glowOpacity.value,
  }));

  // Get text color
  const textColor = useMemo(() => {
    if (variant === 'solid') {
      return color === 'white' ? '#000000' : '#FFFFFF';
    }
    return neonColors.main;
  }, [variant, color, neonColors]);

  // Get background style
  const getBackgroundStyle = (): ViewStyle => {
    switch (variant) {
      case 'solid':
        return {
          backgroundColor: neonColors.dark,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: sizeConfig.borderWidth,
          borderColor: neonColors.main,
        };
      case 'ghost':
        return {
          backgroundColor: withOpacity(neonColors.main, 0.1),
        };
      default:
        return {};
    }
  };

  // Render content
  const renderContent = () => {
    const iconElement = icon && (
      <Icon name={icon as any} size={sizeConfig.iconSize} color={textColor} />
    );

    const labelElement = (label || children) && (
      <Text
        style={[
          styles.label,
          {
            fontSize: sizeConfig.fontSize,
            color: textColor,
            textShadowColor: neonColors.main,
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: variant === 'solid' ? 0 : 8,
          },
          textStyle,
        ]}
      >
        {label || children}
      </Text>
    );

    return (
      <View style={styles.contentRow}>
        {icon && iconPosition === 'left' && iconElement}
        {labelElement}
        {icon && iconPosition === 'right' && iconElement}
        {loading && (
          <Animated.View style={styles.loadingDot}>
            <View style={[styles.dot, { backgroundColor: textColor }]} />
          </Animated.View>
        )}
      </View>
    );
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={{ alignSelf: fullWidth ? 'stretch' : 'flex-start' }}
    >
      <Animated.View
        style={[
          styles.button,
          getBackgroundStyle(),
          {
            paddingVertical: sizeConfig.paddingV,
            paddingHorizontal: sizeConfig.paddingH,
            borderRadius: sizeConfig.borderRadius,
            shadowColor: neonColors.main,
            shadowOffset: { width: 0, height: 0 },
            shadowRadius: 15,
            elevation: 10,
            alignSelf: 'stretch',
            minHeight: touchTargets.minimum,
          },
          animatedButtonStyle,
          animatedGlowStyle,
          disabled && styles.disabled,
          style,
        ]}
      >
        {/* Inner glow for solid variant */}
        {variant === 'solid' && (
          <LinearGradient
            colors={[neonColors.main, neonColors.dark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
          />
        )}

        {/* Top highlight */}
        {variant === 'solid' && (
          <View
            style={[
              styles.highlight,
              {
                borderTopLeftRadius: sizeConfig.borderRadius,
                borderTopRightRadius: sizeConfig.borderRadius,
                backgroundColor: withOpacity(neonColors.light, 0.18),
              },
            ]}
          />
        )}

        {renderContent()}

        {/* Disabled overlay */}
        {disabled && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: withOpacity('#000000', 0.5),
                borderRadius: sizeConfig.borderRadius,
              },
            ]}
          />
        )}
      </Animated.View>
    </Pressable>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const CyanNeonButton: React.FC<Omit<NeonButtonProps, 'color'>> = (props) => (
  <NeonButton {...props} color="cyan" />
);

export const RoseNeonButton: React.FC<Omit<NeonButtonProps, 'color'>> = (props) => (
  <NeonButton {...props} color="rose" />
);

export const PurpleNeonButton: React.FC<Omit<NeonButtonProps, 'color'>> = (props) => (
  <NeonButton {...props} color="purple" />
);

export const GoldNeonButton: React.FC<Omit<NeonButtonProps, 'color'>> = (props) => (
  <NeonButton {...props} color="gold" />
);

export const PulsingNeonButton: React.FC<Omit<NeonButtonProps, 'pulse'>> = (props) => (
  <NeonButton {...props} pulse />
);

export const FlickeringNeonButton: React.FC<Omit<NeonButtonProps, 'flicker'>> = (props) => (
  <NeonButton {...props} flicker />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    zIndex: 1,
  },
  label: {
    fontFamily: typography.fontFamily.semiBold,
    letterSpacing: typography.letterSpacing.wide,
    textTransform: 'uppercase',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  disabled: {
    opacity: 0.5,
  },
  loadingDot: {
    marginLeft: spacing[2],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

export default NeonButton;
