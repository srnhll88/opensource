// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * Design System V2 - Animated Number Component
 *
 * Premium number counting animations with various effects.
 *
 * Features:
 * - Smooth counting animations
 * - Multiple easing options
 * - Decimal precision support
 * - Number formatting (commas, currency, percentage)
 * - Prefix and suffix support
 * - Spring and timing animations
 * - Rolling digit effect
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect, useCallback, useMemo } from 'react';
import { View, ViewStyle, StyleProp, TextStyle, ViewProps, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  runOnJS,
  useDerivedValue,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { Text } from '../components/Text';

// ============================================================================
// TYPES
// ============================================================================

export type NumberFormat = 'plain' | 'comma' | 'currency' | 'percentage' | 'compact';
export type AnimationEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bounce' | 'elastic';

export interface AnimatedNumberProps extends ViewProps {
  /** Target value to animate to */
  value: number;
  /** Starting value (defaults to 0) */
  from?: number;
  /** Animation duration in ms */
  duration?: number;
  /** Decimal places */
  decimals?: number;
  /** Number format */
  format?: NumberFormat;
  /** Currency symbol (when format is 'currency') */
  currency?: string;
  /** Prefix text */
  prefix?: string;
  /** Suffix text */
  suffix?: string;
  /** Animation easing */
  easing?: AnimationEasing;
  /** Use spring animation */
  useSpring?: boolean;
  /** Spring damping */
  damping?: number;
  /** Spring stiffness */
  stiffness?: number;
  /** Callback when animation completes */
  onComplete?: () => void;
  /** Text style */
  textStyle?: StyleProp<TextStyle>;
  /** Text color */
  color?: string;
  /** Text size */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  /** Font weight */
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  /** Locale for formatting */
  locale?: string;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface CounterProps extends Omit<AnimatedNumberProps, 'format'> {
  /** Show +/- sign */
  showSign?: boolean;
}

export interface PercentageProps extends Omit<AnimatedNumberProps, 'format' | 'suffix'> {
  /** Show percentage change indicator */
  showIndicator?: boolean;
}

export interface CurrencyProps extends Omit<AnimatedNumberProps, 'format' | 'prefix'> {
  /** Currency code */
  currencyCode?: string;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getEasing = (easing: AnimationEasing) => {
  switch (easing) {
    case 'linear':
      return Easing.linear;
    case 'easeIn':
      return Easing.ease;
    case 'easeOut':
      return Easing.out(Easing.ease);
    case 'easeInOut':
      return Easing.inOut(Easing.ease);
    case 'bounce':
      return Easing.bounce;
    case 'elastic':
      return Easing.elastic(1);
    default:
      return Easing.out(Easing.ease);
  }
};

const formatNumber = (
  value: number,
  format: NumberFormat,
  decimals: number,
  currency: string,
  locale: string
): string => {
  if (!Number.isFinite(value)) {
    return '0';
  }

  switch (format) {
    case 'comma':
      return value.toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    case 'currency':
      return `${currency}${value.toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    case 'percentage':
      return `${value.toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}%`;
    case 'compact':
      if (value >= 1000000000) {
        return `${(value / 1000000000).toFixed(1)}B`;
      } else if (value >= 1000000) {
        return `${(value / 1000000).toFixed(1)}M`;
      } else if (value >= 1000) {
        return `${(value / 1000).toFixed(1)}K`;
      }
      return value.toFixed(decimals);
    case 'plain':
    default:
      return value.toFixed(decimals);
  }
};

// ============================================================================
// ANIMATED NUMBER COMPONENT
// ============================================================================

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  from = 0,
  duration = 1000,
  decimals = 0,
  format = 'plain',
  currency = '$',
  prefix = '',
  suffix = '',
  easing = 'easeOut',
  useSpring: useSpringAnim = false,
  damping = 15,
  stiffness = 100,
  onComplete,
  textStyle,
  color,
  size = 'lg',
  weight = 'bold',
  locale = 'en-US',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const animatedValue = useSharedValue(from);
  const [displayValue, setDisplayValue] = React.useState(from);
  const flattenedTextStyle = useMemo(() => StyleSheet.flatten(textStyle) ?? {}, [textStyle]);

  const textColor = color || theme.colors.text.primary;

  // Update display value when animated value changes
  const updateDisplay = useCallback((val: number) => {
    setDisplayValue(val);
  }, []);

  useEffect(() => {
    const callback = onComplete
      ? (finished?: boolean) => {
          if (finished) {
            runOnJS(onComplete)();
          }
        }
      : undefined;

    if (useSpringAnim) {
      animatedValue.value = withSpring(value, { damping, stiffness }, callback);
    } else {
      animatedValue.value = withTiming(value, { duration, easing: getEasing(easing) }, callback);
    }
  }, [animatedValue, value, duration, useSpringAnim, damping, stiffness, easing, onComplete]);

  useDerivedValue(() => {
    runOnJS(updateDisplay)(animatedValue.value);
  }, [animatedValue, updateDisplay]);

  const formattedValue = useMemo(() => {
    return `${prefix}${formatNumber(displayValue, format, decimals, currency, locale)}${suffix}`;
  }, [displayValue, format, decimals, currency, locale, prefix, suffix]);

  return (
    <View style={style} {...rest}>
      <Text size={size} weight={weight} style={[{ color: textColor }, flattenedTextStyle]}>
        {formattedValue}
      </Text>
    </View>
  );
};

// ============================================================================
// ROLLING NUMBER COMPONENT
// ============================================================================

export interface RollingNumberProps extends ViewProps {
  /** Value to display */
  value: number;
  /** Number of digits */
  digits?: number;
  /** Animation duration per digit */
  digitDuration?: number;
  /** Digit height */
  digitHeight?: number;
  /** Text style */
  textStyle?: StyleProp<TextStyle>;
  /** Digit color */
  color?: string;
  /** Size */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

const RollingDigit: React.FC<{
  digit: number;
  duration: number;
  height: number;
  color: string;
  size: 'sm' | 'md' | 'lg' | 'xl';
  textStyle?: StyleProp<TextStyle>;
}> = ({ digit, duration, height, color, size, textStyle }) => {
  const position = useSharedValue(0);
  const flattenedTextStyle = useMemo(() => StyleSheet.flatten(textStyle) ?? {}, [textStyle]);

  useEffect(() => {
    position.value = withTiming(digit * height, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [digit, height, duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.value }],
  }));

  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={animatedStyle}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <View key={num} style={{ height, justifyContent: 'center', alignItems: 'center' }}>
            <Text size={size} weight="bold" style={[{ color }, flattenedTextStyle]}>
              {num}
            </Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
};

export const RollingNumber: React.FC<RollingNumberProps> = ({
  value,
  digits = 4,
  digitDuration = 300,
  digitHeight = 40,
  textStyle,
  color,
  size = 'lg',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const textColor = color || theme.colors.text.primary;

  // Pad the value to have the required number of digits
  const paddedValue = String(value).padStart(digits, '0');
  const digitArray = paddedValue.split('').map(Number);

  return (
    <View style={[{ flexDirection: 'row' }, style]} {...rest}>
      {digitArray.map((digit, index) => (
        <RollingDigit
          key={index}
          digit={digit}
          duration={digitDuration}
          height={digitHeight}
          color={textColor}
          size={size}
          textStyle={textStyle}
        />
      ))}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Counter with optional sign */
export const Counter: React.FC<CounterProps> = ({ value, showSign = false, ...props }) => {
  const sign = value > 0 && showSign ? '+' : value < 0 ? '' : '';
  return <AnimatedNumber {...props} value={value} prefix={sign} />;
};

/** Percentage display */
export const Percentage: React.FC<PercentageProps> = ({
  value,
  showIndicator = false,
  decimals = 1,
  ...props
}) => {
  const { theme } = useTheme();
  const color = showIndicator
    ? value >= 0
      ? theme.colors.semantic.success
      : theme.colors.semantic.error
    : props.color;
  const sign = showIndicator && value > 0 ? '+' : '';

  return (
    <AnimatedNumber
      {...props}
      value={value}
      decimals={decimals}
      format="percentage"
      prefix={sign}
      color={color}
    />
  );
};

/** Currency display */
export const Currency: React.FC<CurrencyProps> = ({
  value,
  currencyCode = 'USD',
  decimals = 2,
  ...props
}) => {
  const currencySymbol =
    currencyCode === 'USD'
      ? '$'
      : currencyCode === 'EUR'
        ? 'EUR '
        : currencyCode === 'GBP'
          ? 'GBP '
          : `${currencyCode} `;

  return (
    <AnimatedNumber
      {...props}
      value={value}
      decimals={decimals}
      format="currency"
      currency={currencySymbol}
    />
  );
};

/** Compact number (K, M, B) */
export const CompactNumber: React.FC<Omit<AnimatedNumberProps, 'format'>> = (props) => (
  <AnimatedNumber {...props} format="compact" />
);

/** Fast counter */
export const FastCounter: React.FC<Omit<AnimatedNumberProps, 'duration'>> = (props) => (
  <AnimatedNumber {...props} duration={500} easing="linear" />
);

/** Slow counter with bounce */
export const BounceCounter: React.FC<Omit<AnimatedNumberProps, 'useSpring' | 'duration'>> = (
  props
) => <AnimatedNumber {...props} useSpring damping={10} stiffness={80} />;

/** Score counter for games */
export const ScoreCounter: React.FC<Omit<AnimatedNumberProps, 'format' | 'weight' | 'size'>> = (
  props
) => <AnimatedNumber {...props} format="comma" weight="bold" size="3xl" />;

export default AnimatedNumber;
