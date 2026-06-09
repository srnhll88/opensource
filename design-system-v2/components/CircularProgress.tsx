/**
 * Design System V2 - CircularProgress Component
 *
 * Premium animated SVG circular progress indicator.
 *
 * Features:
 * - Smooth Reanimated SVG stroke animation
 * - Multiple size presets (xs, sm, md, lg, xl)
 * - Color schemes (primary, success, warning, error, info, auto)
 * - Indeterminate spinning mode
 * - Center content (text, icon, label)
 * - Theme-aware colors
 * - Accessibility support
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, TextStyle } from 'react-native';
import Svg, { Circle, CircleProps } from 'react-native-svg';
import Reanimated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { Text } from './Text';
import { Icon } from './Icon';
import { spacing, borderRadius, progressSizes } from '../tokens';
import { borderWidth } from '../tokens';
import { fontWeights } from '../tokens';

const AnimatedCircle = Reanimated.createAnimatedComponent(Circle);

type SizeKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type ColorScheme = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'auto';

// Size configuration using dimension tokens
const SIZE_CONFIG: Record<SizeKey, { size: number; strokeWidth: number; iconScale: number }> = {
  xs: { size: progressSizes.circularProgress.xs, strokeWidth: spacing[0.5], iconScale: 0.4 }, // 32px
  sm: { size: progressSizes.circularProgress.sm, strokeWidth: spacing[0.5], iconScale: 0.4 }, // 40px
  md: { size: progressSizes.circularProgress.md, strokeWidth: spacing[1], iconScale: 0.4 }, // 56px
  lg: { size: progressSizes.circularProgress.lg, strokeWidth: spacing[1], iconScale: 0.4 }, // 72px
  xl: { size: progressSizes.circularProgress.xl, strokeWidth: spacing[1.5], iconScale: 0.4 }, // 96px
};

export interface CircularProgressProps {
  size?: SizeKey | number;
  strokeWidth?: number;
  progress?: number; // 0 to 100
  value?: number; // alias for progress
  progressColor?: string; // legacy alias
  indeterminate?: boolean;
  color?: string;
  colorScheme?: ColorScheme;
  trackColor?: string;
  backgroundColor?: string; // legacy alias
  bgColor?: string; // legacy alias
  showText?: boolean;
  showIcon?: boolean;
  showLabel?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  size = 'md',
  strokeWidth,
  progress,
  value,
  progressColor,
  indeterminate = false,
  color,
  colorScheme = 'primary',
  trackColor,
  backgroundColor,
  bgColor,
  showText = false,
  showIcon = false,
  showLabel = false,
  label,
  style,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimate = !reducedMotion && !screenReader;

  // Resolve size from tokens or custom value
  const sizeConfig = typeof size === 'string' ? SIZE_CONFIG[size] : null;
  const sizeValue = sizeConfig ? sizeConfig.size : (size as number);
  const resolvedStrokeWidth = strokeWidth ?? (sizeConfig?.strokeWidth || spacing[1]);

  // Resolve progress (value is alias)
  const progressVal = value ?? progress ?? 0;
  const radius = (sizeValue - resolvedStrokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  // Resolve color based on colorScheme - all from theme
  const getColorFromScheme = useMemo(() => {
    if (progressColor) return progressColor;
    if (color) return color;
    if (colorScheme === 'auto') {
      if (progressVal >= 75) return theme.colors.semantic.success;
      if (progressVal >= 50) return theme.colors.semantic.info;
      if (progressVal >= 25) return theme.colors.semantic.warning;
      return theme.colors.semantic.error;
    }
    const schemeColors: Record<ColorScheme, string> = {
      primary: theme.colors.interactive.primary,
      success: theme.colors.semantic.success,
      warning: theme.colors.semantic.warning,
      error: theme.colors.semantic.error,
      info: theme.colors.semantic.info,
      auto: theme.colors.interactive.primary,
    };
    return schemeColors[colorScheme] || theme.colors.interactive.primary;
  }, [progressColor, color, colorScheme, progressVal, theme]);

  const resolvedProgressColor = getColorFromScheme;
  const trackColorFinal = backgroundColor || bgColor || trackColor || theme.colors.border.secondary;

  // Animations
  const progressValue = useSharedValue(0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (indeterminate && shouldAnimate) {
      progressValue.value = withRepeat(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        -1,
        false
      );
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      progressValue.value = shouldAnimate
        ? withTiming(progressVal / 100, { duration: 500, easing: Easing.out(Easing.quad) })
        : progressVal / 100;
      rotation.value = 0;
    }
  }, [indeterminate, progressVal, progressValue, rotation, shouldAnimate]);

  const animatedProps = useAnimatedProps<CircleProps>(() => {
    if (indeterminate) {
      const strokeDashoffset = interpolate(
        progressValue.value,
        [0, 0.5, 1],
        [circumference * 0.8, circumference * 0.2, circumference * 0.1]
      );
      return {
        strokeDashoffset,
      };
    }
    const strokeDashoffset = circumference - progressValue.value * circumference;
    return {
      strokeDashoffset,
    };
  });

  const containerStyle = useAnimatedStyle(() => {
    if (indeterminate) {
      return {
        transform: [{ rotate: `${rotation.value}deg` }],
      };
    }
    return {
      transform: [{ rotate: '-90deg' }], // Start from top
    };
  });

  // Text style using typography tokens
  const textStyle = useMemo(
    (): TextStyle => ({
      fontWeight: fontWeights.bold as TextStyle['fontWeight'],
      color: theme.colors.text.primary,
      textAlign: 'center',
    }),
    [theme]
  );

  // Label style using typography tokens
  const labelStyle = useMemo(
    (): TextStyle => ({
      fontWeight: fontWeights.bold as TextStyle['fontWeight'],
      color: theme.colors.text.primary,
      textAlign: 'center',
    }),
    [theme]
  );

  // Container wrapper style
  const wrapperStyle = useMemo(
    (): ViewStyle => ({
      width: sizeValue,
      height: sizeValue,
      justifyContent: 'center',
      alignItems: 'center',
    }),
    [sizeValue]
  );

  const renderContent = () => {
    if (indeterminate) return null;

    const iconScale = sizeConfig?.iconScale || 0.4;

    if (showIcon && progressVal >= 100) {
      return <Icon name="check" size={sizeValue * iconScale} color={resolvedProgressColor} />;
    }

    if (showLabel && label) {
      return (
        <Text variant="caption" style={labelStyle}>
          {label}
        </Text>
      );
    }

    if (showText || showIcon) {
      return (
        <Text variant="caption" style={textStyle}>
          {Math.round(progressVal)}%
        </Text>
      );
    }

    return null;
  };

  return (
    <View
      style={[wrapperStyle, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        now: Math.round(progressVal),
        max: 100,
        text: label || `${Math.round(progressVal)}%`,
      }}
      accessibilityLabel={label || 'Circular progress'}
    >
      <Reanimated.View style={[StyleSheet.absoluteFill, containerStyle]}>
        <Svg width={sizeValue} height={sizeValue}>
          {/* Track */}
          <Circle
            cx={sizeValue / 2}
            cy={sizeValue / 2}
            r={radius}
            stroke={trackColorFinal}
            strokeWidth={resolvedStrokeWidth}
            fill="transparent"
          />
          {/* Progress */}
          <AnimatedCircle
            cx={sizeValue / 2}
            cy={sizeValue / 2}
            r={radius}
            stroke={resolvedProgressColor}
            strokeWidth={resolvedStrokeWidth}
            strokeDasharray={circumference}
            strokeLinecap="round"
            fill="transparent"
            animatedProps={animatedProps}
          />
        </Svg>
      </Reanimated.View>
      {renderContent()}
    </View>
  );
};

export default CircularProgress;
