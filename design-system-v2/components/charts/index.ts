/**
 * Design System V2 - Charts Submodule
 *
 * Barrel exports for chart subcomponents.
 * Import the main Chart component from '../Chart' for the unified API.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

// Types
export type {
  ChartType,
  DataPoint,
  ChartSeries,
  ThresholdLine,
  Annotation,
  PieSlice,
  RadarAxis,
  RadarDataset,
  GaugeConfig,
  ChartProps,
  ChartRenderContext,
} from './types';

// Utilities
export {
  CHART_CONFIG,
  DEFAULT_COLORS,
  normalizeData,
  getMinMax,
  getStackedMinMax,
  createLinePath,
  createAreaPath,
  createArcPath,
  clamp,
  formatChartValue,
} from './utils';

// Sub-components
export { ChartTooltip } from './ChartTooltip';
export type { ChartTooltipProps } from './ChartTooltip';

export { ChartLegend } from './ChartLegend';
export type { LegendItem, ChartLegendProps } from './ChartLegend';

export {
  ChartGrid,
  ChartThresholds,
  ChartAverageLine,
  ChartYLabels,
  ChartXLabels,
} from './ChartGrid';

// Renderers
export { LineChartRenderer } from './LineChartRenderer';
export { BarChartRenderer } from './BarChartRenderer';
export { ScatterChartRenderer } from './ScatterChartRenderer';
export { PieChartRenderer } from './PieChartRenderer';
