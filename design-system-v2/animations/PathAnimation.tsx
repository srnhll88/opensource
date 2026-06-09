// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * Design System V2 - Path Animation Component
 *
 * Premium SVG path drawing animations.
 *
 * Features:
 * - Stroke drawing animation
 * - Multiple path support
 * - Configurable speed and delay
 * - Easing options
 * - Loop and reverse support
 * - Progress control
 * - Preset shapes (checkmark, circle, arrow, etc.)
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect } from 'react';
import { View, ViewStyle, StyleProp, ViewProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTheme } from '../theme';

// Create animated SVG components
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ============================================================================
// TYPES
// ============================================================================

export type PathEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export interface PathAnimationProps extends ViewProps {
  /** SVG path data (d attribute) */
  path: string;
  /** Path stroke color */
  color?: string;
  /** Stroke width */
  strokeWidth?: number;
  /** SVG viewBox width */
  width?: number;
  /** SVG viewBox height */
  height?: number;
  /** Animation duration in ms */
  duration?: number;
  /** Delay before animation starts */
  delay?: number;
  /** Animation easing */
  easing?: PathEasing;
  /** Loop the animation */
  loop?: boolean;
  /** Reverse animation on complete */
  reverse?: boolean;
  /** Initial progress (0-1) */
  initialProgress?: number;
  /** Fill color after animation */
  fillColor?: string;
  /** Fill on complete */
  fillOnComplete?: boolean;
  /** Callback when animation completes */
  onComplete?: () => void;
  /** Stroke line cap */
  strokeLinecap?: 'butt' | 'round' | 'square';
  /** Stroke line join */
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface MultiPathAnimationProps extends ViewProps {
  /** Array of paths with individual configs */
  paths: {
    d: string;
    color?: string;
    strokeWidth?: number;
    delay?: number;
    duration?: number;
  }[];
  /** SVG viewBox width */
  width?: number;
  /** SVG viewBox height */
  height?: number;
  /** Base delay between paths */
  staggerDelay?: number;
  /** Default duration */
  duration?: number;
  /** Default color */
  color?: string;
  /** Default stroke width */
  strokeWidth?: number;
  /** Callback when all animations complete */
  onComplete?: () => void;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getEasing = (easing: PathEasing) => {
  switch (easing) {
    case 'linear':
      return Easing.linear;
    case 'easeIn':
      return Easing.in(Easing.ease);
    case 'easeOut':
      return Easing.out(Easing.ease);
    case 'easeInOut':
      return Easing.inOut(Easing.ease);
    default:
      return Easing.out(Easing.ease);
  }
};

// Approximate path length calculation
const approximatePathLength = (path: string): number => {
  // This is a rough estimate - in production you might measure actual paths
  const commands = path.match(/[MLHVCSQTAZ]/gi) || [];
  return commands.length * 50 + 100;
};

// ============================================================================
// PATH ANIMATION COMPONENT
// ============================================================================

export const PathAnimation: React.FC<PathAnimationProps> = ({
  path,
  color,
  strokeWidth = 2,
  width = 100,
  height = 100,
  duration = 1000,
  delay = 0,
  easing = 'easeOut',
  loop = false,
  reverse = false,
  initialProgress = 0,
  fillColor,
  fillOnComplete = false,
  onComplete,
  strokeLinecap = 'round',
  strokeLinejoin = 'round',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const progress = useSharedValue(initialProgress);
  const pathLength = approximatePathLength(path);

  const strokeColor = color || theme.colors.interactive.primary;

  useEffect(() => {
    const callback = onComplete
      ? (finished?: boolean) => {
          if (finished) {
            runOnJS(onComplete)();
          }
        }
      : undefined;

    let animation = withTiming<number>(1, {
      duration,
      easing: getEasing(easing),
    });

    if (reverse) {
      animation = withSequence(
        withTiming(1, { duration, easing: getEasing(easing) }),
        withTiming(0, { duration, easing: getEasing(easing) })
      );
    }

    if (loop) {
      animation = withRepeat(animation, -1, reverse);
    }

    progress.value = withDelay(delay, animation);

    if (onComplete && !loop) {
      const totalDuration = delay + duration * (reverse ? 2 : 1);
      const timeout = setTimeout(() => onComplete(), totalDuration);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [duration, delay, easing, loop, reverse, onComplete]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: pathLength * (1 - progress.value),
    fill: fillOnComplete && progress.value === 1 ? fillColor || strokeColor : 'none',
  }));

  return (
    <View style={style} {...rest}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <AnimatedPath
          d={path}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={pathLength}
          strokeLinecap={strokeLinecap}
          strokeLinejoin={strokeLinejoin}
          fill="none"
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
};

// ============================================================================
// MULTI-PATH ANIMATION COMPONENT
// ============================================================================

export const MultiPathAnimation: React.FC<MultiPathAnimationProps> = ({
  paths,
  width = 100,
  height = 100,
  staggerDelay = 200,
  duration = 800,
  color,
  strokeWidth = 2,
  onComplete,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const defaultColor = color || theme.colors.interactive.primary;

  return (
    <View style={style} {...rest}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {paths.map((pathConfig, index) => {
          const pathDelay = (pathConfig.delay ?? 0) + index * staggerDelay;
          const pathDuration = pathConfig.duration ?? duration;
          const pathColor = pathConfig.color ?? defaultColor;
          const pathStrokeWidth = pathConfig.strokeWidth ?? strokeWidth;
          const pathLength = approximatePathLength(pathConfig.d);

          return (
            <AnimatedPathItem
              key={index}
              d={pathConfig.d}
              color={pathColor}
              strokeWidth={pathStrokeWidth}
              duration={pathDuration}
              delay={pathDelay}
              pathLength={pathLength}
              isLast={index === paths.length - 1}
              onComplete={index === paths.length - 1 ? onComplete : undefined}
            />
          );
        })}
      </Svg>
    </View>
  );
};

// Helper component for individual animated paths
const AnimatedPathItem: React.FC<{
  d: string;
  color: string;
  strokeWidth: number;
  duration: number;
  delay: number;
  pathLength: number;
  isLast: boolean;
  onComplete?: () => void;
}> = ({ d, color, strokeWidth, duration, delay, pathLength, isLast, onComplete }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.out(Easing.ease) }, (finished) => {
        if (finished && isLast && onComplete) {
          runOnJS(onComplete)();
        }
      })
    );
  }, [delay, duration]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: pathLength * (1 - progress.value),
  }));

  return (
    <AnimatedPath
      d={d}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeDasharray={pathLength}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      animatedProps={animatedProps}
    />
  );
};

