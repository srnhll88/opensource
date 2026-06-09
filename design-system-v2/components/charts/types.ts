/**
 * Design System V2 - Chart Types
 *
 * Shared type definitions for all chart components.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import { ViewStyle } from 'react-native';
import { GradientName } from '../../tokens';

// ============================================================================
// CHART TYPES
// ============================================================================

export type ChartType =
  | 'line'
  | 'bar'
  | 'area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'radar'
  | 'gauge'
  | 'horizontalBar'
  | 'combo';

export interface DataPoint {
  value: number;
  label?: string;
  /** Date for time-series charts */
  date?: Date | string;
  /** Optional color override for this point */
  color?: string;
  /** Size for scatter plots */
  size?: number;
}

export interface ChartSeries {
  data: DataPoint[];
  color?: string;
  gradient?: GradientName;
  label?: string;
  /** For stacked charts - which stack group */
  stack?: string;
  /** Dashed line */
  dashed?: boolean;
}

export interface ThresholdLine {
  /** Y-axis value */
  value: number;
  /** Line color */
  color?: string;
  /** Label for the threshold */
  label?: string;
  /** Dashed line style */
  dashed?: boolean;
  /** Show fill above or below */
  fillDirection?: 'above' | 'below';
  /** Fill color/opacity */
  fillColor?: string;
}

export interface Annotation {
  /** Type of annotation */
  type: 'point' | 'line' | 'region';
  /** X position (data index or date) */
  x?: number | Date | string;
  /** Y position (value) */
  y?: number;
  /** End X for regions/lines */
  x2?: number | Date | string;
  /** End Y for horizontal lines */
  y2?: number;
  /** Label text */
  label?: string;
  /** Color */
  color?: string;
  /** Icon for point annotations */
  icon?: string;
}

export interface PieSlice {
  value: number;
  label: string;
  color?: string;
  gradient?: GradientName;
}

export interface RadarAxis {
  /** Axis label */
  label: string;
  /** Maximum value for this axis */
  max?: number;
}

export interface RadarDataset {
  /** Values for each axis */
  values: number[];
  /** Dataset color */
  color?: string;
  /** Dataset label */
  label?: string;
  /** Fill opacity (0-1) */
  fillOpacity?: number;
}

export interface GaugeConfig {
  /** Current value */
  value: number;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Color ranges */
  ranges?: Array<{
    from: number;
    to: number;
    color: string;
    label?: string;
  }>;
  /** Show value label */
  showValue?: boolean;
  /** Value suffix (e.g., '%', 'km/h') */
  suffix?: string;
  /** Arc start angle in degrees */
  startAngle?: number;
  /** Arc end angle in degrees */
  endAngle?: number;
  /** Needle color */
  needleColor?: string;
}

export interface ChartProps {
  /** Chart type */
  type?: ChartType;
  /** Single series data (array of values or DataPoint objects) */
  data?: (number | DataPoint)[];
  /** Multiple series */
  series?: ChartSeries[];
  /** X-axis labels */
  labels?: string[];
  /** Chart height */
  height?: number;
  /** Chart width */
  width?: number;
  /** Show grid lines */
  showGrid?: boolean;
  /** Show X-axis labels */
  showXLabels?: boolean;
  /** Show Y-axis labels */
  showYLabels?: boolean;
  /** Number of Y-axis ticks */
  yTicks?: number;
  /** Show legend */
  showLegend?: boolean;
  /** Legend position */
  legendPosition?: 'top' | 'bottom' | 'left' | 'right';
  /** Animate on mount */
  animate?: boolean;
  /** Animation duration in ms */
  animationDuration?: number;
  /** Enable touch tooltip */
  enableTooltip?: boolean;
  /** Tooltip style */
  tooltipStyle?: 'default' | 'glass';
  /** Show gradient fill under line/area */
  gradientFill?: boolean;
  /** Default gradient for fill */
  fillGradient?: GradientName;
  /** Line/bar color */
  color?: string;
  /** Curve type for line chart */
  curved?: boolean;
  /** Bar corner radius */
  barRadius?: number;
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Callback when point is selected */
  onPointSelect?: (index: number, value: number, seriesIndex?: number) => void;
  /** Container style */
  style?: ViewStyle;
  /** Title */
  title?: string;
  /** Subtitle */
  subtitle?: string;
  /** Loading state */
  loading?: boolean;

  // Advanced features
  /** Stack mode for bar/area charts */
  stacked?: boolean;
  /** Threshold/reference lines */
  thresholds?: ThresholdLine[];
  /** Annotations */
  annotations?: Annotation[];
  /** Pie/donut slices */
  slices?: PieSlice[];
  /** Donut hole size (0-1) */
  donutHoleSize?: number;
  /** Show percentage on pie/donut */
  showPercentage?: boolean;
  /** Time-series mode - parses dates */
  timeSeries?: boolean;
  /** Date format for time-series */
  dateFormat?: 'short' | 'medium' | 'long';
  /** Show min/max markers */
  showMinMax?: boolean;
  /** Show average line */
  showAverage?: boolean;
  /** Comparison mode - overlay datasets */
  comparisonMode?: boolean;
  /** Y-axis min value (auto if not set) */
  yMin?: number;
  /** Y-axis max value (auto if not set) */
  yMax?: number;
  /** Show data labels on chart */
  showDataLabels?: boolean;
  /** Scatter point size */
  scatterSize?: number;

  // Premium features
  /** Radar chart axes */
  radarAxes?: RadarAxis[];
  /** Radar chart datasets */
  radarDatasets?: RadarDataset[];
  /** Gauge configuration */
  gauge?: GaugeConfig;
  /** Show crosshair on touch */
  showCrosshair?: boolean;
  /** Value formatter for tooltips and labels */
  valueFormatter?: (value: number) => string;
  /** Horizontal bar chart */
  horizontal?: boolean;
  /** Combo chart: secondary series type */
  comboType?: 'line' | 'bar';
  /** Secondary Y-axis */
  showSecondaryYAxis?: boolean;
  /** Secondary Y-axis label */
  secondaryYAxisLabel?: string;
  /** Trend line type */
  trendLine?: 'none' | 'linear' | 'movingAverage';
  /** Moving average period */
  movingAveragePeriod?: number;
}

// ============================================================================
// RENDER CONTEXT - shared state for chart renderers
// ============================================================================

export interface ChartRenderContext {
  width: number;
  height: number;
  chartWidth: number;
  chartHeight: number;
  minValue: number;
  maxValue: number;
  selectedIndex: number | null;
  selectedSeries: number;
  handleTouch: (index: number, pointX: number, pointY: number, seriesIndex?: number) => void;
  handlePieTouch: (
    index: number,
    value: number,
    label: string,
    percentage: number,
    centerX: number,
    centerY: number
  ) => void;
  getPointCoords: (dataPoints: DataPoint[], index: number) => { x: number; y: number };
  animatedLineProps: Record<string, any>;
  normalizedSeries: ChartSeries[];
  showDataLabels: boolean;
  minMaxPoints: {
    min: { value: number; index: number; seriesIndex: number };
    max: { value: number; index: number; seriesIndex: number };
  } | null;
  valueFormatter?: (value: number) => string;
  getGradientColors: (seriesItem: ChartSeries, fallbackColor: string) => string[];
  theme: any;
}
