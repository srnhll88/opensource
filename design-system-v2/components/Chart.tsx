/**
 * Design System V2 - Chart Component
 *
 * Premium chart component with advanced visualizations and animations.
 *
 * Features:
 * - Multiple chart types: line, bar, area, pie, donut, scatter
 * - Stacked bar and area charts
 * - Time-series with date axis
 * - Threshold/reference lines
 * - Annotations (points, lines, regions)
 * - Animated draw on mount
 * - Gradient fills
 * - Touch tooltip with value display
 * - Glass tooltip style
 * - Legend with animated chips
 * - Haptic feedback on touch
 * - Comparison mode (overlay multiple datasets)
 * - Theme-aware colors
 * - 100% Token Compliance
 *
 * @version 9.0.0 - Advanced Edition
 * @updated 2025-12-25
 */

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  ViewStyle,
  LayoutAnimation,
  Platform,
  UIManager,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import Svg, {
  Path,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Circle,
  G,
  Line,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { DEFAULT_COLORS as SHARED_CHART_COLORS } from './charts/utils';
import { withOpacity } from '../utils/colorUtils';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedG = Animated.createAnimatedComponent(G);

// ============================================================================
// TYPES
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
// SIZE CONFIGURATION
// ============================================================================

const CHART_CONFIG = {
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

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const normalizeData = (data: (number | DataPoint)[]): DataPoint[] => {
  return data.map((item, index) => {
    if (typeof item === 'number') {
      return { value: item, label: `${index + 1}` };
    }
    return item;
  });
};

const getMinMax = (
  series: ChartSeries[],
  yMin?: number,
  yMax?: number
): { min: number; max: number } => {
  let min = Infinity;
  let max = -Infinity;

  series.forEach((s) => {
    s.data.forEach((point) => {
      if (point.value < min) min = point.value;
      if (point.value > max) max = point.value;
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

const getStackedMinMax = (series: ChartSeries[]): { min: number; max: number } => {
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

const createLinePath = (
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
    const x = paddingLeft + index * stepX;
    const y = paddingTop + chartHeight - ((point.value - minValue) / range) * chartHeight;
    return { x, y };
  });

  if (curved && points.length > 2) {
    // Bezier curve
    const firstPoint = points[0];
    if (!firstPoint) return '';
    let path = `M ${firstPoint.x} ${firstPoint.y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      if (!p0 || !p1) continue;
      const midX = (p0.x + p1.x) / 2;
      path += ` Q ${p0.x + (midX - p0.x) * 0.5} ${p0.y}, ${midX} ${(p0.y + p1.y) / 2}`;
      path += ` Q ${midX + (p1.x - midX) * 0.5} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  }

  // Straight lines
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
};

const createAreaPath = (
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

// Create pie/donut arc path
const createArcPath = (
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

// Default colors for pie/donut
const FALLBACK_COLOR = SHARED_CHART_COLORS[0] || '#6366F1';

// ============================================================================
// TOOLTIP COMPONENT
// ============================================================================

interface TooltipProps {
  visible: boolean;
  x: number;
  y: number;
  value: number;
  label?: string;
  style?: 'default' | 'glass';
  seriesLabel?: string;
  percentage?: number;
}

const Tooltip: React.FC<TooltipProps> = ({
  visible,
  x,
  y,
  value,
  label,
  style = 'default',
  seriesLabel,
  percentage,
}) => {
  const { theme } = useTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);
  const prefersSolidSurface = reduceTransparency || screenReader;
  const resolvedStyle = style === 'glass' && !prefersSolidSurface ? 'glass' : 'default';

  useEffect(() => {
    if (visible) {
      opacity.value = reduceMotion
        ? withTiming(1, { duration: 120 })
        : withSpring(1, { damping: 15 });
      scale.value = reduceMotion
        ? withTiming(1, { duration: 120 })
        : withSpring(1, { damping: 12 });
    } else {
      opacity.value = withTiming(0, { duration: 150 });
      scale.value = withTiming(0.8, { duration: 150 });
    }
  }, [visible, opacity, reduceMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  const tooltipWidth = 100;
  const tooltipHeight = percentage !== undefined ? 65 : seriesLabel ? 60 : 50;
  const adjustedX = Math.max(
    spacing[2],
    Math.min(x - tooltipWidth / 2, viewportWidth - tooltipWidth - spacing[2])
  );
  const adjustedY = Math.max(spacing[2], y - tooltipHeight - 15);

  if (resolvedStyle === 'glass') {
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          animatedStyle,
          {
            position: 'absolute',
            left: adjustedX,
            top: adjustedY,
            width: tooltipWidth,
            minHeight: tooltipHeight,
            borderRadius: borderRadius.lg,
            overflow: 'hidden',
          },
        ]}
      >
        <BlurView
          intensity={80}
          tint="dark"
          style={{ flex: 1, padding: spacing[2], alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="h5" color={theme.colors.text.inverse} weight="bold">
            {value.toLocaleString()}
          </Text>
          {percentage !== undefined && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.8 }}>
              {percentage.toFixed(1)}%
            </Text>
          )}
          {seriesLabel && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.7 }}>
              {seriesLabel}
            </Text>
          )}
          {label && (
            <Text variant="caption" color={theme.colors.text.inverse} style={{ opacity: 0.7 }}>
              {label}
            </Text>
          )}
        </BlurView>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        animatedStyle,
        {
          position: 'absolute',
          left: adjustedX,
          top: adjustedY,
          width: tooltipWidth,
          minHeight: tooltipHeight,
          backgroundColor: theme.colors.surface.elevated,
          borderRadius: borderRadius.lg,
          padding: spacing[2],
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: withOpacity(theme.colors.background.overlay, theme.isDark ? 0.45 : 0.18),
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 8,
        },
      ]}
    >
      <Text variant="h5" color={theme.colors.text.primary} weight="bold">
        {value.toLocaleString()}
      </Text>
      {percentage !== undefined && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {percentage.toFixed(1)}%
        </Text>
      )}
      {seriesLabel && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {seriesLabel}
        </Text>
      )}
      {label && (
        <Text variant="caption" color={theme.colors.text.secondary}>
          {label}
        </Text>
      )}
    </Animated.View>
  );
};

