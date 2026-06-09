/**
 * Design System V2 - Chart Tooltip
 *
 * Animated tooltip overlay for chart data point inspection.
 * Supports default and glass (blur) styles.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React, { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { Text } from '../Text';
import { useTheme } from '../../theme';
import { spacing, borderRadius } from '../../tokens';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';
import { formatChartValue } from './utils';

// ============================================================================
// TYPES
// ============================================================================

export interface ChartTooltipProps {
  visible: boolean;
  x: number;
  y: number;
  value: number;
  label?: string;
  style?: 'default' | 'glass';
  seriesLabel?: string;
  percentage?: number;
  valueFormatter?: (value: number) => string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ChartTooltip: React.FC<ChartTooltipProps> = ({
  visible,
  x,
  y,
  value,
  label,
  style = 'default',
  seriesLabel,
  percentage,
  valueFormatter,
}) => {
  const { theme } = useTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);
  const prefersSolidSurface = reduceTransparency || screenReader;
  const resolvedStyle = style === 'glass' && !prefersSolidSurface ? 'glass' : 'default';

  useEffect(() => {
    if (visible) {
      opacity.value = reduceMotion
        ? withTiming(1, { duration: 120 })
        : withSpring(1, { damping: 15 });
      scale.value = reduceMotion
        ? withTiming(1, { duration: 120 })
        : withSpring(1, { damping: 12 });
    } else {
      opacity.value = withTiming(0, { duration: 150 });
      scale.value = withTiming(0.8, { duration: 150 });
    }
  }, [visible, opacity, scale, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  const tooltipWidth = 110;
  const tooltipHeight = percentage !== undefined ? 65 : seriesLabel ? 60 : 50;
  const adjustedX = Math.max(
    spacing[2],
    Math.min(x - tooltipWidth / 2, viewportWidth - tooltipWidth - spacing[2])
  );
  const adjustedY = Math.max(spacing[2], y - tooltipHeight - 15);

  if (resolvedStyle === 'glass') {
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          animatedStyle,
          {
            position: 'absolute',
            left: adjustedX,
            top: adjustedY,
            width: tooltipWidth,
            minHeight: tooltipHeight,
            borderRadius: borderRadius.lg,
            overflow: 'hidden',
          },
        ]}
      >
        <BlurView
          intensity={80}
          tint="dark"
          style={{ flex: 1, padding: spacing[2], alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="h5" color={theme.colors.text.inverse} weight="bold">
            {formatChartValue(value, valueFormatter)}
          </Text>
          {percentage !== undefined && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.8 }}>
              {percentage.toFixed(1)}%
            </Text>
          )}
          {seriesLabel && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.7 }}>
              {seriesLabel}
            </Text>
          )}
          {label && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.7 }}>
              {label}
            </Text>
          )}
        </BlurView>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        animatedStyle,
        {
          position: 'absolute',
          left: adjustedX,
          top: adjustedY,
          width: tooltipWidth,
          minHeight: tooltipHeight,
          backgroundColor: theme.colors.surface.elevated,
          borderRadius: borderRadius.lg,
          padding: spacing[2],
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: withOpacity(theme.colors.background.overlay, theme.isDark ? 0.45 : 0.18),
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 8,
        },
      ]}
    >
      <Text variant="h5" color={theme.colors.text.primary} weight="bold">
        {formatChartValue(value, valueFormatter)}
      </Text>
      {percentage !== undefined && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {percentage.toFixed(1)}%
        </Text>
      )}
      {seriesLabel && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {seriesLabel}
        </Text>
      )}
      {label && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {label}
        </Text>
      )}
    </Animated.View>
  );
};

export default ChartTooltip;