// ============================================================================
// ANIMATED CIRCLE COMPONENT
// ============================================================================

export interface AnimatedCircleProps extends ViewProps {
  /** Circle radius */
  radius?: number;
  /** Stroke color */
  color?: string;
  /** Stroke width */
  strokeWidth?: number;
  /** Animation duration */
  duration?: number;
  /** Delay */
  delay?: number;
  /** Fill color on complete */
  fillColor?: string;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export const AnimatedCirclePath: React.FC<AnimatedCircleProps> = ({
  radius = 40,
  color,
  strokeWidth = 3,
  duration = 1000,
  delay = 0,
  fillColor,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const progress = useSharedValue(0);
  const strokeColor = color || theme.colors.interactive.primary;
  const circumference = 2 * Math.PI * radius;
  const size = (radius + strokeWidth) * 2;

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.ease) }));
  }, [delay, duration]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
    fill: progress.value === 1 && fillColor ? fillColor : 'none',
  }));

  return (
    <View style={style} {...rest}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeLinecap="round"
          fill="none"
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
    </View>
  );
};

// ============================================================================
// PRESET SHAPE PATHS
// ============================================================================

export const PRESET_PATHS = {
  checkmark: 'M 20 50 L 40 70 L 80 30',
  cross: 'M 25 25 L 75 75 M 75 25 L 25 75',
  arrow: 'M 20 50 L 80 50 M 60 30 L 80 50 L 60 70',
  arrowDown: 'M 50 20 L 50 80 M 30 60 L 50 80 L 70 60',
  heart:
    'M 50 80 C 20 60 10 40 10 30 C 10 15 25 10 35 10 C 42 10 50 18 50 25 C 50 18 58 10 65 10 C 75 10 90 15 90 30 C 90 40 80 60 50 80',
  star: 'M 50 10 L 61 40 L 95 40 L 68 60 L 79 90 L 50 70 L 21 90 L 32 60 L 5 40 L 39 40 Z',
  circle: 'M 50 10 A 40 40 0 1 1 50 90 A 40 40 0 1 1 50 10',
  square: 'M 20 20 L 80 20 L 80 80 L 20 80 Z',
  triangle: 'M 50 15 L 90 85 L 10 85 Z',
  infinity:
    'M 25 50 C 25 30 40 30 50 50 C 60 70 75 70 75 50 C 75 30 60 30 50 50 C 40 70 25 70 25 50',
  lightning: 'M 55 10 L 30 50 L 45 50 L 40 90 L 70 45 L 52 45 L 60 10',
  wave: 'M 10 50 Q 30 30 50 50 T 90 50',
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Animated checkmark */
export const AnimatedCheckmark: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.checkmark} />
);

/** Animated cross */
export const AnimatedCross: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.cross} />
);

/** Animated arrow */
export const AnimatedArrow: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.arrow} />
);

/** Animated heart */
export const AnimatedHeart: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.heart} fillOnComplete fillColor={props.color} />
);

/** Animated star */
export const AnimatedStar: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.star} />
);

/** Animated infinity loop */
export const AnimatedInfinity: React.FC<Omit<PathAnimationProps, 'path' | 'loop'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.infinity} loop />
);

/** Animated lightning bolt */
export const AnimatedLightning: React.FC<Omit<PathAnimationProps, 'path'>> = (props) => (
  <PathAnimation {...props} path={PRESET_PATHS.lightning} />
);

/** Loading spinner using animated circle */
export const LoadingSpinner: React.FC<AnimatedCircleProps & { spinning?: boolean }> = ({
  spinning = true,
  duration = 1500,
  ...props
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (spinning) {
      rotation.value = withRepeat(withTiming(360, { duration, easing: Easing.linear }), -1, false);
    } else {
      rotation.value = withTiming(0, { duration: 150 });
    }
  }, [spinning, duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }] as const,
  }));

  return (
    <Animated.View style={animatedStyle}>
      <AnimatedCirclePath {...props} duration={duration} />
    </Animated.View>
  );
};

export default PathAnimation;
