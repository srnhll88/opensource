/**
 * Design System V2 - AspectRatio Component
 *
 * Canonical aspect-ratio primitive built on top of `Box`.
 *
 * Features:
 * - Common ratio presets (16:9, 4:3, 1:1, etc.)
 * - Custom numeric ratio support
 * - Responsive ratio and width support
 * - Theme-aware fallback background
 * - Consistent overflow/radius behavior through `Box`
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

import React, { useMemo } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Box, { type BoxProps } from './Box';
import { useTheme } from '../theme';
import { useResponsive } from '../hooks/useResponsive';
import { selectByBreakpoint, type ResponsiveValue } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type AspectRatioPreset = '1:1' | '4:3' | '3:2' | '16:9' | '21:9' | '3:4' | '2:3' | '9:16';

export interface AspectRatioProps extends Omit<
  BoxProps,
  'aspectRatio' | 'width' | 'style' | 'children'
> {
  children?: React.ReactNode;
  /** Preset ratio string */
  ratio?: AspectRatioPreset | ResponsiveValue<AspectRatioPreset>;
  /** Custom numeric ratio (width / height) */
  value?: number | ResponsiveValue<number>;
  /** Background color (shown before content loads) */
  backgroundColor?: string;
  /** Border radius */
  borderRadius?: number;
  /** Width (default: 100%) */
  width?: DimensionValue | ResponsiveValue<DimensionValue>;
  /** Style override */
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// RATIO MAP
// ============================================================================

const ratioMap: Record<AspectRatioPreset, number> = {
  '1:1': 1,
  '4:3': 4 / 3,
  '3:2': 3 / 2,
  '16:9': 16 / 9,
  '21:9': 21 / 9,
  '3:4': 3 / 4,
  '2:3': 2 / 3,
  '9:16': 9 / 16,
};

const resolveResponsive = <T,>(
  value: T | ResponsiveValue<T> | undefined,
  width?: number
): T | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return selectByBreakpoint(value as ResponsiveValue<T>, width);
  }
  return value as T;
};

// ============================================================================
// COMPONENT
// ============================================================================

export const AspectRatio = React.forwardRef<View, AspectRatioProps>(
  (
    {
      children,
      ratio = '16:9',
      value,
      backgroundColor,
      borderRadius = 0,
      width = '100%',
      style,
      ...rest
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { width: runtimeWidth } = useResponsive();

    const numericRatio = useMemo(() => {
      const resolvedValue = resolveResponsive(value, runtimeWidth);
      if (typeof resolvedValue === 'number') {
        return resolvedValue > 0 ? resolvedValue : 16 / 9;
      }

      const resolvedRatio = resolveResponsive(ratio, runtimeWidth) ?? '16:9';
      return ratioMap[resolvedRatio] ?? 16 / 9;
    }, [ratio, runtimeWidth, value]);

    const resolvedWidth = useMemo(
      () => resolveResponsive(width, runtimeWidth) ?? '100%',
      [runtimeWidth, width]
    );

    return (
      <Box
        ref={ref}
        aspectRatio={numericRatio}
        width={resolvedWidth}
        bg={backgroundColor || theme.colors.surface.secondary}
        borderRadius={borderRadius}
        overflow="hidden"
        style={style}
        {...rest}
      >
        {children}
      </Box>
    );
  }
);

AspectRatio.displayName = 'AspectRatio';

export default AspectRatio;
