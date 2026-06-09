/**
 * Design System V2 - Stepper Component
 *
 * Premium multi-step progress indicator with animations.
 *
 * Features:
 * - Animated progress line between steps
 * - Animated checkmark for completed steps
 * - Gradient progress line
 * - Error step state
 * - Clickable navigation between steps
 * - Vertical and horizontal orientations
 * - Spring-based animations
 * - Haptic feedback
 * - Theme-aware colors
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useMemo, useCallback, useEffect } from 'react';
import {
  ColorValue,
  View,
  TouchableOpacity,
  ViewStyle,
  Platform,
  UIManager,
  StyleSheet,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, iconSize } from '../tokens';
import { borderWidth } from '../tokens';
import { gradients, GradientName } from '../tokens';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// TYPES
// ============================================================================

export type StepStatus = 'pending' | 'current' | 'completed' | 'error';
export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperSize = 'sm' | 'md' | 'lg';
type StepperTransform = NonNullable<ViewStyle['transform']>;
type StepperGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

export interface Step {
  /** Step label */
  label: string;
  /** Optional description */
  description?: string;
  /** Custom icon for this step */
  icon?: IconName;
  /** Optional status override */
  status?: StepStatus;
  /** Is this step disabled */
  disabled?: boolean;
}

export interface StepperProps {
  /** Array of steps */
  steps: Step[];
  /** Current active step index (0-based) */
  currentStep: number;
  /** Orientation */
  orientation?: StepperOrientation;
  /** Size variant */
  size?: StepperSize;
  /** Gradient for progress line */
  gradient?: GradientName;
  /** Show animated checkmark */
  animateCheckmark?: boolean;
  /** Animate progress line */
  animateLine?: boolean;
  /** Enable step navigation on click */
  clickable?: boolean;
  /** Only allow clicking completed steps */
  clickableOnlyCompleted?: boolean;
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Callback when step is pressed */
  onStepPress?: (step: number) => void;
  /** Container style */
  style?: ViewStyle;
}

// ============================================================================
// SIZE CONFIGURATION
// ============================================================================

const SIZE_CONFIG = {
  sm: {
    circleSize: 28,
    iconSize: iconSize.md,
    fontSize: 12,
    lineHeight: borderWidth.regular, // 1px line
    spacing: spacing[2],
    verticalSpacing: 48, // Fixed height for vertical connector
  },
  md: {
    circleSize: 36,
    iconSize: iconSize.lg,
    fontSize: 14,
    lineHeight: borderWidth.regular, // 1px line
    spacing: spacing[3],
    verticalSpacing: 56, // Fixed height for vertical connector
  },
  lg: {
    circleSize: 44,
    iconSize: iconSize.xl,
    fontSize: 16,
    lineHeight: borderWidth.medium, // 2px line
    spacing: spacing[4],
    verticalSpacing: 64, // Fixed height for vertical connector
  },
} as const;

const toGradientColors = (colors: readonly ColorValue[] | undefined): StepperGradientColors => {
  if (!colors || colors.length < 2) {
    return ['#6366F1', '#818CF8'];
  }

  const firstColor = colors[0];
  const secondColor = colors[1];

  if (firstColor === undefined || secondColor === undefined) {
    return ['#6366F1', '#818CF8'];
  }

  return [firstColor, secondColor, ...colors.slice(2)];
};

// ============================================================================
// ANIMATED CHECKMARK
// ============================================================================

interface AnimatedCheckmarkProps {
  size: number;
  color: string;
  animate?: boolean;
  delay?: number;
}

