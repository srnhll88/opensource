/**
 * Design System V2 - Bar Chart Renderer
 *
 * SVG rendering logic for bar and stacked bar chart types.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import {
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Rect,
  G,
  Text as SvgText,
} from 'react-native-svg';
import { CHART_CONFIG, formatChartValue } from './utils';
import type { ChartSeries, ChartRenderContext } from './types';

// ============================================================================
// COMPONENT
// ============================================================================

export interface BarChartRendererProps {
  seriesItem: ChartSeries;
  seriesIndex: number;
  ctx: ChartRenderContext;
  stacked: boolean;
  barRadius: number;
}

export const BarChartRenderer: React.FC<BarChartRendererProps> = ({
  seriesItem,
  seriesIndex,
  ctx,
  stacked,
  barRadius,
}) => {
  const dataPoints = seriesItem.data || [];
  if (dataPoints.length === 0) return null;

  const seriesColor = seriesItem.color || ctx.theme.colors.interactive.primary;
  const gradientId = `bar-gradient-${seriesIndex}`;
  const gradientColors = ctx.getGradientColors(seriesItem, seriesColor);

  const totalSeries = stacked ? 1 : ctx.normalizedSeries.length;
  if (totalSeries <= 0) return null;

  const baseBarWidth = (ctx.chartWidth / dataPoints.length) * (1 - CHART_CONFIG.barGap);
  const barWidth = baseBarWidth / totalSeries;
  const barGapWidth = (ctx.chartWidth / dataPoints.length) * CHART_CONFIG.barGap;
  const range = ctx.maxValue - ctx.minValue || 1;

  return (
    <G key={seriesIndex}>
      <Defs>
        <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={gradientColors[0]} stopOpacity={1} />
          <Stop
            offset="1"
            stopColor={gradientColors[gradientColors.length - 1]}
            stopOpacity={0.8}
          />
        </SvgLinearGradient>
      </Defs>

      {dataPoints.map((point, index) => {
        // Calculate stacked position
        let stackBase = 0;
        if (stacked && seriesIndex > 0) {
          for (let i = 0; i < seriesIndex; i++) {
            const stackedSeries = ctx.normalizedSeries[i];
            const stackedValue = stackedSeries?.data[index]?.value ?? 0;
            stackBase += Number.isFinite(stackedValue) ? stackedValue : 0;
          }
        }

        const pointValue = Number.isFinite(point.value) ? point.value : 0;
        const value = pointValue + stackBase;
        const barHeight = ((value - ctx.minValue) / range) * ctx.chartHeight;
        const prevHeight = stacked ? ((stackBase - ctx.minValue) / range) * ctx.chartHeight : 0;
        const actualHeight = barHeight - prevHeight;
        const safeHeight = Math.max(0, actualHeight);

        const groupOffset = stacked ? 0 : seriesIndex * barWidth;
        const x =
          CHART_CONFIG.paddingLeft +
          index * (baseBarWidth + barGapWidth) +
          barGapWidth / 2 +
          groupOffset;
        const y = CHART_CONFIG.paddingTop + ctx.chartHeight - barHeight;

        const isSelected = ctx.selectedIndex === index && ctx.selectedSeries === seriesIndex;

        return (
          <G key={`${point.label ?? point.value}-${index}`}>
            <Rect
              x={x}
              y={y}
              width={barWidth}
              height={safeHeight}
              rx={barRadius}
              ry={barRadius}
              fill={`url(#${gradientId})`}
              opacity={isSelected ? 1 : 0.85}
              onPress={() => ctx.handleTouch(index, x + barWidth / 2, y, seriesIndex)}
            />
            {isSelected && (
              <Rect
                x={x - 2}
                y={y - 2}
                width={barWidth + 4}
                height={safeHeight + 4}
                rx={barRadius + 2}
                ry={barRadius + 2}
                fill="transparent"
                stroke={seriesColor}
                strokeWidth={2}
                opacity={0.5}
              />
            )}
            {/* Data label */}
            {ctx.showDataLabels && (
              <SvgText
                x={x + barWidth / 2}
                y={y - 5}
                fill={ctx.theme.colors.text.secondary}
                fontSize={10}
                textAnchor="middle"
              >
                {formatChartValue(pointValue, ctx.valueFormatter)}
              </SvgText>
            )}
          </G>
        );
      })}
    </G>
  );
};

export default BarChartRenderer;
