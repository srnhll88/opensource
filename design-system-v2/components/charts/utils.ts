/**
 * Design System V2 - Chart Utilities
 *
 * Shared constants, path generators, and data normalization for charts.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import { spacing } from '../../tokens';
import { accentPalette, brandPalette, semanticPalette } from '../../tokens/palette';
import type { DataPoint, ChartSeries } from './types';

// ============================================================================
// CONSTANTS
// ============================================================================

export const CHART_CONFIG = {
  paddingLeft: 40,
  paddingRight: spacing[4],
  paddingTop: spacing[4],
  paddingBottom: 30,
  dotRadius: 6,
  activeDotRadius: 10,
  lineWidth: 2.5,
  gridLineWidth: 1,
  barGap: 0.2, // 20% gap between bars
  pieRadius: 80,
  donutWidth: 30,
};

export const DEFAULT_COLORS = [
  accentPalette.indigo,
  accentPalette.violet,
  accentPalette.rose,
  accentPalette.orange,
  accentPalette.gold,
  semanticPalette.success,
  accentPalette.teal,
  brandPalette.cyan,
  accentPalette.blue,
  semanticPalette.info,
];

// ============================================================================
// DATA NORMALIZATION
// ============================================================================

export const normalizeData = (data: (number | DataPoint)[]): DataPoint[] => {
  return data.map((item, index) => {
    if (typeof item === 'number') {
      return { value: item, label: `${index + 1}` };
    }
    return {
      ...item,
      value: Number.isFinite(item.value) ? item.value : 0,
    };
  });
};

// ============================================================================
// MIN/MAX CALCULATION
// ============================================================================

export const getMinMax = (
  series: ChartSeries[],
  yMin?: number,
  yMax?: number
): { min: number; max: number } => {
  if (series.length === 0 || series.every((s) => !s.data || s.data.length === 0)) {
    if (yMin !== undefined || yMax !== undefined) {
      const fallbackMin = yMin ?? 0;
      const fallbackMax = yMax ?? Math.max(fallbackMin + 1, 100);
      return {
        min: Math.min(fallbackMin, fallbackMax - 1),
        max: Math.max(fallbackMax, fallbackMin + 1),
      };
    }
    return { min: 0, max: 100 };
  }

  let min = Infinity;
  let max = -Infinity;

  series.forEach((s) => {
    s.data.forEach((point) => {
      const value = Number.isFinite(point.value) ? point.value : 0;
      if (value < min) min = value;
      if (value > max) max = value;
    });
  });

  // Use provided values if set
  if (yMin !== undefined) min = yMin;
  if (yMax !== undefined) max = yMax;

  // Add padding
  const range = max - min || 1;
  const padding = range * 0.1;
  return {
    min: yMin !== undefined ? min : Math.floor(min - padding),
    max: yMax !== undefined ? max : Math.ceil(max + padding),
  };
};

export const getStackedMinMax = (series: ChartSeries[]): { min: number; max: number } => {
  const firstSeries = series[0];
  if (!firstSeries || firstSeries.data.length === 0) {
    return { min: 0, max: 100 };
  }

  const dataLength = firstSeries.data.length;
  let max = 0;

  for (let i = 0; i < dataLength; i++) {
    let sum = 0;
    series.forEach((s) => {
      const point = s.data[i];
      if (point) {
        sum += point.value;
      }
    });
    if (sum > max) max = sum;
  }

  return { min: 0, max: Math.ceil(max * 1.1) };
};

// ============================================================================
// PATH GENERATORS
// ============================================================================

export const createLinePath = (
  data: DataPoint[],
  width: number,
  height: number,
  minValue: number,
  maxValue: number,
  curved: boolean,
  paddingLeft: number = CHART_CONFIG.paddingLeft,
  paddingRight: number = CHART_CONFIG.paddingRight,
  paddingTop: number = CHART_CONFIG.paddingTop,
  paddingBottom: number = CHART_CONFIG.paddingBottom
): string => {
  if (data.length === 0) return '';

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const stepX = chartWidth / (data.length - 1 || 1);
  const range = maxValue - minValue || 1;

  const points = data.map((point, index) => {
    const value = Number.isFinite(point.value) ? point.value : minValue;
    const x = paddingLeft + index * stepX;
    const y = paddingTop + chartHeight - ((value - minValue) / range) * chartHeight;
    return { x, y };
  });

  if (curved && points.length > 2) {
    // Bezier curve
    const firstPoint = points[0];
    if (!firstPoint) {
      return '';
    }

    let path = `M ${firstPoint.x} ${firstPoint.y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      if (!p0 || !p1) {
        continue;
      }
      const midX = (p0.x + p1.x) / 2;
      path += ` Q ${p0.x + (midX - p0.x) * 0.5} ${p0.y}, ${midX} ${(p0.y + p1.y) / 2}`;
      path += ` Q ${midX + (p1.x - midX) * 0.5} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  }

  // Straight lines
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
};

export const createAreaPath = (
  data: DataPoint[],
  width: number,
  height: number,
  minValue: number,
  maxValue: number,
  curved: boolean,
  baseY?: number
): string => {
  const linePath = createLinePath(data, width, height, minValue, maxValue, curved);
  if (!linePath) return '';

  const chartWidth = width - CHART_CONFIG.paddingLeft - CHART_CONFIG.paddingRight;
  const chartHeight = height - CHART_CONFIG.paddingTop - CHART_CONFIG.paddingBottom;
  const actualBaseY = baseY ?? CHART_CONFIG.paddingTop + chartHeight;

  const lastX =
    CHART_CONFIG.paddingLeft + (data.length - 1) * (chartWidth / (data.length - 1 || 1));
  const firstX = CHART_CONFIG.paddingLeft;

  return `${linePath} L ${lastX} ${actualBaseY} L ${firstX} ${actualBaseY} Z`;
};

export const createArcPath = (
  startAngle: number,
  endAngle: number,
  outerRadius: number,
  innerRadius: number,
  centerX: number,
  centerY: number
): string => {
  const startOuter = {
    x: centerX + outerRadius * Math.cos(startAngle),
    y: centerY + outerRadius * Math.sin(startAngle),
  };
  const endOuter = {
    x: centerX + outerRadius * Math.cos(endAngle),
    y: centerY + outerRadius * Math.sin(endAngle),
  };
  const startInner = {
    x: centerX + innerRadius * Math.cos(endAngle),
    y: centerY + innerRadius * Math.sin(endAngle),
  };
  const endInner = {
    x: centerX + innerRadius * Math.cos(startAngle),
    y: centerY + innerRadius * Math.sin(startAngle),
  };

  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  if (innerRadius === 0) {
    // Pie slice
    return `M ${centerX} ${centerY} L ${startOuter.x} ${startOuter.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y} Z`;
  }

  // Donut slice
  return `M ${startOuter.x} ${startOuter.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y} L ${startInner.x} ${startInner.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${endInner.x} ${endInner.y} Z`;
};

export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};

export const formatChartValue = (value: number, formatter?: (value: number) => string): string => {
  if (formatter) {
    return formatter(value);
  }
  if (!Number.isFinite(value)) {
    return '0';
  }
  return value.toLocaleString();
};