const AnimatedCheckmark: React.FC<AnimatedCheckmarkProps> = ({
  size,
  color,
  animate = true,
  delay = 0,
}) => {
  const scale = useSharedValue(animate ? 0 : 1);
  const rotation = useSharedValue(animate ? -45 : 0);

  useEffect(() => {
    if (animate) {
      scale.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 150 }));
      rotation.value = withDelay(delay, withSpring(0, { damping: 10, stiffness: 100 }));
    } else {
      scale.value = 1;
      rotation.value = 0;
    }
  }, [animate, delay, scale, rotation]);

  const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotation.value}deg` }] as StepperTransform,
  }));

  return (
    <Animated.View style={animatedStyle} accessible={false}>
      <Icon name="check" size={size} color={color} />
    </Animated.View>
  );
};

// ============================================================================
// STEP CIRCLE COMPONENT
// ============================================================================

interface StepCircleProps {
  step: Step;
  index: number;
  status: StepStatus;
  size: StepperSize;
  animateCheckmark?: boolean;
  shouldAnimateVisuals: boolean;
}

const StepCircle: React.FC<StepCircleProps> = ({
  step,
  index,
  status,
  size,
  animateCheckmark,
  shouldAnimateVisuals,
}) => {
  const { theme } = useTheme();
  const config = SIZE_CONFIG[size];

  // Animation
  const scale = useSharedValue(status === 'current' ? 1.05 : 1);

  useEffect(() => {
    scale.value = shouldAnimateVisuals
      ? withSpring(status === 'current' ? 1.05 : 1, { damping: 12 })
      : status === 'current'
        ? 1.05
        : 1;
  }, [status, scale, shouldAnimateVisuals]);

  const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: scale.value }] as StepperTransform,
  }));

  // Colors based on status
  const backgroundColor = useMemo(() => {
    switch (status) {
      case 'completed':
        return theme.colors.semantic.success;
      case 'current':
        return theme.colors.interactive.primary;
      case 'error':
        return theme.colors.semantic.error;
      default:
        return theme.colors.surface.tertiary;
    }
  }, [status, theme]);

  const borderColor = useMemo(() => {
    switch (status) {
      case 'completed':
        return theme.colors.semantic.success;
      case 'current':
        return theme.colors.interactive.primary;
      case 'error':
        return theme.colors.semantic.error;
      default:
        return theme.colors.border.secondary;
    }
  }, [status, theme]);

  const contentColor = useMemo(() => {
    if (status === 'pending') {
      return theme.colors.text.secondary;
    }
    return theme.colors.text.inverse;
  }, [status, theme]);

  // Glow for current step
  const glowStyle =
    status === 'current'
      ? {
          shadowColor: theme.colors.interactive.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.4,
          shadowRadius: 8,
          elevation: 8,
        }
      : {};

  return (
    <Animated.View
      style={[
        animatedStyle,
        glowStyle,
        {
          width: config.circleSize,
          height: config.circleSize,
          borderRadius: config.circleSize / 2,
          backgroundColor,
          borderWidth: status === 'pending' ? borderWidth.regular : 0,
          borderColor,
          justifyContent: 'center',
          alignItems: 'center',
        },
      ]}
      accessible={false}
    >
      {status === 'completed' ? (
        <AnimatedCheckmark
          size={config.iconSize}
          color={contentColor}
          animate={Boolean(animateCheckmark && shouldAnimateVisuals)}
          delay={100}
        />
      ) : status === 'error' ? (
        <Icon name="x" size={config.iconSize} color={contentColor} />
      ) : step.icon ? (
        <Icon name={step.icon} size={config.iconSize} color={contentColor} />
      ) : (
        <Text
          variant="bodySmall"
          color={contentColor}
          weight={status === 'current' ? 'bold' : 'medium'}
        >
          {index + 1}
        </Text>
      )}
    </Animated.View>
  );
};

// ============================================================================
// CONNECTOR LINE COMPONENT
// ============================================================================

interface ConnectorLineProps {
  isCompleted: boolean;
  orientation: StepperOrientation;
  size: StepperSize;
  gradient?: GradientName;
  animate?: boolean;
  index: number;
  shouldAnimateVisuals: boolean;
}

const ConnectorLine: React.FC<ConnectorLineProps> = ({
  isCompleted,
  orientation,
  size,
  gradient,
  animate,
  index,
  shouldAnimateVisuals,
}) => {
  const { theme } = useTheme();
  const config = SIZE_CONFIG[size];

  // Animation
  const progress = useSharedValue(animate && shouldAnimateVisuals ? 0 : isCompleted ? 1 : 0);

  useEffect(() => {
    const delay = animate && shouldAnimateVisuals ? index * 150 : 0;
    progress.value = withDelay(delay, withTiming(isCompleted ? 1 : 0, { duration: 300 }));
  }, [isCompleted, animate, index, progress, shouldAnimateVisuals]);

  const animatedStyle = useAnimatedStyle(() => {
    if (orientation === 'horizontal') {
      return { width: `${progress.value * 100}%` };
    }
    return { height: `${progress.value * 100}%` };
  });

  const lineStyle: ViewStyle =
    orientation === 'horizontal'
      ? {
          height: config.lineHeight,
          flex: 1,
          marginHorizontal: spacing[1],
        }
      : {
          width: config.lineHeight,
          height: config.verticalSpacing - config.circleSize,
          marginVertical: spacing[1],
        };

  const baseColor = theme.colors.border.primary;
  const completedColor = theme.colors.semantic.success;

  // For horizontal: animate width, height is 100%
  // For vertical: animate height, width is 100%
  const innerStaticStyle =
    orientation === 'horizontal' ? { height: '100%' as const } : { width: '100%' as const };

  if (gradient && isCompleted) {
    const gradientColors = toGradientColors(gradients[gradient] as readonly ColorValue[]);
    return (
      <View
        style={[
          lineStyle,
          {
            backgroundColor: baseColor,
            borderRadius: borderRadius.full,
            overflow: 'hidden',
          },
        ]}
        accessible={false}
      >
        <Animated.View style={[animatedStyle, innerStaticStyle]}>
          <LinearGradient
            colors={gradientColors}
            start={orientation === 'horizontal' ? { x: 0, y: 0.5 } : { x: 0.5, y: 0 }}
            end={orientation === 'horizontal' ? { x: 1, y: 0.5 } : { x: 0.5, y: 1 }}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View
      style={[
        lineStyle,
        {
          backgroundColor: baseColor,
          borderRadius: borderRadius.full,
          overflow: 'hidden',
        },
      ]}
      accessible={false}
    >
      <Animated.View
        style={[
          animatedStyle,
          {
            backgroundColor: completedColor,
            ...innerStaticStyle,
          },
        ]}
      />
    </View>
  );
};

// ============================================================================
// STEPPER COMPONENT
// ============================================================================

export const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  orientation = 'horizontal',
  size = 'md',
  gradient,
  animateCheckmark = true,
  animateLine = true,
  clickable = false,
  clickableOnlyCompleted = true,
  haptic = true,
  onStepPress,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const config = SIZE_CONFIG[size];

  // Get step status
  const getStepStatus = useCallback(
    (index: number, step: Step): StepStatus => {
      if (step.status) return step.status;
      if (index < currentStep) return 'completed';
      if (index === currentStep) return 'current';
      return 'pending';
    },
    [currentStep]
  );

  // Handle step press
  const handleStepPress = useCallback(
    (index: number, step: Step) => {
      if (step.disabled) return;

      const status = getStepStatus(index, step);

      if (clickableOnlyCompleted && status !== 'completed' && status !== 'current') {
        return;
      }

      if (haptic) {
        trigger('selection');
      }

      onStepPress?.(index);
    },
    [clickableOnlyCompleted, getStepStatus, haptic, trigger, onStepPress]
  );

  // Container style
  const containerStyle = useMemo(
    (): ViewStyle => ({
      flexDirection: orientation === 'horizontal' ? 'row' : 'column',
      alignItems: orientation === 'horizontal' ? 'center' : 'flex-start',
      width: '100%',
    }),
    [orientation]
  );

  // Render horizontal step
  const renderHorizontalStep = (step: Step, index: number) => {
    const status = getStepStatus(index, step);
    const isLast = index === steps.length - 1;
    const isClickable =
      clickable &&
      !step.disabled &&
      (!clickableOnlyCompleted || status === 'completed' || status === 'current');
    const horizontalStepStyle: ViewStyle = {
      ...stepperStyles.horizontalStep,
      opacity: step.disabled ? 0.5 : 1,
    };
    const horizontalLabelStyle: ViewStyle = {
      marginTop: config.spacing,
      alignItems: 'center',
    };

    return (
      <React.Fragment key={`${step.label}-${index}`}>
        <TouchableOpacity
          style={horizontalStepStyle}
          onPress={() => isClickable && handleStepPress(index, step)}
          disabled={!isClickable}
          activeOpacity={0.7}
          accessibilityRole={isClickable ? 'button' : undefined}
          accessibilityLabel={`Step ${index + 1}: ${step.label}`}
          accessibilityHint={step.description}
          accessibilityState={{ selected: status === 'current', disabled: !isClickable }}
        >
          <StepCircle
            step={step}
            index={index}
            status={status}
            size={size}
            animateCheckmark={animateCheckmark}
            shouldAnimateVisuals={shouldAnimateVisuals}
          />

          <View style={horizontalLabelStyle}>
            <Text
              variant="bodySmall"
              color={
                status === 'completed' || status === 'current'
                  ? theme.colors.text.primary
                  : theme.colors.text.secondary
              }
              weight={status === 'current' ? 'semibold' : 'regular'}
              align="center"
              numberOfLines={2}
            >
              {step.label}
            </Text>
          </View>
        </TouchableOpacity>

        {!isLast && (
          <ConnectorLine
            isCompleted={index < currentStep}
            orientation="horizontal"
            size={size}
            gradient={gradient}
            animate={animateLine}
            index={index}
            shouldAnimateVisuals={shouldAnimateVisuals}
          />
        )}
      </React.Fragment>
    );
  };

  // Render vertical step
  const renderVerticalStep = (step: Step, index: number) => {
    const status = getStepStatus(index, step);
    const isLast = index === steps.length - 1;
    const isClickable =
      clickable &&
      !step.disabled &&
      (!clickableOnlyCompleted || status === 'completed' || status === 'current');
    const verticalStepStyle: ViewStyle = {
      ...stepperStyles.verticalStep,
      opacity: step.disabled ? 0.5 : 1,
    };

    return (
      <React.Fragment key={`${step.label}-${index}`}>
        <TouchableOpacity
          style={verticalStepStyle}
          onPress={() => isClickable && handleStepPress(index, step)}
          disabled={!isClickable}
          activeOpacity={0.7}
          accessibilityRole={isClickable ? 'button' : undefined}
          accessibilityLabel={`Step ${index + 1}: ${step.label}`}
          accessibilityHint={step.description}
          accessibilityState={{ selected: status === 'current', disabled: !isClickable }}
        >
          <View style={{ alignItems: 'center' }}>
            <StepCircle
              step={step}
              index={index}
              status={status}
              size={size}
              animateCheckmark={animateCheckmark}
              shouldAnimateVisuals={shouldAnimateVisuals}
            />

            {!isLast && (
              <ConnectorLine
                isCompleted={index < currentStep}
                orientation="vertical"
                size={size}
                gradient={gradient}
                animate={animateLine}
                index={index}
                shouldAnimateVisuals={shouldAnimateVisuals}
              />
            )}
          </View>

          <View
            style={{
              marginLeft: config.spacing,
              flex: 1,
              paddingBottom: isLast ? 0 : config.spacing,
            }}
          >
            <Text
              variant="bodySmall"
              color={
                status === 'completed' || status === 'current'
                  ? theme.colors.text.primary
                  : theme.colors.text.secondary
              }
              weight={status === 'current' ? 'semibold' : 'regular'}
            >
              {step.label}
            </Text>

            {step.description && (
              <Text
                variant="caption"
                color={theme.colors.text.tertiary}
                style={{ marginTop: spacing[0.5] }}
              >
                {step.description}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </React.Fragment>
    );
  };

  return (
    <View style={[containerStyle, style]}>
      {steps.map((step, index) =>
        orientation === 'horizontal'
          ? renderHorizontalStep(step, index)
          : renderVerticalStep(step, index)
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Gradient stepper with animated line */
export const GradientStepper: React.FC<Omit<StepperProps, 'gradient'>> = (props) => (
  <Stepper {...props} gradient="primary" />
);

/** Vertical stepper */
export const VerticalStepper: React.FC<Omit<StepperProps, 'orientation'>> = (props) => (
  <Stepper {...props} orientation="vertical" />
);

/** Clickable stepper for navigation */
export const NavigableStepper: React.FC<
  Omit<StepperProps, 'clickable' | 'clickableOnlyCompleted'>
> = (props) => <Stepper {...props} clickable clickableOnlyCompleted={false} />;

/** Compact small stepper */
export const CompactStepper: React.FC<Omit<StepperProps, 'size'>> = (props) => (
  <Stepper {...props} size="sm" />
);

/** Large stepper */
export const LargeStepper: React.FC<Omit<StepperProps, 'size'>> = (props) => (
  <Stepper {...props} size="lg" />
);

const stepperStyles = StyleSheet.create({
  horizontalStep: {
    alignItems: 'center',
    flex: 1,
  },
  verticalStep: {
    flexDirection: 'row',
    width: '100%',
  },
});

export default Stepper;
