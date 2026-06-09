/**
 * Design System V2 - Spacer Component
 *
 * Primitive for creating intentional empty space between elements.
 *
 * @version 2.1.0
 * @updated 2026-03-07
 */

import React, { useMemo } from 'react';
import { View, type ViewStyle } from 'react-native';
import { spacing, type ResponsiveValue, type SpacingKey } from '../tokens';
import { useResponsiveValue } from '../utils/responsive';

type SpacerDirection = 'horizontal' | 'vertical';
type SpacerSize = SpacingKey | number;

export interface SpacerProps {
  size?: SpacerSize | ResponsiveValue<SpacerSize>;
  horizontal?: boolean | ResponsiveValue<boolean>;
  direction?: SpacerDirection | ResponsiveValue<SpacerDirection>;
  flex?: number;
}

export const Spacer: React.FC<SpacerProps> = ({
  size = 4,
  horizontal = false,
  direction,
  flex,
}) => {
  const resolvedSize = useResponsiveValue(size);
  const resolvedHorizontal = useResponsiveValue(horizontal);
  const resolvedDirection = useResponsiveValue(
    direction ?? (resolvedHorizontal ? 'horizontal' : 'vertical')
  );

  const style = useMemo<ViewStyle>(() => {
    if (flex && flex > 0) {
      return { flex };
    }

    const spacerSize =
      typeof resolvedSize === 'number'
        ? resolvedSize
        : (spacing[resolvedSize as SpacingKey] ?? spacing[4]);

    return resolvedDirection === 'horizontal'
      ? {
          width: spacerSize,
          minWidth: spacerSize,
          flexShrink: 0,
        }
      : {
          height: spacerSize,
          minHeight: spacerSize,
          flexShrink: 0,
        };
  }, [flex, resolvedDirection, resolvedSize]);

  return (
    <View
      style={style}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
};

export default Spacer;
