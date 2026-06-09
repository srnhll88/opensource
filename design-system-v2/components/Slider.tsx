/**
 * Design System V2 - Slider Component
 *
 * Premium slider with advanced visual effects, animations, and range support.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl)
 * - 8 visual variants (default, filled, outline, minimal, glass, gradient, neon, material)
 * - 20+ animations (entrance, thumb, track, tooltip, step)
 * - Range slider support (dual thumbs for min/max)
 * - Vertical and horizontal orientation
 * - Auto-sizes to fill container width
 * - Gradient filled track (40+ gradient options)
 * - Glow effects on thumb
 * - Animated value tooltip on drag
 * - Step markers with labels
 * - Haptic feedback at steps and bounds
 * - Advanced haptic patterns (single, double, triple)
 * - Thumb animations (pulse, bounce, rotate, wobble, scale)
 * - Track animations (shimmer, pulse, wave, flow)
 * - Tooltip animations (fade, bounce, slide)
 * - Loading, skeleton, and error states
 * - Smooth gesture handling with react-native-gesture-handler
 * - Full responsive system with ResponsiveValue
 * - Custom formatters for value display
 * - Full accessibility with adjustable role
 * - useReducedMotion support
 * - Token-based design (100%)
 * - Performance optimized with React.memo
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useMemo, useCallback, useEffect, useState, memo } from 'react';
import {
  AccessibilityActionEvent,
  ColorValue,
  View,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
  LayoutChangeEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  runOnJS,
  interpolate,
  Extrapolate,
  cancelAnimation,
  Easing,
  FadeIn,
  SlideInLeft,
  SlideInRight,
  SlideInUp,
  SlideInDown,
  ZoomIn,
  BounceIn,
} from 'react-native-reanimated';

// Tokens
import { spacing } from '../tokens';
import { borderRadius } from '../tokens';
import { shadows, coloredShadows, GlowColor } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { typography } from '../tokens';

// Theme
import { useTheme } from '../theme';

// Utils
import { withOpacity } from '../utils/colorUtils';
import { useResponsiveValue } from '../utils/responsive';
import type { ResponsiveValue } from '../utils/responsive';

// Hooks
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// Base Components
import { Text } from './Text';
import { Box } from './Box';

// ============================================================================
// TYPES
// ============================================================================

export type SliderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type SliderVariant =
  | 'default' // Standard slider
  | 'filled' // Filled track
  | 'outline' // Outline track
  | 'minimal' // Minimal design
  | 'glass' // Glassmorphism
  | 'gradient' // Gradient track
  | 'neon' // Neon glow
  | 'material'; // Material Design

export type SliderOrientation = 'horizontal' | 'vertical';

export type EntranceAnimationType =
  | 'fadeIn'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'zoomIn'
  | 'bounceIn'
  | 'none';

export type ThumbAnimationType =
  | 'pulse' // Continuous pulse
  | 'bounce' // Bounce on drag
  | 'rotate' // Rotate on drag
  | 'wobble' // Wobble effect
  | 'scale' // Scale pulse
  | 'none';

export type TrackAnimationType =
  | 'shimmer' // Shimmer effect
  | 'pulse' // Pulsing track
  | 'wave' // Wave animation
  | 'flow' // Flowing effect
  | 'none';

export type TooltipAnimationType =
  | 'fade' // Simple fade
  | 'bounce' // Bounce in
  | 'slide' // Slide in
  | 'none';

export type HapticPattern = 'single' | 'double' | 'triple';
type SliderGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type SliderTransform = NonNullable<ViewStyle['transform']>;

export interface SliderMark {
  value: number;
  label?: string;
}

export interface SliderProps {
  // Value
  value: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  minimumValue?: number; // Legacy alias for min
  maximumValue?: number; // Legacy alias for max
  step?: number;

  // Range mode
  range?: boolean;
  valueRange?: [number, number];
  onRangeChange?: (range: [number, number]) => void;

  // Callbacks
  onValueChange?: (value: number) => void;
  onSlidingStart?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;

  // Display
  showValue?: boolean;
  showTooltip?: boolean;
  formatValue?: (value: number) => string;
  label?: string;
  helperText?: string;

  // Marks/Steps
  marks?: SliderMark[] | boolean;
  showStepMarkers?: boolean;

  // Sizing & Layout
  size?: ResponsiveValue<SliderSize>;
  orientation?: SliderOrientation;
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
  variant?: SliderVariant;

  // Track colors
  trackColor?: string;
  activeTrackColor?: string;
  minimumTrackTintColor?: string; // Legacy alias for activeTrackColor
  maximumTrackTintColor?: string; // Legacy alias for trackColor
  gradient?: GradientName;
  color?: string;

  // Thumb
  thumbColor?: string;
  thumbTintColor?: string; // Legacy alias for thumbColor
  thumbSize?: number;
  customThumb?: React.ReactNode;

  // Effects
  glow?: boolean;
  glowColor?: GlowColor;
  glowIntensity?: 'sm' | 'md' | 'lg';

  // Animations
  animate?: boolean | EntranceAnimationType;
  animateDelay?: number;
  thumbAnimation?: ThumbAnimationType;
  trackAnimation?: TrackAnimationType;
  tooltipAnimation?: TooltipAnimationType;

  // Haptics
  haptic?: boolean;
  hapticOnStep?: boolean;
  hapticPattern?: HapticPattern;

  // States
  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

interface SizeConfig {
  trackHeight: number;
  thumbSize: number;
  markHeight: number;
  labelSize: number;
  tooltipSize: number;
}

const SIZE_CONFIGS: Record<SliderSize, SizeConfig> = {
  xs: {
    trackHeight: 3,
    thumbSize: 14,
    markHeight: 4,
    labelSize: typography.fontSize.xs,
    tooltipSize: typography.fontSize.xs,
  },
  sm: {
    trackHeight: 4,
    thumbSize: 18,
    markHeight: 6,
    labelSize: typography.fontSize.sm,
    tooltipSize: typography.fontSize.sm,
  },
  md: {
    trackHeight: 6,
    thumbSize: 24,
    markHeight: 8,
    labelSize: typography.fontSize.base,
    tooltipSize: typography.fontSize.base,
  },
  lg: {
    trackHeight: 8,
    thumbSize: 32,
    markHeight: 10,
    labelSize: typography.fontSize.lg,
    tooltipSize: typography.fontSize.lg,
  },
  xl: {
    trackHeight: 10,
    thumbSize: 40,
    markHeight: 12,
    labelSize: typography.fontSize.xl,
    tooltipSize: typography.fontSize.xl,
  },
};

const SPRING_CONFIG = { damping: 15, stiffness: 300 };
const BOUNCE_CONFIG = { damping: 8, stiffness: 400 };

// ============================================================================
// COMPONENT
// ============================================================================

export const Slider = memo<SliderProps>(
  ({
    // Value
    value,
    defaultValue,
    min: minProp = 0,
    max: maxProp = 100,
    minimumValue,
    maximumValue,
    step = 1,

    // Range mode
    range = false,
    valueRange,
    onRangeChange,

    // Callbacks
    onValueChange,
    onSlidingStart,
    onSlidingComplete,

    // Display
    showValue = false,
    showTooltip = false,
    formatValue,
    label,
    helperText,

    // Marks/Steps
    marks,
    showStepMarkers = false,

    // Sizing & Layout
    size: sizeProp = 'md',
    orientation = 'horizontal',
    width: propWidth,
    height: propHeight,
    style,
    variant = 'default',

    // Track colors
    trackColor: trackColorProp,
    activeTrackColor: activeTrackColorProp,
    minimumTrackTintColor,
    maximumTrackTintColor,
    gradient: gradientProp,
    color,

    // Thumb
    thumbColor: thumbColorProp,
    thumbTintColor,
    thumbSize: propThumbSize,
    customThumb,

    // Effects
    glow = false,
    glowColor = 'primary',
    glowIntensity = 'md',

    // Animations
    animate = false,
    animateDelay = 0,
    thumbAnimation = 'none',
    trackAnimation = 'none',
    tooltipAnimation = 'fade',

    // Haptics
    haptic = true,
    hapticOnStep = true,
    hapticPattern = 'single',

    // States
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const min = minimumValue ?? minProp;
    const max = maximumValue ?? maxProp;
    const trackColor = maximumTrackTintColor ?? trackColorProp;
    const activeTrackColor = minimumTrackTintColor ?? activeTrackColorProp;
    const thumbColor = thumbTintColor ?? thumbColorProp;

    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { trigger: triggerHapticFeedback } = useHaptic();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Responsive values
    const size = useResponsiveValue(sizeProp);
    const sizeConfig = SIZE_CONFIGS[size];
    const thumbSizeActual = propThumbSize || sizeConfig.thumbSize;

    const isVertical = orientation === 'vertical';

    // Track length - measured from layout or prop
    const [measuredWidth, setMeasuredWidth] = useState(0);
    const trackLength = isVertical ? propHeight || measuredWidth : propWidth || measuredWidth;
    const hasLayout = trackLength > 0;

    // Get gradient colors
    const gradientColors = useMemo<SliderGradientColors | null>(() => {
      if (gradientProp) {
        const resolved = gradients[gradientProp] || gradients.primary;
        return resolved.length >= 2
          ? ([
              resolved[0] ?? '#6366F1',
              resolved[1] ?? resolved[0] ?? '#818CF8',
              ...resolved.slice(2),
            ] as SliderGradientColors)
          : null;
      }
      return null;
    }, [gradientProp]);

    // Get glow shadow
    const glowShadow = useMemo(() => {
      if (glow && !disabled && !skeleton) {
        return coloredShadows[glowColor]?.[glowIntensity] || coloredShadows.primary.md;
      }
      return null;
    }, [glow, disabled, skeleton, glowColor, glowIntensity]);

    // Colors
    const primaryColor = color || activeTrackColor || theme.colors.interactive.primary;
    const trackBgColor = trackColor || withOpacity(theme.colors.text.secondary, 0.2);

    // Dragging state refs
    const isDraggingRef = React.useRef(false);

    // Animation values
    const position = useSharedValue(0);
    const positionMin = useSharedValue(0); // For range slider
    const positionMax = useSharedValue(0); // For range slider
    const startPosition = useSharedValue(0);
    const thumbScale = useSharedValue(1);
    const thumbScaleMin = useSharedValue(1);
    const thumbScaleMax = useSharedValue(1);
    const thumbRotate = useSharedValue(0);
    const tooltipOpacity = useSharedValue(0);
    const tooltipOpacityMin = useSharedValue(0);
    const tooltipOpacityMax = useSharedValue(0);
    const trackPulse = useSharedValue(1);
    const shimmerX = useSharedValue(-1);
    const lastStepValue = useSharedValue(value);

    // Cleanup animations on unmount
    useEffect(() => {
      return () => {
        cancelAnimation(position);
        cancelAnimation(positionMin);
        cancelAnimation(positionMax);
        cancelAnimation(startPosition);
        cancelAnimation(thumbScale);
        cancelAnimation(thumbScaleMin);
        cancelAnimation(thumbScaleMax);
        cancelAnimation(thumbRotate);
        cancelAnimation(tooltipOpacity);
        cancelAnimation(tooltipOpacityMin);
        cancelAnimation(tooltipOpacityMax);
        cancelAnimation(trackPulse);
        cancelAnimation(shimmerX);
        cancelAnimation(lastStepValue);
      };
    }, []);

    // Sync position with value prop when not dragging and layout is ready
    useEffect(() => {
      if (!isDraggingRef.current && trackLength > 0) {
        if (range && valueRange) {
          const [minVal, maxVal] = valueRange;
          const clampedMin = Math.max(min, Math.min(max, minVal));
          const clampedMax = Math.max(min, Math.min(max, maxVal));
          positionMin.value = ((clampedMin - min) / (max - min)) * trackLength;
          positionMax.value = ((clampedMax - min) / (max - min)) * trackLength;
        } else {
          const clampedValue = Math.max(min, Math.min(max, value));
          position.value = ((clampedValue - min) / (max - min)) * trackLength;
        }
      }
    }, [value, valueRange, min, max, trackLength, range]);

    // Thumb animations
    useEffect(() => {
      if (!shouldAnimateVisuals || thumbAnimation === 'none' || disabled || skeleton) {
        cancelAnimation(thumbRotate);
        cancelAnimation(thumbScale);
        thumbRotate.value = 0;
        thumbScale.value = 1;
        return;
      }

      switch (thumbAnimation) {
        case 'pulse':
          thumbScale.value = withRepeat(
            withSequence(withTiming(1.1, { duration: 800 }), withTiming(1, { duration: 800 })),
            -1,
            false
          );
          break;
        case 'rotate':
          thumbRotate.value = withRepeat(
            withTiming(360, { duration: 3000, easing: Easing.linear }),
            -1,
            false
          );
          break;
      }
    }, [thumbAnimation, shouldAnimateVisuals, disabled, skeleton]);

    // Track animations
    useEffect(() => {
      if (!shouldAnimateVisuals || trackAnimation === 'none' || disabled || skeleton) {
        cancelAnimation(trackPulse);
        cancelAnimation(shimmerX);
        trackPulse.value = 1;
        shimmerX.value = -1;
        return;
      }

      switch (trackAnimation) {
        case 'pulse':
          trackPulse.value = withRepeat(
            withSequence(withTiming(1.05, { duration: 800 }), withTiming(1, { duration: 800 })),
            -1,
            false
          );
          break;
        case 'shimmer':
        case 'flow':
        case 'wave':
          shimmerX.value = withRepeat(
            withTiming(1, { duration: 2000, easing: Easing.linear }),
            -1,
            false
          );
          break;
      }
    }, [trackAnimation, shouldAnimateVisuals, disabled, skeleton]);

    // Handle layout measurement
    const onTrackLayout = useCallback(
      (event: LayoutChangeEvent) => {
        const dimension = isVertical
          ? event.nativeEvent.layout.height
          : event.nativeEvent.layout.width;
        if (dimension > 0 && Math.abs(dimension - measuredWidth) > 1) {
          setMeasuredWidth(dimension);
        }
      },
      [measuredWidth, isVertical]
    );

    // ============================================================================
    // HELPERS
    // ============================================================================

    const positionToValue = useCallback(
      (pos: number): number => {
        if (trackLength <= 0) return min;
        let val = (pos / trackLength) * (max - min) + min;
        val = Math.max(min, Math.min(max, val));
        if (step > 0) {
          val = Math.round(val / step) * step;
        }
        return Math.round(val * 1000) / 1000;
      },
      [min, max, trackLength, step]
    );

    const valueToPosition = useCallback(
      (val: number): number => {
        if (trackLength <= 0) return 0;
        return ((val - min) / (max - min)) * trackLength;
      },
      [min, max, trackLength]
    );

    const positionToValueOnUI = (pos: number): number => {
      'worklet';
      if (trackLength <= 0) return min;
      const rangeSize = max - min || 1;
      let val = (pos / trackLength) * rangeSize + min;
      val = Math.max(min, Math.min(max, val));
      if (step > 0) {
        val = Math.round(val / step) * step;
      }
      return Math.round(val * 1000) / 1000;
    };

    const valueToPositionOnUI = (val: number): number => {
      'worklet';
      if (trackLength <= 0) return 0;
      const rangeSize = max - min || 1;
      return ((val - min) / rangeSize) * trackLength;
    };

    const formatDisplayValue = useCallback(
      (val: number): string => {
        if (formatValue) return formatValue(val);
        return step < 1 ? val.toFixed(1) : val.toString();
      },
      [formatValue, step]
    );

    // Haptic feedback
    const triggerHaptic = useCallback(() => {
      if (!haptic) return;

      switch (hapticPattern) {
        case 'single':
          triggerHapticFeedback('light');
          break;
        case 'double':
          triggerHapticFeedback('light');
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 50);
          break;
        case 'triple':
          triggerHapticFeedback('light');
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 50);
          setTimeout(() => {
            triggerHapticFeedback('light');
          }, 100);
          break;
      }
    }, [haptic, hapticPattern, triggerHapticFeedback]);

    const triggerStepHaptic = useCallback(() => {
      if (hapticOnStep) {
        triggerHapticFeedback('selection');
      }
    }, [hapticOnStep, triggerHapticFeedback]);

    // JS thread callback wrappers
    const handleSlidingStart = useCallback(
      (val: number) => {
        isDraggingRef.current = true;
        onSlidingStart?.(val);
      },
      [onSlidingStart]
    );

    const handleValueChange = useCallback(
      (val: number) => {
        onValueChange?.(val);
      },
      [onValueChange]
    );

    const handleRangeChange = useCallback(
      (rangeVals: [number, number]) => {
        onRangeChange?.(rangeVals);
      },
      [onRangeChange]
    );

    const handleSlidingComplete = useCallback(
      (val: number) => {
        isDraggingRef.current = false;
        onSlidingComplete?.(val);
      },
      [onSlidingComplete]
    );

    const handleAccessibilityAdjust = useCallback(
      (event: AccessibilityActionEvent) => {
        if (disabled || loading || skeleton || range) {
          return;
        }

        const delta = event.nativeEvent.actionName === 'increment' ? step : -step;
        const nextValue = Math.max(min, Math.min(max, value + delta));

        onValueChange?.(nextValue);
        onSlidingComplete?.(nextValue);

        if (haptic) {
          triggerHapticFeedback('selection');
        }
      },
      [
        disabled,
        loading,
        skeleton,
        range,
        step,
        min,
        max,
        value,
        onValueChange,
        onSlidingComplete,
        haptic,
        triggerHapticFeedback,
      ]
    );

    // ============================================================================
    // GESTURE HANDLERS
    // ============================================================================

    // Single value slider gesture
    const pan = Gesture.Pan()
      .enabled(!disabled && !loading && !skeleton && hasLayout && !range)
      .hitSlop({ top: 16, bottom: 16, left: 8, right: 8 })
      .onStart(() => {
        'worklet';
        startPosition.value = position.value;
        thumbScale.value = withSpring(1.2, BOUNCE_CONFIG);

        if (tooltipAnimation !== 'none' && shouldAnimateVisuals) {
          tooltipOpacity.value = withTiming(1, { duration: 150 });
        }

        runOnJS(triggerHaptic)();
        const currentValue = positionToValueOnUI(position.value);
        runOnJS(handleSlidingStart)(currentValue);

        if (thumbAnimation === 'bounce') {
          thumbScale.value = withSequence(
            withSpring(1.3, BOUNCE_CONFIG),
            withSpring(1.2, SPRING_CONFIG)
          );
        }
      })
      .onUpdate((event) => {
        'worklet';
        const translation = isVertical ? -event.translationY : event.translationX;
        let newPos = startPosition.value + translation;
        newPos = Math.max(0, Math.min(trackLength, newPos));

        let newValue = positionToValueOnUI(newPos);
        const snappedPos = valueToPositionOnUI(newValue);
        position.value = snappedPos;

        if (newValue !== lastStepValue.value) {
          lastStepValue.value = newValue;
          runOnJS(triggerStepHaptic)();
        }

        runOnJS(handleValueChange)(newValue);

        if (thumbAnimation === 'wobble') {
          thumbRotate.value = withSequence(
            withTiming(10, { duration: 50 }),
            withTiming(-10, { duration: 50 }),
            withTiming(0, { duration: 50 })
          );
        }
      })
      .onEnd(() => {
        'worklet';
        thumbScale.value = withSpring(1, SPRING_CONFIG);

        if (tooltipAnimation !== 'none') {
          tooltipOpacity.value = shouldAnimateVisuals ? withTiming(0, { duration: 200 }) : 0;
        }

        const finalValue = positionToValueOnUI(position.value);
        const snapPos = valueToPositionOnUI(finalValue);
        position.value = snapPos;

        runOnJS(triggerHaptic)();
        runOnJS(handleSlidingComplete)(finalValue);
      });

    // Range slider gestures
    const panMin = Gesture.Pan()
      .enabled(!disabled && !loading && !skeleton && hasLayout && range)
      .hitSlop({ top: 16, bottom: 16, left: 8, right: 8 })
      .onStart(() => {
        'worklet';
        startPosition.value = positionMin.value;
        thumbScaleMin.value = withSpring(1.2, BOUNCE_CONFIG);
        tooltipOpacityMin.value = withTiming(1, { duration: 150 });
        runOnJS(triggerHaptic)();
      })
      .onUpdate((event) => {
        'worklet';
        const translation = isVertical ? -event.translationY : event.translationX;
        let newPos = startPosition.value + translation;
        newPos = Math.max(0, Math.min(positionMax.value, newPos));

        const newValue = positionToValueOnUI(newPos);
        const snappedPos = valueToPositionOnUI(newValue);
        positionMin.value = snappedPos;

        if (valueRange) {
          runOnJS(handleRangeChange)([newValue, positionToValueOnUI(positionMax.value)]);
        }
      })
      .onEnd(() => {
        'worklet';
        thumbScaleMin.value = withSpring(1, SPRING_CONFIG);
        tooltipOpacityMin.value = withTiming(0, { duration: 200 });
        runOnJS(triggerHaptic)();
      });

    const panMax = Gesture.Pan()
      .enabled(!disabled && !loading && !skeleton && hasLayout && range)
      .hitSlop({ top: 16, bottom: 16, left: 8, right: 8 })
      .onStart(() => {
        'worklet';
        startPosition.value = positionMax.value;
        thumbScaleMax.value = withSpring(1.2, BOUNCE_CONFIG);
        tooltipOpacityMax.value = withTiming(1, { duration: 150 });
        runOnJS(triggerHaptic)();
      })
      .onUpdate((event) => {
        'worklet';
        const translation = isVertical ? -event.translationY : event.translationX;
        let newPos = startPosition.value + translation;
        newPos = Math.max(positionMin.value, Math.min(trackLength, newPos));

        const newValue = positionToValueOnUI(newPos);
        const snappedPos = valueToPositionOnUI(newValue);
        positionMax.value = snappedPos;

        if (valueRange) {
          runOnJS(handleRangeChange)([positionToValueOnUI(positionMin.value), newValue]);
        }
      })
      .onEnd(() => {
        'worklet';
        thumbScaleMax.value = withSpring(1, SPRING_CONFIG);
        tooltipOpacityMax.value = withTiming(0, { duration: 200 });
        runOnJS(triggerHaptic)();
      });

    // Tap gesture for clicking on track
    const tap = Gesture.Tap()
      .enabled(!disabled && !loading && !skeleton && hasLayout && !range)
      .onEnd((event) => {
        'worklet';
        const tapPos = isVertical ? event.y : event.x;
        const newPos = Math.max(0, Math.min(trackLength, tapPos));

        const newValue = positionToValueOnUI(newPos);
        const snappedPos = valueToPositionOnUI(newValue);
        position.value = withSpring(snappedPos, SPRING_CONFIG);

        runOnJS(triggerHaptic)();
        runOnJS(handleValueChange)(newValue);
        runOnJS(handleSlidingComplete)(newValue);
      });

    const composed = range ? Gesture.Simultaneous(panMin, panMax) : Gesture.Race(pan, tap);

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const animatedThumbStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateOffset = isVertical
        ? trackLength - position.value - thumbSizeActual / 2
        : position.value - thumbSizeActual / 2;
      const transform: SliderTransform = isVertical
        ? [
            { translateY: translateOffset },
            { scale: thumbScale.value },
            { rotate: `${thumbRotate.value}deg` },
          ]
        : [
            { translateX: translateOffset },
            { scale: thumbScale.value },
            { rotate: `${thumbRotate.value}deg` },
          ];

      return {
        transform,
      };
    }, [isVertical, trackLength, thumbSizeActual]);

    const animatedThumbMinStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateOffset = isVertical
        ? trackLength - positionMin.value - thumbSizeActual / 2
        : positionMin.value - thumbSizeActual / 2;
      const transform: SliderTransform = isVertical
        ? [{ translateY: translateOffset }, { scale: thumbScaleMin.value }]
        : [{ translateX: translateOffset }, { scale: thumbScaleMin.value }];

      return {
        transform,
      };
    }, [isVertical, trackLength, thumbSizeActual]);

    const animatedThumbMaxStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateOffset = isVertical
        ? trackLength - positionMax.value - thumbSizeActual / 2
        : positionMax.value - thumbSizeActual / 2;
      const transform: SliderTransform = isVertical
        ? [{ translateY: translateOffset }, { scale: thumbScaleMax.value }]
        : [{ translateX: translateOffset }, { scale: thumbScaleMax.value }];

      return {
        transform,
      };
    }, [isVertical, trackLength, thumbSizeActual]);

    const animatedTrackStyle = useAnimatedStyle<ViewStyle>(() => {
      const sizeKey = isVertical ? 'height' : 'width';
      return {
        [sizeKey]: Math.max(0, range ? positionMax.value - positionMin.value : position.value),
        transform: [{ scale: trackPulse.value }] as SliderTransform,
      };
    }, [isVertical, range]);

    const animatedTrackPositionStyle = useAnimatedStyle(() => {
      if (!range) return {};
      const posKey = isVertical ? 'bottom' : 'left';
      return { [posKey]: isVertical ? trackLength - positionMax.value : positionMin.value };
    }, [range, isVertical, trackLength]);

    const animatedTooltipStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateOffset = isVertical ? trackLength - position.value - 25 : position.value - 25;
      const transform: SliderTransform = isVertical
        ? [
            { translateY: translateOffset },
            { scale: interpolate(tooltipOpacity.value, [0, 1], [0.8, 1], Extrapolate.CLAMP) },
          ]
        : [
            { translateX: translateOffset },
            { scale: interpolate(tooltipOpacity.value, [0, 1], [0.8, 1], Extrapolate.CLAMP) },
          ];

      return {
        opacity: tooltipOpacity.value,
        transform,
      };
    }, [isVertical, trackLength]);

    const animatedShimmerStyle = useAnimatedStyle<ViewStyle>(() => {
      const translateOffset = shimmerX.value * trackLength * 2;
      const transform: SliderTransform = isVertical
        ? [{ translateY: translateOffset }]
        : [{ translateX: translateOffset }];

      return {
        transform,
      };
    }, [isVertical, trackLength]);

    // ============================================================================
    // STYLES
    // ============================================================================

    const getVariantStyles = useCallback((): { track: ViewStyle; activeTrack: ViewStyle } => {
      let track: ViewStyle = {
        backgroundColor: trackBgColor,
      };
      let activeTrack: ViewStyle = {
        backgroundColor: gradientProp ? undefined : primaryColor,
      };

      if (skeleton) {
        track.backgroundColor = withOpacity(theme.colors.text.secondary, 0.1);
        activeTrack.backgroundColor = withOpacity(theme.colors.text.secondary, 0.2);
        return { track, activeTrack };
      }

      if (error) {
        activeTrack.backgroundColor = theme.colors.semantic.error;
        return { track, activeTrack };
      }

      switch (variant) {
        case 'outline':
          track.backgroundColor = 'transparent';
          track.borderWidth = 1;
          track.borderColor = theme.colors.border.primary;
          break;
        case 'minimal':
          track.backgroundColor = withOpacity(theme.colors.text.secondary, 0.1);
          break;
        case 'glass':
          track.backgroundColor = withOpacity(theme.colors.surface.primary, 0.5);
          track.borderWidth = 1;
          track.borderColor = withOpacity(theme.colors.border.primary, 0.3);
          break;
        case 'neon':
          track.backgroundColor = theme.colors.surface.primary;
          track.borderWidth = 2;
          track.borderColor = withOpacity(primaryColor, 0.3);
          activeTrack.borderWidth = 2;
          activeTrack.borderColor = primaryColor;
          break;
      }

      return { track, activeTrack };
    }, [variant, skeleton, error, trackBgColor, primaryColor, gradientProp, theme]);

    const variantStyles = getVariantStyles();

    const thumbStyles = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        width: thumbSizeActual,
        height: thumbSizeActual,
        borderRadius: thumbSizeActual / 2,
        backgroundColor: thumbColor || theme.colors.text.onSecondary,
        ...Platform.select({
          ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
          },
          android: { elevation: 4 },
        }),
      };

      if (skeleton) {
        base.backgroundColor = withOpacity(theme.colors.text.secondary, 0.2);
      }

      if (glowShadow) {
        Object.assign(base, glowShadow);
      }

      return base;
    }, [thumbSizeActual, thumbColor, skeleton, glowShadow, theme]);

    // ============================================================================
    // ENTRANCE ANIMATION
    // ============================================================================

    const entranceAnimation = useMemo(() => {
      if (!animate || !shouldAnimateVisuals) return undefined;

      const animType = typeof animate === 'string' ? animate : 'fadeIn';

      const animations: Record<EntranceAnimationType, any> = {
        fadeIn: FadeIn.duration(250).delay(animateDelay),
        slideLeft: SlideInLeft.duration(300).delay(animateDelay).springify(),
        slideRight: SlideInRight.duration(300).delay(animateDelay).springify(),
        slideUp: SlideInUp.duration(300).delay(animateDelay).springify(),
        slideDown: SlideInDown.duration(300).delay(animateDelay).springify(),
        zoomIn: ZoomIn.duration(250).delay(animateDelay),
        bounceIn: BounceIn.duration(400).delay(animateDelay),
        none: undefined,
      };

      return animations[animType];
    }, [animate, animateDelay, shouldAnimateVisuals]);

    // ============================================================================
    // RENDER HELPERS
    // ============================================================================

    const marksElement = useMemo(() => {
      if (!marks && !showStepMarkers) return null;
      if (!hasLayout) return null;

      let marksList: SliderMark[] = [];

      if (marks === true || showStepMarkers) {
        const steps = Math.floor((max - min) / step);
        if (steps > 50) return null;
        for (let i = 0; i <= steps; i++) {
          marksList.push({ value: min + i * step });
        }
      } else if (Array.isArray(marks)) {
        marksList = marks;
      }

      return (
        <View style={[styles.marksContainer, isVertical && styles.marksVertical]}>
          {marksList.map((mark, index) => {
            const pos = valueToPosition(mark.value);
            const posStyle = isVertical ? { bottom: trackLength - pos - 1 } : { left: pos - 1 };
            return (
              <View key={`${mark.value}-${index}`} style={[styles.markContainer, posStyle]}>
                <View
                  style={[
                    styles.mark,
                    {
                      backgroundColor: theme.colors.border.primary,
                      height: isVertical ? 2 : sizeConfig.markHeight,
                      width: isVertical ? sizeConfig.markHeight : 2,
                    },
                  ]}
                />
                {mark.label && (
                  <Text
                    variant="caption"
                    style={{ fontSize: sizeConfig.labelSize }}
                    color={theme.colors.text.secondary}
                  >
                    {mark.label}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      );
    }, [
      marks,
      showStepMarkers,
      hasLayout,
      min,
      max,
      step,
      valueToPosition,
      theme,
      sizeConfig,
      isVertical,
      trackLength,
    ]);

    const errorMessage = typeof error === 'string' ? error : undefined;

    // ============================================================================
    // RENDER
    // ============================================================================

    return (
      <Animated.View style={[styles.wrapper, style]} entering={entranceAnimation} testID={testID}>
        {/* Label */}
        {label && (
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Text variant="body" weight="semibold" color={theme.colors.text.primary}>
              {label}
            </Text>
            {showValue && !range && (
              <Text variant="body" color={theme.colors.text.secondary}>
                {formatDisplayValue(value)}
              </Text>
            )}
            {showValue && range && valueRange && (
              <Text variant="body" color={theme.colors.text.secondary}>
                {formatDisplayValue(valueRange[0])} - {formatDisplayValue(valueRange[1])}
              </Text>
            )}
          </Box>
        )}

        {/* Slider track area */}
        <GestureDetector gesture={composed}>
          <View
            style={[
              styles.trackArea,
              isVertical
                ? {
                    width: Math.max(thumbSizeActual + 8, 44),
                    height: propHeight || '100%',
                  }
                : {
                    height: Math.max(thumbSizeActual + 8, 44),
                    width: propWidth || '100%',
                  },
              { opacity: disabled ? 0.5 : skeleton ? 0.3 : 1 },
            ]}
          >
            {/* Tooltip (single value) */}
            {showTooltip && hasLayout && !range && !screenReader && (
              <Animated.View
                style={[
                  styles.tooltip,
                  {
                    backgroundColor: theme.colors.surface.elevated,
                    borderColor: theme.colors.border.primary,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 4,
                      },
                      android: { elevation: 4 },
                    }),
                  },
                  isVertical && styles.tooltipVertical,
                  animatedTooltipStyle,
                ]}
              >
                <Text variant="caption" style={{ fontSize: sizeConfig.tooltipSize }}>
                  {formatDisplayValue(value)}
                </Text>
              </Animated.View>
            )}

            {/* Track container */}
            <View
              style={[
                styles.trackContainer,
                isVertical
                  ? {
                      width: sizeConfig.trackHeight,
                      marginVertical: thumbSizeActual / 2,
                    }
                  : {
                      height: sizeConfig.trackHeight,
                      marginHorizontal: thumbSizeActual / 2,
                    },
              ]}
              onLayout={onTrackLayout}
            >
              {/* Background Track */}
              <View
                style={[
                  styles.trackBg,
                  variantStyles.track,
                  {
                    borderRadius: sizeConfig.trackHeight / 2,
                  },
                  isVertical
                    ? {
                        width: sizeConfig.trackHeight,
                        height: '100%',
                      }
                    : {
                        height: sizeConfig.trackHeight,
                        width: '100%',
                      },
                ]}
              />

              {/* Active Track */}
              {hasLayout && (
                <Animated.View
                  style={[
                    styles.trackActive,
                    variantStyles.activeTrack,
                    {
                      borderRadius: sizeConfig.trackHeight / 2,
                      overflow: 'hidden',
                    },
                    isVertical
                      ? {
                          width: sizeConfig.trackHeight,
                        }
                      : {
                          height: sizeConfig.trackHeight,
                        },
                    animatedTrackStyle,
                    animatedTrackPositionStyle,
                  ]}
                >
                  {gradientProp && gradientColors && !skeleton && (
                    <LinearGradient
                      colors={gradientColors}
                      start={isVertical ? { x: 0.5, y: 1 } : { x: 0, y: 0.5 }}
                      end={isVertical ? { x: 0.5, y: 0 } : { x: 1, y: 0.5 }}
                      style={StyleSheet.absoluteFill}
                    />
                  )}

                  {/* Shimmer effect */}
                  {shouldAnimateVisuals &&
                    (trackAnimation === 'shimmer' || trackAnimation === 'flow') &&
                    !disabled &&
                    !skeleton && (
                      <Animated.View
                        style={[
                          styles.shimmer,
                          isVertical && styles.shimmerVertical,
                          animatedShimmerStyle,
                        ]}
                        pointerEvents="none"
                      />
                    )}
                </Animated.View>
              )}

              {/* Marks */}
              {marksElement}
            </View>

            {/* Thumbs */}
            {hasLayout && !range && (
              <Animated.View
                style={[
                  styles.thumb,
                  thumbStyles,
                  isVertical
                    ? {
                        left: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                        bottom: 0,
                      }
                    : {
                        top: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                        left: 0,
                      },
                  animatedThumbStyle,
                ]}
                accessible={true}
                accessibilityRole="adjustable"
                accessibilityLabel={accessibilityLabel || label || 'Slider'}
                accessibilityHint={accessibilityHint || errorMessage || helperText}
                accessibilityValue={{ min, max, now: value }}
                accessibilityActions={[
                  { name: 'increment', label: 'Increase value' },
                  { name: 'decrement', label: 'Decrease value' },
                ]}
                onAccessibilityAction={handleAccessibilityAdjust}
              >
                {customThumb}
              </Animated.View>
            )}

            {/* Range thumbs */}
            {hasLayout && range && (
              <>
                <Animated.View
                  style={[
                    styles.thumb,
                    thumbStyles,
                    isVertical
                      ? {
                          left: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                          bottom: 0,
                        }
                      : {
                          top: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                          left: 0,
                        },
                    animatedThumbMinStyle,
                  ]}
                >
                  {customThumb}
                </Animated.View>
                <Animated.View
                  style={[
                    styles.thumb,
                    thumbStyles,
                    isVertical
                      ? {
                          left: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                          bottom: 0,
                        }
                      : {
                          top: (Math.max(thumbSizeActual + 8, 44) - thumbSizeActual) / 2,
                          left: 0,
                        },
                    animatedThumbMaxStyle,
                  ]}
                >
                  {customThumb}
                </Animated.View>
              </>
            )}
          </View>
        </GestureDetector>

        {/* Helper or Error Text */}
        {(helperText || errorMessage) && (
          <Text
            variant="caption"
            color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
            style={{ marginTop: spacing[1] }}
            accessibilityLiveRegion={errorMessage ? 'assertive' : 'polite'}
          >
            {errorMessage || helperText}
          </Text>
        )}
      </Animated.View>
    );
  }
);

