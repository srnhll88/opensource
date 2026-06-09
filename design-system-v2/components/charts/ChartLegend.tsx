/**
 * Design System V2 - Chart Legend
 *
 * Animated legend chips for chart series identification.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import { View, ViewStyle } from 'react-native';
import { Text } from '../Text';
import { useTheme } from '../../theme';
import { spacing, borderRadius } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegendItem {
  label: string;
  color: string;
}

export interface ChartLegendProps {
  items: LegendItem[];
  position?: 'top' | 'bottom' | 'left' | 'right';
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ChartLegend: React.FC<ChartLegendProps> = ({ items, position = 'bottom' }) => {
  const { theme } = useTheme();

  if (items.length === 0) return null;

  const isVertical = position === 'left' || position === 'right';
  const containerStyle: ViewStyle = {
    flexDirection: isVertical ? 'column' : 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: isVertical ? 'flex-start' : 'center',
    gap: spacing[2],
    marginTop: position === 'bottom' ? spacing[3] : 0,
    marginBottom: position === 'top' ? spacing[3] : 0,
    marginLeft: position === 'right' ? spacing[3] : 0,
    marginRight: position === 'left' ? spacing[3] : 0,
  };

  return (
    <View style={containerStyle}>
      {items.map((item, index) => {
        const itemStyle: ViewStyle = {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: withOpacity(theme.colors.surface.secondary, theme.isDark ? 0.88 : 0.96),
          borderWidth: 1,
          borderColor: withOpacity(theme.colors.border.primary, theme.isDark ? 0.55 : 0.7),
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1],
          borderRadius: borderRadius.full,
        };
        const swatchStyle: ViewStyle = {
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: item.color,
          marginRight: spacing[2],
        };

        return (
          <View
            key={`${item.label}-${index}`}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${item.label} series`}
            style={itemStyle}
          >
            <View style={swatchStyle} />
            <Text variant="caption" color={theme.colors.text.secondary}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default ChartLegend;
