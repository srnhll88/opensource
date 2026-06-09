/**
 * Design System V2 - Scatter Chart Renderer
 *
 * SVG rendering logic for scatter/bubble chart type.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import { Circle, G } from 'react-native-svg';
import { clamp } from './utils';
import type { ChartSeries, ChartRenderContext } from './types';

// ============================================================================
// COMPONENT
// ============================================================================

export interface ScatterChartRendererProps {
  seriesItem: ChartSeries;
  seriesIndex: number;
  ctx: ChartRenderContext;
  scatterSize: number;
}

export const ScatterChartRenderer: React.FC<ScatterChartRendererProps> = ({
  seriesItem,
  seriesIndex,
  ctx,
  scatterSize,
}) => {
  const dataPoints = seriesItem.data || [];
  if (dataPoints.length === 0) return null;

  const seriesColor = seriesItem.color || ctx.theme.colors.interactive.primary;

  return (
    <G key={seriesIndex}>
      {dataPoints.map((point, index) => {
        const { x, y } = ctx.getPointCoords(dataPoints, index);
        const isSelected = ctx.selectedIndex === index && ctx.selectedSeries === seriesIndex;
        const rawPointSize =
          typeof point.size === 'number' && Number.isFinite(point.size) ? point.size : scatterSize;
        const pointSize = clamp(rawPointSize, 2, 24);
        const pointColor = point.color || seriesColor;

        return (
          <G key={`${point.label ?? point.value}-${index}`}>
            {/* Touch target */}
            <Circle
              cx={x}
              cy={y}
              r={20}
              fill="transparent"
              onPress={() => ctx.handleTouch(index, x, y, seriesIndex)}
            />
            {/* Visible dot */}
            <Circle
              cx={x}
              cy={y}
              r={isSelected ? pointSize * 1.3 : pointSize}
              fill={pointColor}
              opacity={isSelected ? 1 : 0.7}
            />
            {isSelected && (
              <Circle
                cx={x}
                cy={y}
                r={pointSize * 1.8}
                fill="transparent"
                stroke={pointColor}
                strokeWidth={1.5}
                opacity={0.4}
              />
            )}
          </G>
        );
      })}
    </G>
  );
};

export default ScatterChartRenderer;
