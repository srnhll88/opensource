/**
 * Design System V2 - Pie/Donut Chart Renderer
 *
 * SVG rendering logic for pie and donut chart types.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import { Path, G, Text as SvgText } from 'react-native-svg';
import { DEFAULT_COLORS, createArcPath, clamp, formatChartValue } from './utils';
import { spacing } from '../../tokens';
import { getContrastingTextColor } from '../../utils/colorUtils';
import type { PieSlice, ChartRenderContext } from './types';

// ============================================================================
// COMPONENT
// ============================================================================

export interface PieChartRendererProps {
  slices: PieSlice[];
  ctx: ChartRenderContext;
  type: 'pie' | 'donut';
  donutHoleSize: number;
  showPercentage: boolean;
}

export const PieChartRenderer: React.FC<PieChartRendererProps> = ({
  slices,
  ctx,
  type,
  donutHoleSize,
  showPercentage,
}) => {
  if (slices.length === 0) return null;

  const normalizedSlices = slices
    .map((slice) => ({
      ...slice,
      value: Number.isFinite(slice.value) ? Math.max(0, slice.value) : 0,
    }))
    .filter((slice) => slice.value > 0);
  if (normalizedSlices.length === 0) return null;

  const total = normalizedSlices.reduce((sum, slice) => sum + slice.value, 0);
  if (total <= 0) return null;

  const centerX = ctx.width / 2;
  const centerY = ctx.height / 2;
  const outerRadius = Math.min(ctx.width, ctx.height) / 2 - spacing[4];
  const innerRadius = type === 'donut' ? outerRadius * clamp(donutHoleSize, 0, 0.9) : 0;

  let currentAngle = -Math.PI / 2; // Start from top

  return (
    <G>
      {normalizedSlices.map((slice, index) => {
        const sliceAngle = (slice.value / total) * Math.PI * 2;
        const startAngle = currentAngle;
        const endAngle = currentAngle + sliceAngle;
        currentAngle = endAngle;

        const fallbackColor =
          DEFAULT_COLORS[index % DEFAULT_COLORS.length] ?? ctx.theme.colors.interactive.primary;
        const sliceColor = slice.color || fallbackColor;
        const sliceLabelColor = getContrastingTextColor(sliceColor);
        const isSelected = ctx.selectedIndex === index;
        const percentage = (slice.value / total) * 100;

        // Calculate label position
        const labelAngle = startAngle + sliceAngle / 2;
        const labelRadius = innerRadius + (outerRadius - innerRadius) * 0.65;
        const labelX = centerX + labelRadius * Math.cos(labelAngle);
        const labelY = centerY + labelRadius * Math.sin(labelAngle);

        const path = createArcPath(
          startAngle,
          endAngle,
          outerRadius,
          innerRadius,
          centerX,
          centerY
        );

        return (
          <G key={`${slice.label ?? slice.value}-${index}`}>
            <Path
              d={path}
              fill={sliceColor}
              opacity={isSelected ? 1 : 0.85}
              stroke={ctx.theme.colors.background.primary}
              strokeWidth={2}
              onPress={() =>
                ctx.handlePieTouch(index, slice.value, slice.label, percentage, centerX, centerY)
              }
            />
            {isSelected && (
              <Path
                d={createArcPath(
                  startAngle,
                  endAngle,
                  outerRadius + 5,
                  innerRadius,
                  centerX,
                  centerY
                )}
                fill="transparent"
                stroke={sliceColor}
                strokeWidth={3}
                opacity={0.5}
              />
            )}
            {/* Percentage label */}
            {showPercentage && sliceAngle > 0.3 && (
              <SvgText
                x={labelX}
                y={labelY}
                fill={sliceLabelColor}
                fontSize={12}
                fontWeight="bold"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {percentage.toFixed(0)}%
              </SvgText>
            )}
          </G>
        );
      })}
      {/* Center label for donut */}
      {type === 'donut' && (
        <G>
          <SvgText
            x={centerX}
            y={centerY - 8}
            fill={ctx.theme.colors.text.primary}
            fontSize={18}
            fontWeight="bold"
            textAnchor="middle"
          >
            {formatChartValue(total, ctx.valueFormatter)}
          </SvgText>
          <SvgText
            x={centerX}
            y={centerY + 12}
            fill={ctx.theme.colors.text.secondary}
            fontSize={12}
            textAnchor="middle"
          >
            Total
          </SvgText>
        </G>
      )}
    </G>
  );
};

export default PieChartRenderer;