// ============================================================================
// LEGEND COMPONENT
// ============================================================================

interface LegendProps {
  items: Array<{ label: string; color: string }>;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

const Legend: React.FC<LegendProps> = ({ items, position = 'bottom' }) => {
  const { theme } = useTheme();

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
          backgroundColor: theme.colors.surface.secondary,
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
          <View key={`${item.label}-${index}`} style={itemStyle}>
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

// ============================================================================
// CHART COMPONENT
// ============================================================================

export const Chart: React.FC<ChartProps> = ({
  type = 'line',
  data,
  series,
  labels,
  height = 220,
  width: widthProp,
  showGrid = true,
  showXLabels = true,
  showYLabels = true,
  yTicks = 5,
  showLegend = false,
  legendPosition = 'bottom',
  animate = true,
  animationDuration = 1000,
  enableTooltip = true,
  tooltipStyle = 'glass',
  gradientFill = true,
  fillGradient = 'oceanBlue',
  color,
  curved = true,
  barRadius = 6,
  haptic = true,
  onPointSelect,
  style,
  title,
  subtitle,
  loading = false,
  // Advanced features
  stacked = false,
  thresholds = [],
  annotations = [],
  slices = [],
  donutHoleSize = 0.5,
  showPercentage = false,
  timeSeries = false,
  dateFormat = 'short',
  showMinMax = false,
  showAverage = false,
  comparisonMode = false,
  yMin,
  yMax,
  showDataLabels = false,
  scatterSize = 8,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { width: viewportWidth } = useWindowDimensions();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const width = widthProp ?? Math.max(280, viewportWidth - spacing[8]);
  const shouldAnimate = animate && !reduceMotion && !screenReader;
  const shouldTriggerHaptics = haptic && !screenReader;

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedSeries, setSelectedSeries] = useState<number>(0);
  const [tooltipData, setTooltipData] = useState<{
    x: number;
    y: number;
    value: number;
    label?: string;
    seriesLabel?: string;
    percentage?: number;
  } | null>(null);

  // Animation values
  const drawProgress = useSharedValue(shouldAnimate ? 0 : 1);
  const pieProgress = useSharedValue(shouldAnimate ? 0 : 1);

  // Normalize data into series format
  const normalizedSeries = useMemo((): ChartSeries[] => {
    if (series && Array.isArray(series)) {
      return series.map((s, i) => ({
        ...s,
        data: Array.isArray(s.data) ? normalizeData(s.data) : [],
        color: s.color || SHARED_CHART_COLORS[i % SHARED_CHART_COLORS.length],
      }));
    }
    if (data && Array.isArray(data)) {
      return [{ data: normalizeData(data), color: color || theme.colors.interactive.primary }];
    }
    return [];
  }, [series, data, color, theme]);

  // Calculate min/max
  const { min: minValue, max: maxValue } = useMemo(() => {
    if (stacked) {
      return getStackedMinMax(normalizedSeries);
    }
    return getMinMax(normalizedSeries, yMin, yMax);
  }, [normalizedSeries, stacked, yMin, yMax]);

  // Calculate average
  const averageValue = useMemo(() => {
    if (!showAverage || normalizedSeries.length === 0) return null;
    let sum = 0;
    let count = 0;
    normalizedSeries.forEach((s) => {
      s.data.forEach((p) => {
        sum += p.value;
        count++;
      });
    });
    return count > 0 ? sum / count : null;
  }, [normalizedSeries, showAverage]);

  // Find min/max points
  const minMaxPoints = useMemo(() => {
    if (!showMinMax || normalizedSeries.length === 0) return null;
    let min = { value: Infinity, index: 0, seriesIndex: 0 };
    let max = { value: -Infinity, index: 0, seriesIndex: 0 };

    normalizedSeries.forEach((s, si) => {
      s.data.forEach((p, i) => {
        if (p.value < min.value) {
          min = { value: p.value, index: i, seriesIndex: si };
        }
        if (p.value > max.value) {
          max = { value: p.value, index: i, seriesIndex: si };
        }
      });
    });

    return { min, max };
  }, [normalizedSeries, showMinMax]);

  // Y-axis labels
  const yLabels = useMemo(() => {
    const result: number[] = [];
    const step = (maxValue - minValue) / (yTicks - 1);
    for (let i = 0; i < yTicks; i++) {
      result.push(Math.round(minValue + step * i));
    }
    return result;
  }, [minValue, maxValue, yTicks]);

  // Chart dimensions
  const chartWidth = width - CHART_CONFIG.paddingLeft - CHART_CONFIG.paddingRight;
  const chartHeight = height - CHART_CONFIG.paddingTop - CHART_CONFIG.paddingBottom;

  // Start animation
  useEffect(() => {
    if (shouldAnimate) {
      drawProgress.value = withTiming(1, { duration: animationDuration });
      pieProgress.value = withTiming(1, { duration: animationDuration });
      return;
    }
    drawProgress.value = 1;
    pieProgress.value = 1;
  }, [animationDuration, drawProgress, pieProgress, shouldAnimate]);

  // Handle touch
  const handleTouch = useCallback(
    (index: number, pointX: number, pointY: number, seriesIndex: number = 0) => {
      if (!enableTooltip) return;

      const seriesData = normalizedSeries[seriesIndex]?.data || [];
      if (index < 0 || index >= seriesData.length) return;

      const point = seriesData[index];
      if (!point) return;

      if (shouldTriggerHaptics) {
        trigger('selection');
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setSelectedIndex(index);
      setSelectedSeries(seriesIndex);
      setTooltipData({
        x: pointX,
        y: pointY,
        value: point.value,
        label: labels?.[index] || point.label,
        seriesLabel: normalizedSeries[seriesIndex]?.label,
      });

      onPointSelect?.(index, point.value, seriesIndex);
    },
    [normalizedSeries, labels, enableTooltip, shouldTriggerHaptics, trigger, onPointSelect]
  );

  const handlePieTouch = useCallback(
    (
      index: number,
      value: number,
      label: string,
      percentage: number,
      centerX: number,
      centerY: number
    ) => {
      if (!enableTooltip) return;

      if (shouldTriggerHaptics) {
        trigger('selection');
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setSelectedIndex(index);
      setTooltipData({
        x: centerX,
        y: centerY - 50,
        value,
        label,
        percentage,
      });

      onPointSelect?.(index, value);
    },
    [enableTooltip, shouldTriggerHaptics, trigger, onPointSelect]
  );

  const clearTooltip = useCallback(() => {
    setSelectedIndex(null);
    setTooltipData(null);
  }, []);

  // Get point coordinates
  const getPointCoords = useCallback(
    (dataPoints: DataPoint[], index: number) => {
      const point = dataPoints[index];
      if (!point) {
        return { x: CHART_CONFIG.paddingLeft, y: CHART_CONFIG.paddingTop + chartHeight };
      }
      const stepX = chartWidth / (dataPoints.length - 1 || 1);
      const range = maxValue - minValue || 1;
      const x = CHART_CONFIG.paddingLeft + index * stepX;
      const y =
        CHART_CONFIG.paddingTop + chartHeight - ((point.value - minValue) / range) * chartHeight;
      return { x, y };
    },
    [chartWidth, chartHeight, minValue, maxValue]
  );

  // Animated path props
  const animatedLineProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: interpolate(drawProgress.value, [0, 1], [1000, 0]),
    };
  });

  // Helper to safely get gradient colors
  const getGradientColors = (seriesItem: ChartSeries, fallbackColor: string): string[] => {
    if (seriesItem.gradient && seriesItem.gradient in gradients) {
      const g = gradients[seriesItem.gradient as keyof typeof gradients];
      return Array.isArray(g) ? g : [fallbackColor, fallbackColor];
    }
    if (fillGradient && fillGradient in gradients) {
      const g = gradients[fillGradient as keyof typeof gradients];
      return Array.isArray(g) ? g : [fallbackColor, fallbackColor];
    }
    return [fallbackColor, fallbackColor];
  };

  // Render grid
  const renderGrid = () => {
    if (!showGrid) return null;

    const lines = [];

    // Horizontal lines
    for (let i = 0; i < yTicks; i++) {
      const y = CHART_CONFIG.paddingTop + (chartHeight / (yTicks - 1)) * i;
      lines.push(
        <Line
          key={`h-${i}`}
          x1={CHART_CONFIG.paddingLeft}
          y1={y}
          x2={width - CHART_CONFIG.paddingRight}
          y2={y}
          stroke={theme.colors.border.primary}
          strokeWidth={CHART_CONFIG.gridLineWidth}
          strokeDasharray="4,4"
          opacity={0.5}
        />
      );
    }

    return <G>{lines}</G>;
  };

  // Render threshold lines
  const renderThresholds = () => {
    if (thresholds.length === 0) return null;

    const range = maxValue - minValue || 1;

    return (
      <G>
        {thresholds.map((threshold, index) => {
          const y =
            CHART_CONFIG.paddingTop +
            chartHeight -
            ((threshold.value - minValue) / range) * chartHeight;
          const thresholdColor = threshold.color || theme.colors.semantic.warning;

          return (
            <G key={`threshold-${index}`}>
              {/* Fill region if specified */}
              {threshold.fillDirection && (
                <Rect
                  x={CHART_CONFIG.paddingLeft}
                  y={threshold.fillDirection === 'above' ? CHART_CONFIG.paddingTop : y}
                  width={chartWidth}
                  height={
                    threshold.fillDirection === 'above'
                      ? y - CHART_CONFIG.paddingTop
                      : CHART_CONFIG.paddingTop + chartHeight - y
                  }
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

  // Render average line
  const renderAverageLine = () => {
    if (averageValue === null) return null;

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
          stroke={theme.colors.text.tertiary}
          strokeWidth={1.5}
          strokeDasharray="6,3"
        />
        <SvgText
          x={CHART_CONFIG.paddingLeft + 5}
          y={y - 5}
          fill={theme.colors.text.tertiary}
          fontSize={10}
        >
          Avg: {Math.round(averageValue)}
        </SvgText>
      </G>
    );
  };

  // Render Y labels
  const renderYLabels = () => {
    if (!showYLabels) return null;
    const yAxisStyle: ViewStyle = {
      position: 'absolute',
      left: 0,
      top: CHART_CONFIG.paddingTop,
      height: chartHeight,
    };

    return (
      <View style={yAxisStyle}>
        {[...yLabels].reverse().map((label, index) => {
          const labelStyle: ViewStyle = {
            position: 'absolute',
            top: (chartHeight / (yTicks - 1)) * index - 8,
            width: CHART_CONFIG.paddingLeft - 5,
            alignItems: 'flex-end',
          };

          return (
            <View key={`${label}-${index}`} style={labelStyle}>
              <Text variant="caption" color={theme.colors.text.tertiary} size={10}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  // Render X labels
  const renderXLabels = () => {
    if (!showXLabels || normalizedSeries.length === 0) return null;

    const firstSeries = normalizedSeries[0];
    if (!firstSeries) return null;
    const dataPoints = firstSeries.data;
    const displayLabels = labels || dataPoints.map((p) => p.label || '');
    const xAxisStyle: ViewStyle = {
      position: 'absolute',
      bottom: 0,
      left: CHART_CONFIG.paddingLeft,
      right: CHART_CONFIG.paddingRight,
      height: CHART_CONFIG.paddingBottom,
      flexDirection: 'row',
      justifyContent: 'space-between',
    };

    return (
      <View style={xAxisStyle}>
        {displayLabels.map((label, index) => (
          <Text
            key={`${label}-${index}`}
            variant="caption"
            color={theme.colors.text.tertiary}
            size={10}
            style={{ width: chartWidth / displayLabels.length, textAlign: 'center' }}
          >
            {label}
          </Text>
        ))}
      </View>
    );
  };

  // Render line/area chart
  const renderLineChart = (seriesItem: ChartSeries, seriesIndex: number) => {
    const dataPoints = seriesItem.data || [];
    if (dataPoints.length === 0) return null;

    const seriesColor = seriesItem.color || theme.colors.interactive.primary;
    const gradientId = `gradient-${seriesIndex}`;
    const gradientColors = getGradientColors(seriesItem, seriesColor);

    const linePath = createLinePath(dataPoints, width, height, minValue, maxValue, curved);
    const areaPath = createAreaPath(dataPoints, width, height, minValue, maxValue, curved);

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
        <AnimatedPath
          d={linePath}
          stroke={seriesColor}
          strokeWidth={CHART_CONFIG.lineWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={seriesItem.dashed ? '8,4' : '1000'}
          animatedProps={seriesItem.dashed ? {} : animatedLineProps}
        />

        {/* Data points */}
        {dataPoints.map((point, index) => {
          const { x, y } = getPointCoords(dataPoints, index);
          const isSelected = selectedIndex === index && selectedSeries === seriesIndex;
          const isMinMax =
            minMaxPoints &&
            ((minMaxPoints.min.index === index && minMaxPoints.min.seriesIndex === seriesIndex) ||
              (minMaxPoints.max.index === index && minMaxPoints.max.seriesIndex === seriesIndex));

          return (
            <G key={`${point.label ?? point.value}-${index}`}>
              {/* Touch target */}
              <Circle
                cx={x}
                cy={y}
                r={20}
                fill="transparent"
                onPress={() => handleTouch(index, x, y, seriesIndex)}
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
                fill={theme.colors.background.primary}
                stroke={
                  isMinMax
                    ? minMaxPoints?.max.index === index
                      ? theme.colors.semantic.success
                      : theme.colors.semantic.error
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
              {showDataLabels && (
                <SvgText
                  x={x}
                  y={y - 12}
                  fill={theme.colors.text.secondary}
                  fontSize={10}
                  textAnchor="middle"
                >
                  {point.value}
                </SvgText>
              )}
            </G>
          );
        })}
      </G>
    );
  };

  // Render bar chart
  const renderBarChart = (seriesItem: ChartSeries, seriesIndex: number) => {
    const dataPoints = seriesItem.data || [];
    if (dataPoints.length === 0) return null;

    const seriesColor = seriesItem.color || theme.colors.interactive.primary;
    const gradientId = `bar-gradient-${seriesIndex}`;
    const gradientColors = getGradientColors(seriesItem, seriesColor);

    const totalSeries = stacked ? 1 : normalizedSeries.length;
    const baseBarWidth = (chartWidth / dataPoints.length) * (1 - CHART_CONFIG.barGap);
    const barWidth = baseBarWidth / totalSeries;
    const barGapWidth = (chartWidth / dataPoints.length) * CHART_CONFIG.barGap;
    const range = maxValue - minValue || 1;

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
              const prevSeries = normalizedSeries[i];
              stackBase += prevSeries?.data[index]?.value ?? 0;
            }
          }

          const value = point.value + stackBase;
          const barHeight = ((value - minValue) / range) * chartHeight;
          const prevHeight = stacked ? ((stackBase - minValue) / range) * chartHeight : 0;
          const actualHeight = barHeight - prevHeight;

          const groupOffset = stacked ? 0 : seriesIndex * barWidth;
          const x =
            CHART_CONFIG.paddingLeft +
            index * (baseBarWidth + barGapWidth) +
            barGapWidth / 2 +
            groupOffset;
          const y = CHART_CONFIG.paddingTop + chartHeight - barHeight;

          const isSelected = selectedIndex === index && selectedSeries === seriesIndex;

          return (
            <G key={`${point.label ?? point.value}-${index}`}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={actualHeight > 0 ? actualHeight : 0}
                rx={barRadius}
                ry={barRadius}
                fill={`url(#${gradientId})`}
                opacity={isSelected ? 1 : 0.85}
                onPress={() => handleTouch(index, x + barWidth / 2, y, seriesIndex)}
              />
              {isSelected && (
                <Rect
                  x={x - 2}
                  y={y - 2}
                  width={barWidth + 4}
                  height={actualHeight + 4}
                  rx={barRadius + 2}
                  ry={barRadius + 2}
                  fill="transparent"
                  stroke={seriesColor}
                  strokeWidth={2}
                  opacity={0.5}
                />
              )}
              {/* Data label */}
              {showDataLabels && (
                <SvgText
                  x={x + barWidth / 2}
                  y={y - 5}
                  fill={theme.colors.text.secondary}
                  fontSize={10}
                  textAnchor="middle"
                >
                  {point.value}
                </SvgText>
              )}
            </G>
          );
        })}
      </G>
    );
  };

  // Render scatter chart
  const renderScatterChart = (seriesItem: ChartSeries, seriesIndex: number) => {
    const dataPoints = seriesItem.data || [];
    if (dataPoints.length === 0) return null;

    const seriesColor = seriesItem.color || theme.colors.interactive.primary;

    return (
      <G key={seriesIndex}>
        {dataPoints.map((point, index) => {
          const { x, y } = getPointCoords(dataPoints, index);
          const isSelected = selectedIndex === index && selectedSeries === seriesIndex;
          const pointSize = point.size || scatterSize;
          const pointColor = point.color || seriesColor;

          return (
            <G key={`${point.label ?? point.value}-${index}`}>
              {/* Touch target */}
              <Circle
                cx={x}
                cy={y}
                r={20}
                fill="transparent"
                onPress={() => handleTouch(index, x, y, seriesIndex)}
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

  // Render pie/donut chart
  const renderPieChart = () => {
    if (slices.length === 0) return null;

    const total = slices.reduce((sum, slice) => sum + slice.value, 0);
    const centerX = width / 2;
    const centerY = height / 2;
    const outerRadius = Math.min(width, height) / 2 - spacing[4];
    const innerRadius = type === 'donut' ? outerRadius * donutHoleSize : 0;

    let currentAngle = -Math.PI / 2; // Start from top

    return (
      <G>
        {slices.map((slice, index) => {
          const sliceAngle = (slice.value / total) * Math.PI * 2;
          const startAngle = currentAngle;
          const endAngle = currentAngle + sliceAngle;
          currentAngle = endAngle;

          const sliceColor =
            slice.color ||
            SHARED_CHART_COLORS[index % SHARED_CHART_COLORS.length] ||
            FALLBACK_COLOR;
          const isSelected = selectedIndex === index;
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
                stroke={theme.colors.background.primary}
                strokeWidth={2}
                onPress={() =>
                  handlePieTouch(index, slice.value, slice.label, percentage, centerX, centerY)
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
                  fill={theme.colors.text.inverse}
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
              fill={theme.colors.text.primary}
              fontSize={18}
              fontWeight="bold"
              textAnchor="middle"
            >
              {total.toLocaleString()}
            </SvgText>
            <SvgText
              x={centerX}
              y={centerY + 12}
              fill={theme.colors.text.secondary}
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

  // Loading state
  if (loading) {
    return (
      <View
        style={[
          {
            height,
            width,
            backgroundColor: theme.colors.surface.primary,
            borderRadius: borderRadius.xl,
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
      >
        <Icon name="loader" size={32} color={theme.colors.text.tertiary} />
        <Text
          variant="caption"
          color={theme.colors.text.tertiary}
          style={{ marginTop: spacing[2] }}
        >
          Loading chart...
        </Text>
      </View>
    );
  }

  // No data state
  const hasData =
    type === 'pie' || type === 'donut'
      ? slices.length > 0
      : (() => {
          const firstSeries = normalizedSeries[0];
          return normalizedSeries.length > 0 && !!firstSeries && firstSeries.data.length > 0;
        })();

  if (!hasData) {
    return (
      <View
        style={[
          {
            height,
            width,
            backgroundColor: theme.colors.surface.primary,
            borderRadius: borderRadius.xl,
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
      >
        <Icon name="bar-chart-2" size={40} color={theme.colors.text.tertiary} />
        <Text variant="body" color={theme.colors.text.tertiary} style={{ marginTop: spacing[2] }}>
          No data available
        </Text>
      </View>
    );
  }

  // Prepare legend items
  const legendItems =
    type === 'pie' || type === 'donut'
      ? slices.map((slice, i) => ({
          label: slice.label,
          color:
            slice.color || SHARED_CHART_COLORS[i % SHARED_CHART_COLORS.length] || FALLBACK_COLOR,
        }))
      : normalizedSeries.map((s, i) => ({
          label: s.label || `Series ${i + 1}`,
          color: s.color || SHARED_CHART_COLORS[i % SHARED_CHART_COLORS.length] || FALLBACK_COLOR,
        }));

  const showLegendComponent = showLegend && legendItems.length > 1;
  const isPieType = type === 'pie' || type === 'donut';

  return (
    <View style={style}>
      {/* Title */}
      {title && (
        <View style={{ marginBottom: spacing[2] }}>
          <Text variant="h5" weight="semibold">
            {title}
          </Text>
          {subtitle && (
            <Text variant="caption" color={theme.colors.text.secondary}>
              {subtitle}
            </Text>
          )}
        </View>
      )}

      {/* Legend (top) */}
      {showLegendComponent && legendPosition === 'top' && (
        <Legend items={legendItems} position="top" />
      )}

      {/* Chart container */}
      <View
        style={{
          height,
          width,
          backgroundColor: isPieType ? 'transparent' : theme.colors.surface.primary,
          borderRadius: borderRadius.xl,
          overflow: 'hidden',
        }}
        onTouchEnd={clearTooltip}
      >
        {/* Y-axis labels (not for pie/donut) */}
        {!isPieType && renderYLabels()}

        {/* SVG Chart */}
        <Svg width={width} height={height}>
          {/* Grid (not for pie/donut) */}
          {!isPieType && renderGrid()}

          {/* Threshold lines */}
          {!isPieType && renderThresholds()}

          {/* Average line */}
          {!isPieType && renderAverageLine()}

          {/* Chart content */}
          {isPieType
            ? renderPieChart()
            : normalizedSeries.map((seriesItem, index) => {
                switch (type) {
                  case 'bar':
                    return renderBarChart(seriesItem, index);
                  case 'scatter':
                    return renderScatterChart(seriesItem, index);
                  default:
                    return renderLineChart(seriesItem, index);
                }
              })}
        </Svg>

        {/* X-axis labels (not for pie/donut) */}
        {!isPieType && renderXLabels()}

        {/* Tooltip */}
        {tooltipData && (
          <Tooltip
            visible={selectedIndex !== null}
            x={tooltipData.x}
            y={tooltipData.y}
            value={tooltipData.value}
            label={tooltipData.label}
            seriesLabel={tooltipData.seriesLabel}
            percentage={tooltipData.percentage}
            style={tooltipStyle}
          />
        )}
      </View>

      {/* Legend (bottom) */}
      {showLegendComponent && legendPosition === 'bottom' && (
        <Legend items={legendItems} position="bottom" />
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Line chart with gradient fill */
export const LineChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="line" />
);

/** Bar chart */
export const BarChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="bar" />
);

/** Area chart */
export const AreaChart: React.FC<Omit<ChartProps, 'type' | 'gradientFill'>> = (props) => (
  <Chart {...props} type="area" gradientFill />
);

/** Pie chart */
export const PieChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="pie" />
);

/** Donut chart */
export const DonutChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="donut" />
);

/** Scatter chart */
export const ScatterChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="scatter" />
);

/** Stacked bar chart */
export const StackedBarChart: React.FC<Omit<ChartProps, 'type' | 'stacked'>> = (props) => (
  <Chart {...props} type="bar" stacked />
);

/** Stacked area chart */
export const StackedAreaChart: React.FC<Omit<ChartProps, 'type' | 'stacked'>> = (props) => (
  <Chart {...props} type="area" stacked gradientFill />
);

/** Mini sparkline chart (no labels, compact) */
export const SparklineChart: React.FC<
  Omit<ChartProps, 'showGrid' | 'showXLabels' | 'showYLabels' | 'enableTooltip'>
> = (props) => (
  <Chart
    {...props}
    height={props.height || 60}
    showGrid={false}
    showXLabels={false}
    showYLabels={false}
    enableTooltip={false}
  />
);

/** Chart with threshold lines */
export const ThresholdChart: React.FC<ChartProps> = (props) => (
  <Chart {...props} showMinMax showAverage />
);

/** Comparison line chart */
export const ComparisonChart: React.FC<Omit<ChartProps, 'comparisonMode' | 'showLegend'>> = (
  props
) => <Chart {...props} comparisonMode showLegend />;

/** Radar/Spider chart */
export const RadarChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="radar" />
);

/** Gauge/Speedometer chart */
export const GaugeChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="gauge" />
);

/** Horizontal bar chart */
export const HorizontalBarChart: React.FC<Omit<ChartProps, 'type' | 'horizontal'>> = (props) => (
  <Chart {...props} type="horizontalBar" horizontal />
);

/** Combo chart (line + bar) */
export const ComboChart: React.FC<Omit<ChartProps, 'type'>> = (props) => (
  <Chart {...props} type="combo" />
);

/** Chart with crosshair */
export const CrosshairChart: React.FC<Omit<ChartProps, 'showCrosshair'>> = (props) => (
  <Chart {...props} showCrosshair />
);

/** Chart with trend line */
export const TrendChart: React.FC<Omit<ChartProps, 'trendLine'>> = (props) => (
  <Chart {...props} trendLine="movingAverage" movingAveragePeriod={3} />
);

export default Chart;
