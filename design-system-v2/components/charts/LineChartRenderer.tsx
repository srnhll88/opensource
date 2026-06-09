/**
 * Design System V2 - Line/Area Chart Renderer
 *
 * SVG rendering logic for line and area chart types.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import {
  Path,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Circle,
  G,
  Text as SvgText,
} from 'react-native-svg';
import Animated from 'react-native-reanimated';
import { CHART_CONFIG, createLinePath, createAreaPath, formatChartValue } from './utils';
import type { ChartSeries, ChartRenderContext } from './types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// ============================================================================
// COMPONENT
// ============================================================================

export interface LineChartRendererProps {
  seriesItem: ChartSeries;
  seriesIndex: number;
  ctx: ChartRenderContext;
  type: 'line' | 'area';
  curved: boolean;
  gradientFill: boolean;
}

export const LineChartRenderer: React.FC<LineChartRendererProps> = ({
  seriesItem,
  seriesIndex,
  ctx,
  type,
  curved,
  gradientFill,
}) => {
  const dataPoints = seriesItem.data || [];
  if (dataPoints.length === 0) return null;

  const seriesColor = seriesItem.color || ctx.theme.colors.interactive.primary;
  const gradientId = `gradient-${seriesIndex}`;
  const gradientColors = ctx.getGradientColors(seriesItem, seriesColor);
  const animatedLineProps =
    ctx.animatedLineProps && Object.keys(ctx.animatedLineProps).length > 0
      ? ctx.animatedLineProps
      : null;

  const linePath = createLinePath(
    dataPoints,
    ctx.width,
    ctx.height,
    ctx.minValue,
    ctx.maxValue,
    curved
  );
  const areaPath = createAreaPath(
    dataPoints,
    ctx.width,
    ctx.height,
    ctx.minValue,
    ctx.maxValue,
    curved
  );

  return (
    <G key={seriesIndex}>
      {/* Gradient fill */}
      {(gradientFill || type === 'area') && (
        <>
          <Defs>
            <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={gradientColors[0]} stopOpacity={0.4} />
              <Stop
                offset="1"
                stopColor={gradientColors[gradientColors.length - 1]}
                stopOpacity={0.05}
              />
            </SvgLinearGradient>
          </Defs>
          <Path d={areaPath} fill={`url(#${gradientId})`} />
        </>
      )}

      {/* Line */}
      {animatedLineProps && !seriesItem.dashed ? (
        <AnimatedPath
          d={linePath}
          stroke={seriesColor}
          strokeWidth={CHART_CONFIG.lineWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1000"
          animatedProps={animatedLineProps}
        />
      ) : (
        <Path
          d={linePath}
          stroke={seriesColor}
          strokeWidth={CHART_CONFIG.lineWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={seriesItem.dashed ? '8,4' : undefined}
        />
      )}

      {/* Data points */}
      {dataPoints.map((point, index) => {
        const { x, y } = ctx.getPointCoords(dataPoints, index);
        const pointValue = Number.isFinite(point.value) ? point.value : 0;
        const isSelected = ctx.selectedIndex === index && ctx.selectedSeries === seriesIndex;
        const isMinMax =
          ctx.minMaxPoints &&
          ((ctx.minMaxPoints.min.index === index &&
            ctx.minMaxPoints.min.seriesIndex === seriesIndex) ||
            (ctx.minMaxPoints.max.index === index &&
              ctx.minMaxPoints.max.seriesIndex === seriesIndex));
        const isMaxPoint =
          !!ctx.minMaxPoints &&
          ctx.minMaxPoints.max.index === index &&
          ctx.minMaxPoints.max.seriesIndex === seriesIndex;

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
              r={
                isSelected
                  ? CHART_CONFIG.activeDotRadius
                  : isMinMax
                    ? CHART_CONFIG.dotRadius + 2
                    : CHART_CONFIG.dotRadius
              }
              fill={ctx.theme.colors.background.primary}
              stroke={
                isMinMax
                  ? isMaxPoint
                    ? ctx.theme.colors.semantic.success
                    : ctx.theme.colors.semantic.error
                  : seriesColor
              }
              strokeWidth={2.5}
            />
            {isSelected && (
              <Circle
                cx={x}
                cy={y}
                r={CHART_CONFIG.activeDotRadius + 4}
                fill="transparent"
                stroke={seriesColor}
                strokeWidth={1.5}
                opacity={0.3}
              />
            )}
            {/* Data label */}
            {ctx.showDataLabels && (
              <SvgText
                x={x}
                y={y - 12}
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

export default LineChartRenderer;