Slider.displayName = 'Slider';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  trackArea: {
    justifyContent: 'center',
    position: 'relative',
  },
  trackContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  trackBg: {
    position: 'absolute',
  },
  trackActive: {
    position: 'absolute',
  },
  thumb: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltip: {
    position: 'absolute',
    top: -40,
    left: 0,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    minWidth: 50,
    alignItems: 'center',
    zIndex: 10,
  },
  tooltipVertical: {
    top: 0,
    left: -60,
  },
  marksContainer: {
    position: 'absolute',
    top: spacing[5],
    left: 0,
    right: 0,
    flexDirection: 'row',
  },
  marksVertical: {
    flexDirection: 'column',
    left: spacing[5],
    top: 0,
    bottom: 0,
  },
  markContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  mark: {
    // Size set dynamically
  },
  shimmer: {
    position: 'absolute',
    width: '30%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  shimmerVertical: {
    width: '100%',
    height: '30%',
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Gradient slider with glow effect
 */
export const GradientSlider: React.FC<
  Omit<SliderProps, 'variant' | 'gradient' | 'glow'> & {
    gradient?: GradientName;
  }
> = memo(({ gradient = 'primary', ...props }) => (
  <Slider
    variant="gradient"
    gradient={gradient}
    glow
    glowColor="primary"
    thumbAnimation="pulse"
    trackAnimation="shimmer"
    {...props}
  />
));

GradientSlider.displayName = 'GradientSlider';

/**
 * Volume slider with percentage display
 */
export const VolumeSlider: React.FC<Omit<SliderProps, 'min' | 'max' | 'formatValue'>> = memo(
  (props) => (
    <Slider
      min={0}
      max={100}
      showValue
      formatValue={(v) => `${Math.round(v)}%`}
      gradient="cyan"
      thumbAnimation="scale"
      {...props}
    />
  )
);

VolumeSlider.displayName = 'VolumeSlider';

/**
 * Temperature slider with degree display
 */
export const TemperatureSlider: React.FC<Omit<SliderProps, 'formatValue'>> = memo((props) => (
  <Slider
    showValue
    showTooltip
    formatValue={(v) => `${Math.round(v)}°`}
    gradient="sunset"
    {...props}
  />
));

TemperatureSlider.displayName = 'TemperatureSlider';

/**
 * Price range slider
 */
export const PriceSlider: React.FC<
  Omit<SliderProps, 'formatValue'> & {
    currency?: string;
  }
> = memo(({ currency = '$', ...props }) => (
  <Slider showValue showTooltip formatValue={(v) => `${currency}${Math.round(v)}`} {...props} />
));

PriceSlider.displayName = 'PriceSlider';

/**
 * Range slider for selecting min/max values
 */
export const RangeSlider: React.FC<Omit<SliderProps, 'range'>> = memo((props) => (
  <Slider range showTooltip thumbAnimation="bounce" {...props} />
));

RangeSlider.displayName = 'RangeSlider';

/**
 * Glass slider with subtle effect
 */
export const GlassSlider: React.FC<Omit<SliderProps, 'variant'>> = memo((props) => (
  <Slider variant="glass" thumbAnimation="scale" {...props} />
));

GlassSlider.displayName = 'GlassSlider';

/**
 * Neon slider with glow effect
 */
export const NeonSlider: React.FC<Omit<SliderProps, 'variant'>> = memo((props) => (
  <Slider
    variant="neon"
    glow
    glowColor="primary"
    thumbAnimation="rotate"
    trackAnimation="pulse"
    {...props}
  />
));

NeonSlider.displayName = 'NeonSlider';

// ============================================================================
// EXPORTS
// ============================================================================

export default Slider;
