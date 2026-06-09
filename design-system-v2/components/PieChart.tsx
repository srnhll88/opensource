/**
 * Design System V2 - PieChart Component
 *
 * Simple SVG Pie Chart.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import React from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';
import { Text } from './Text';
import { useTheme } from '../theme';
import { Box } from './Box';
import { ChartLegend } from './charts/ChartLegend';
import { DEFAULT_COLORS } from './charts/utils';
import { borderRadius, spacing } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

export interface PieChartData {
  key?: string;
  value: number;
  color?: string;
  label?: string;
}

export interface PieChartProps {
  data: PieChartData[];
  size?: number;
  innerRadius?: number; // For Donut chart
}

export const PieChart: React.FC<PieChartProps> = ({ data, size = 200, innerRadius = 0 }) => {
  const { theme } = useTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const resolvedSize = Math.max(160, Math.min(size, viewportWidth - spacing[10]));
  const center = resolvedSize / 2;
  const radius = resolvedSize / 2;
  const resolvedInnerRadius = Math.min(innerRadius, radius * 0.7);
  const legendItems = data.map((item, index) => ({
    label: item.label || item.key || `Slice ${index + 1}`,
    color:
      item.color ||
      DEFAULT_COLORS[index % DEFAULT_COLORS.length] ||
      theme.colors.interactive.primary,
  }));

  let startAngle = 0;

  return (
    <Box alignItems="center" width="100%">
      <Box
        alignItems="center"
        justifyContent="center"
        style={{
          width: resolvedSize,
          height: resolvedSize,
          borderRadius: borderRadius.xl,
          backgroundColor: withOpacity(theme.colors.surface.secondary, theme.isDark ? 0.52 : 0.9),
          borderWidth: 1,
          borderColor: withOpacity(theme.colors.border.primary, theme.isDark ? 0.55 : 0.8),
          padding: spacing[3],
        }}
      >
        <Svg width={resolvedSize} height={resolvedSize} accessibilityRole="image">
          <G rotation="-90" origin={`${center}, ${center}`}>
            {data.map((item, index) => {
              const angle = total > 0 ? (item.value / total) * 360 : 0;
              const endAngle = startAngle + angle;
              const sliceColor =
                item.color ||
                DEFAULT_COLORS[index % DEFAULT_COLORS.length] ||
                theme.colors.interactive.primary;

              const x1 = center + radius * Math.cos((Math.PI * startAngle) / 180);
              const y1 = center + radius * Math.sin((Math.PI * startAngle) / 180);
              const x2 = center + radius * Math.cos((Math.PI * endAngle) / 180);
              const y2 = center + radius * Math.sin((Math.PI * endAngle) / 180);

              const largeArcFlag = angle > 180 ? 1 : 0;

              const path = `
              M ${center} ${center}
              L ${x1} ${y1}
              A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}
              Z
            `;

              startAngle += angle;

              return <Path key={item.key || index} d={path} fill={sliceColor} />;
            })}
            {/* Inner Circle for Donut */}
            {resolvedInnerRadius > 0 && (
              <Path
                d={`
                M ${center} ${center}
                m -${resolvedInnerRadius}, 0
                a ${resolvedInnerRadius},${resolvedInnerRadius} 0 1,0 ${resolvedInnerRadius * 2},0
                a ${resolvedInnerRadius},${resolvedInnerRadius} 0 1,0 -${resolvedInnerRadius * 2},0
              `}
                fill={theme.colors.surface.primary}
              />
            )}
          </G>
        </Svg>
        {resolvedInnerRadius > 0 && (
          <Box
            position="absolute"
            alignItems="center"
            justifyContent="center"
            style={{
              width: resolvedInnerRadius * 1.6,
              height: resolvedInnerRadius * 1.6,
              borderRadius: borderRadius.full,
              backgroundColor: withOpacity(
                theme.colors.surface.elevated,
                theme.isDark ? 0.88 : 0.96
              ),
              borderWidth: 1,
              borderColor: withOpacity(theme.colors.border.primary, theme.isDark ? 0.5 : 0.7),
            }}
          >
            <Text variant="caption" color={theme.colors.text.secondary}>
              Total
            </Text>
            <Text variant="h5" weight="bold">
              {total.toLocaleString()}
            </Text>
          </Box>
        )}
      </Box>

      {/* Legend */}
      <ChartLegend items={legendItems} position="bottom" />
    </Box>
  );
};

export default PieChart;
