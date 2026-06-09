/**
 * Design System V2 - Chart Grid & Overlays
 *
 * Grid lines, threshold lines, average line, and axis labels.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React from 'react';
import { View } from 'react-native';
import { Line, Rect, G, Text as SvgText } from 'react-native-svg';
import { Text } from '../Text';
import { CHART_CONFIG, formatChartValue } from './utils';
import type { ThresholdLine } from './types';

// ============================================================================
// GRID
// ============================================================================

export interface ChartGridProps {
  width: number;
  chartWidth: number;
  chartHeight: number;
  yTicks: number;
  borderColor: string;
}

export const ChartGrid: React.FC<ChartGridProps> = ({
  width,
  chartWidth,
  chartHeight,
  yTicks,
  borderColor,
}) => {
  void chartWidth;
  const safeTicks = Math.max(2, yTicks);
  const lines: React.ReactNode[] = [];

  for (let i = 0; i < safeTicks; i++) {
    const y = CHART_CONFIG.paddingTop + (chartHeight / (safeTicks - 1)) * i;
    lines.push(
      <Line
        key={`h-${i}`}
        x1={CHART_CONFIG.paddingLeft}
        y1={y}
        x2={width - CHART_CONFIG.paddingRight}
        y2={y}
        stroke={borderColor}
        strokeWidth={CHART_CONFIG.gridLineWidth}
        strokeDasharray="4,4"
        opacity={0.5}
      />
    );
  }

  return <G>{lines}</G>;
};

// ============================================================================
// THRESHOLD LINES
// ============================================================================

export interface ChartThresholdsProps {
  thresholds: ThresholdLine[];
  width: number;
  chartWidth: number;
  chartHeight: number;
  minValue: number;
  maxValue: number;
  defaultColor: string;
}

export const ChartThresholds: React.FC<ChartThresholdsProps> = ({
  thresholds,
  width,
  chartWidth,
  chartHeight,
  minValue,
  maxValue,
  defaultColor,
}) => {
  if (thresholds.length === 0) return null;

  const range = maxValue - minValue || 1;

  return (
    <G>
      {thresholds.map((threshold, index) => {
        const y =
          CHART_CONFIG.paddingTop +
          chartHeight -
          ((threshold.value - minValue) / range) * chartHeight;
        const thresholdColor = threshold.color || defaultColor;
        const fillHeight =
          threshold.fillDirection === 'above'
            ? y - CHART_CONFIG.paddingTop
            : CHART_CONFIG.paddingTop + chartHeight - y;

        return (
          <G key={`threshold-${index}`}>
            {/* Fill region if specified */}
            {threshold.fillDirection && fillHeight > 0 && (
              <Rect
                x={CHART_CONFIG.paddingLeft}
                y={threshold.fillDirection === 'above' ? CHART_CONFIG.paddingTop : y}
                width={chartWidth}
                height={fillHeight}
                fill={threshold.fillColor || thresholdColor}
                opacity={0.1}
              />
            )}
            {/* Threshold line */}
            <Line
              x1={CHART_CONFIG.paddingLeft}
              y1={y}
              x2={width - CHART_CONFIG.paddingRight}
              y2={y}
              stroke={thresholdColor}
              strokeWidth={2}
              strokeDasharray={threshold.dashed ? '8,4' : undefined}
            />
            {/* Label */}
            {threshold.label && (
              <SvgText
                x={width - CHART_CONFIG.paddingRight - 5}
                y={y - 5}
                fill={thresholdColor}
                fontSize={10}
                textAnchor="end"
              >
                {threshold.label}
              </SvgText>
            )}
          </G>
        );
      })}
    </G>
  );
};

// ============================================================================
// AVERAGE LINE
// ============================================================================

export interface ChartAverageLineProps {
  averageValue: number;
  width: number;
  chartHeight: number;
  minValue: number;
  maxValue: number;
  color: string;
  valueFormatter?: (value: number) => string;
}

export const ChartAverageLine: React.FC<ChartAverageLineProps> = ({
  averageValue,
  width,
  chartHeight,
  minValue,
  maxValue,
  color,
  valueFormatter,
}) => {
  const range = maxValue - minValue || 1;
  const y =
    CHART_CONFIG.paddingTop + chartHeight - ((averageValue - minValue) / range) * chartHeight;

  return (
    <G>
      <Line
        x1={CHART_CONFIG.paddingLeft}
        y1={y}
        x2={width - CHART_CONFIG.paddingRight}
        y2={y}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray="6,3"
      />
      <SvgText x={CHART_CONFIG.paddingLeft + 5} y={y - 5} fill={color} fontSize={10}>
        Avg: {formatChartValue(Math.round(averageValue), valueFormatter)}
      </SvgText>
    </G>
  );
};

// ============================================================================
// Y-AXIS LABELS
// ============================================================================

export interface ChartYLabelsProps {
  yLabels: number[];
  yTicks: number;
  chartHeight: number;
  textColor: string;
}

export const ChartYLabels: React.FC<ChartYLabelsProps> = ({
  yLabels,
  yTicks,
  chartHeight,
  textColor,
}) => {
  const safeTicks = Math.max(2, yTicks);
  const yAxisStyle = {
    position: 'absolute' as const,
    left: 0,
    top: CHART_CONFIG.paddingTop,
    height: chartHeight,
  };

  return (
    <View style={yAxisStyle}>
      {[...yLabels].reverse().map((label, index) =>
        (() => {
          const labelStyle = {
            position: 'absolute' as const,
            top: (chartHeight / (safeTicks - 1)) * index - 8,
            width: CHART_CONFIG.paddingLeft - 5,
            alignItems: 'flex-end' as const,
          };
          return (
            <View key={`${label}-${index}`} style={labelStyle}>
              <Text variant="caption" color={textColor} size={10}>
                {label}
              </Text>
            </View>
          );
        })()
      )}
    </View>
  );
};

// ============================================================================
// X-AXIS LABELS
// ============================================================================

export interface ChartXLabelsProps {
  labels: string[];
  chartWidth: number;
  textColor: string;
}

export const ChartXLabels: React.FC<ChartXLabelsProps> = ({ labels, chartWidth, textColor }) => {
  if (labels.length === 0) return null;
  const labelWidth = chartWidth / Math.max(labels.length, 1);
  const xAxisStyle = {
    position: 'absolute' as const,
    bottom: 0,
    left: CHART_CONFIG.paddingLeft,
    right: CHART_CONFIG.paddingRight,
    height: CHART_CONFIG.paddingBottom,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
  };

  return (
    <View style={xAxisStyle}>
      {labels.map((label, index) => (
        <Text
          key={`${label}-${index}`}
          variant="caption"
          color={textColor}
          size={10}
          style={{ width: labelWidth, textAlign: 'center' }}
        >
          {label}
        </Text>
      ))}
    </View>
  );
};
