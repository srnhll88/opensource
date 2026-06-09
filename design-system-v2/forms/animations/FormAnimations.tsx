/**
 * Design System V2 - Form Animations
 *
 * Premium form animation utilities for validation feedback.
 *
 * Features:
 * - Shake animation for errors
 * - Glow animation for valid fields
 * - Pulse animation for focus
 * - Success checkmark animation
 * - Error X animation
 * - Progress fill animation
 * - Spring physics throughout
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect, useCallback, forwardRef, useImperativeHandle, useMemo } from 'react';
import { View, ViewStyle, StyleProp, ViewProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
  interpolate,
  interpolateColor,
  Extrapolation,
  runOnJS,
  Easing,
  SharedValue,
  cancelAnimation,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';

// ============================================================================
// TYPES
// ============================================================================

export type ValidationState = 'idle' | 'validating' | 'valid' | 'invalid' | 'warning';

export interface ShakeAnimationProps extends ViewProps {
  children: React.ReactNode;
  /** Trigger shake animation */
  shake?: boolean;
  /** Shake intensity (pixels) */
  intensity?: number;
  /** Shake duration */
  duration?: number;
  /** Number of shakes */
  shakes?: number;
  /** Callback when shake completes */
  onShakeComplete?: () => void;
  style?: StyleProp<ViewStyle>;
}

export interface GlowAnimationProps extends ViewProps {
  children: React.ReactNode;
  /** Glow state */
  state?: ValidationState;
  /** Glow intensity */
  intensity?: number;
  /** Border radius for glow */
  borderRadius?: number;
  /** Custom success color */
  successColor?: string;
  /** Custom error color */
  errorColor?: string;
  /** Custom warning color */
  warningColor?: string;
  style?: StyleProp<ViewStyle>;
}

export interface PulseAnimationProps extends ViewProps {
  children: React.ReactNode;
  /** Enable pulse */
  pulse?: boolean;
  /** Pulse scale range */
  scaleRange?: [number, number];
  /** Pulse duration */
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export interface ValidationIconProps extends ViewProps {
  /** Validation state */
  state: ValidationState;
  /** Icon size */
  size?: number;
  /** Animation duration */
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export interface FormAnimationRef {
  shake: () => void;
  glow: (state: ValidationState) => void;
  pulse: (enabled: boolean) => void;
  reset: () => void;
}

type FormAnimationTransform = NonNullable<ViewStyle['transform']>;

// ============================================================================
// SPRING CONFIGS
// ============================================================================

const SPRING_CONFIG = {
  shake: { damping: 8, stiffness: 400, mass: 0.5 },
  glow: { damping: 15, stiffness: 150 },
  pulse: { damping: 10, stiffness: 100 },
  icon: { damping: 12, stiffness: 200 },
};

// ============================================================================
// SHAKE ANIMATION COMPONENT
// ============================================================================

export const ShakeAnimation: React.FC<ShakeAnimationProps> = ({
  children,
  shake = false,
  intensity = 10,
  duration = 400,
  shakes = 4,
  onShakeComplete,
  style,
  ...rest
}) => {
  const translateX = useSharedValue(0);

  const triggerShake = useCallback(() => {
    // Create shake sequence
    const shakeSequence: number[] = [];
    for (let i = 0; i < shakes; i++) {
      const direction = i % 2 === 0 ? 1 : -1;
      const dampedIntensity = intensity * (1 - i / (shakes + 1));
      shakeSequence.push(dampedIntensity * direction);
    }
    shakeSequence.push(0); // Return to center

    // Build the animation sequence
    const animations = shakeSequence.map((value, index) =>
      withSpring(value, {
        ...SPRING_CONFIG.shake,
        restSpeedThreshold: 0.5,
      })
    );

    translateX.value = withSequence(...animations);

    // Call completion callback
    if (onShakeComplete) {
      const timeout = setTimeout(onShakeComplete, duration);
      return () => clearTimeout(timeout);
    }

    return undefined;
  }, [intensity, shakes, duration, onShakeComplete]);

  useEffect(() => {
    if (shake) {
      triggerShake();
    }
  }, [shake, triggerShake]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <Animated.View style={[style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// GLOW ANIMATION COMPONENT
// ============================================================================

export const GlowAnimation: React.FC<GlowAnimationProps> = ({
  children,
  state = 'idle',
  intensity = 1,
  borderRadius = 8,
  successColor,
  errorColor,
  warningColor,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const glowProgress = useSharedValue(0);
  const glowOpacity = useSharedValue(0);

  const colors = {
    success: successColor || theme.colors.semantic.success,
    error: errorColor || theme.colors.semantic.error,
    warning: warningColor || theme.colors.semantic.warning,
    idle: 'transparent',
    validating: theme.colors.interactive.primary,
  };

  useEffect(() => {
    switch (state) {
      case 'valid':
      case 'invalid':
      case 'warning':
        glowProgress.value = withSpring(1, SPRING_CONFIG.glow);
        glowOpacity.value = withSequence(
          withSpring(0.8 * intensity, SPRING_CONFIG.glow),
          withDelay(500, withTiming(0.3 * intensity, { duration: 300 }))
        );
        break;
      case 'validating':
        glowProgress.value = withRepeat(
          withSequence(withTiming(1, { duration: 600 }), withTiming(0, { duration: 600 })),
          -1,
          true
        );
        glowOpacity.value = withTiming(0.5 * intensity, { duration: 200 });
        break;
      case 'idle':
      default:
        glowProgress.value = withTiming(0, { duration: 200 });
        glowOpacity.value = withTiming(0, { duration: 200 });
        break;
    }
  }, [state, intensity]);

  // Pre-calculate glow color (not inside animated style to avoid worklet issues)
  const glowColor = useMemo(() => {
    switch (state) {
      case 'valid':
        return colors.success;
      case 'invalid':
        return colors.error;
      case 'warning':
        return colors.warning;
      case 'validating':
        return colors.validating;
      default:
        return colors.idle;
    }
  }, [state, colors]);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    const shadowRadiusValue = interpolate(
      glowProgress.value,
      [0, 1],
      [0, 12 * intensity],
      Extrapolation.CLAMP
    );

    return {
      shadowOpacity: glowOpacity.value,
      shadowRadius: shadowRadiusValue,
      elevation: glowProgress.value * 8 * intensity,
    };
  });

  // Static shadow properties (not animated)
  const staticShadowStyle = {
    borderRadius,
    shadowColor: glowColor,
    shadowOffset: { width: 0, height: 0 },
  };

  return (
    <Animated.View style={[staticShadowStyle, style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// PULSE ANIMATION COMPONENT
// ============================================================================

export const PulseAnimation: React.FC<PulseAnimationProps> = ({
  children,
  pulse = false,
  scaleRange = [1, 1.02],
  duration = 1000,
  style,
  ...rest
}) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (pulse) {
      scale.value = withRepeat(
        withSequence(
          withTiming(scaleRange[1], { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
          withTiming(scaleRange[0], { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      cancelAnimation(scale);
      scale.value = withSpring(1, SPRING_CONFIG.pulse);
    }
  }, [pulse, scaleRange, duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// VALIDATION BORDER COMPONENT
// ============================================================================

export interface ValidationBorderProps extends ViewProps {
  children: React.ReactNode;
  state?: ValidationState;
  borderWidth?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const ValidationBorder: React.FC<ValidationBorderProps> = ({
  children,
  state = 'idle',
  borderWidth = 2,
  borderRadius = 8,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const progress = useSharedValue(0);

  // Pre-calculate border color (not inside animated style to avoid worklet issues)
  const borderColor = useMemo(() => {
    switch (state) {
      case 'valid':
        return theme.colors.semantic.success;
      case 'invalid':
        return theme.colors.semantic.error;
      case 'warning':
        return theme.colors.semantic.warning;
      case 'validating':
        return theme.colors.interactive.primary;
      default:
        return theme.colors.border.primary;
    }
  }, [state, theme]);

  useEffect(() => {
    if (state === 'validating') {
      progress.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
    } else {
      progress.value = withSpring(state !== 'idle' ? 1 : 0, SPRING_CONFIG.glow);
    }
  }, [state]);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    const width = interpolate(progress.value, [0, 1], [1, borderWidth], Extrapolation.CLAMP);

    return {
      borderWidth: width,
      borderRadius,
    };
  });

  return (
    <Animated.View style={[{ borderColor }, style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// SUCCESS CHECKMARK ANIMATION
// ============================================================================

export interface SuccessCheckmarkProps extends ViewProps {
  /** Show checkmark */
  visible?: boolean;
  /** Size */
  size?: number;
  /** Color */
  color?: string;
  /** Animation delay */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

export const SuccessCheckmark: React.FC<SuccessCheckmarkProps> = ({
  visible = false,
  size = 24,
  color,
  delay = 0,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(0);
  const rotation = useSharedValue(-45);
  const opacity = useSharedValue(0);

  const checkColor = color || theme.colors.semantic.success;

  useEffect(() => {
    if (visible) {
      scale.value = withDelay(delay, withSpring(1, SPRING_CONFIG.icon));
      rotation.value = withDelay(delay, withSpring(0, SPRING_CONFIG.icon));
      opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    } else {
      scale.value = withTiming(0, { duration: 150 });
      rotation.value = withTiming(-45, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ] as FormAnimationTransform,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scale.value, [0.5, 1], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: checkColor,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
        animatedStyle,
      ]}
      {...rest}
    >
      <Animated.View style={checkStyle}>
        <View
          style={{
            width: size * 0.3,
            height: size * 0.5,
            borderRightWidth: size * 0.1,
            borderBottomWidth: size * 0.1,
            borderColor: theme.colors.text.inverse,
            transform: [
              { rotate: '45deg' },
              { translateX: -size * 0.05 },
            ] as FormAnimationTransform,
          }}
        />
      </Animated.View>
    </Animated.View>
  );
};

// ============================================================================
// ERROR X ANIMATION
// ============================================================================

export interface ErrorXProps extends ViewProps {
  /** Show X */
  visible?: boolean;
  /** Size */
  size?: number;
  /** Color */
  color?: string;
  /** Animation delay */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

export const ErrorX: React.FC<ErrorXProps> = ({
  visible = false,
  size = 24,
  color,
  delay = 0,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  const xColor = color || theme.colors.semantic.error;
  const lineWidth = size * 0.1;
  const lineLength = size * 0.4;

  useEffect(() => {
    if (visible) {
      scale.value = withDelay(delay, withSpring(1, SPRING_CONFIG.icon));
      opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    } else {
      scale.value = withTiming(0, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: xColor,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
        animatedStyle,
      ]}
      {...rest}
    >
      <View
        style={{
          position: 'absolute',
          width: lineLength,
          height: lineWidth,
          backgroundColor: theme.colors.text.inverse,
          borderRadius: lineWidth / 2,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: lineLength,
          height: lineWidth,
          backgroundColor: theme.colors.text.inverse,
          borderRadius: lineWidth / 2,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </Animated.View>
  );
};

// ============================================================================
// VALIDATION ICON COMPONENT
// ============================================================================

export const ValidationIcon: React.FC<ValidationIconProps> = ({
  state,
  size = 20,
  duration = 300,
  style,
  ...rest
}) => {
  switch (state) {
    case 'valid':
      return <SuccessCheckmark visible size={size} style={style} {...rest} />;
    case 'invalid':
      return <ErrorX visible size={size} style={style} {...rest} />;
    case 'validating':
      return <LoadingSpinner size={size} style={style} {...rest} />;
    default:
      return null;
  }
};

// ============================================================================
// LOADING SPINNER
// ============================================================================

interface LoadingSpinnerProps extends ViewProps {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 20, color, style, ...rest }) => {
  const { theme } = useTheme();
  const rotation = useSharedValue(0);

  const spinnerColor = color || theme.colors.interactive.primary;

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: size * 0.1,
          borderColor: theme.colors.border.secondary,
          borderTopColor: spinnerColor,
        },
        style,
        animatedStyle,
      ]}
      {...rest}
    />
  );
};

// ============================================================================
// COMBINED FORM FIELD ANIMATION WRAPPER
// ============================================================================

export interface AnimatedFormFieldProps extends ViewProps {
  children: React.ReactNode;
  /** Validation state */
  validationState?: ValidationState;
  /** Has error (triggers shake) */
  hasError?: boolean;
  /** Is focused (triggers pulse) */
  isFocused?: boolean;
  /** Show validation icon */
  showValidationIcon?: boolean;
  /** Border radius */
  borderRadius?: number;
  /** On shake complete */
  onShakeComplete?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const AnimatedFormField = forwardRef<FormAnimationRef, AnimatedFormFieldProps>(
  (
    {
      children,
      validationState = 'idle',
      hasError = false,
      isFocused = false,
      showValidationIcon = true,
      borderRadius = 8,
      onShakeComplete,
      style,
      ...rest
    },
    ref
  ) => {
    const shakeRef = React.useRef<(() => void) | null>(null);
    const [shakeKey, setShakeKey] = React.useState(0);

    // Trigger shake when hasError becomes true
    useEffect(() => {
      if (hasError) {
        setShakeKey((prev) => prev + 1);
      }
    }, [hasError]);

    useImperativeHandle(ref, () => ({
      shake: () => setShakeKey((prev) => prev + 1),
      glow: () => {}, // Handled by state
      pulse: () => {}, // Handled by isFocused
      reset: () => {
        setShakeKey(0);
      },
    }));

    return (
      <ShakeAnimation
        key={`shake-${shakeKey}`}
        shake={shakeKey > 0}
        onShakeComplete={onShakeComplete}
      >
        <GlowAnimation state={validationState} borderRadius={borderRadius}>
          <PulseAnimation pulse={isFocused && validationState === 'idle'}>
            <View style={[{ position: 'relative' }, style]} {...rest}>
              {children}
              {showValidationIcon && validationState !== 'idle' && (
                <View
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: [{ translateY: -10 }],
                  }}
                >
                  <ValidationIcon state={validationState} size={20} />
                </View>
              )}
            </View>
          </PulseAnimation>
        </GlowAnimation>
      </ShakeAnimation>
    );
  }
);

AnimatedFormField.displayName = 'AnimatedFormField';

// ============================================================================
// HOOK FOR FORM ANIMATIONS
// ============================================================================

export interface UseFormAnimationOptions {
  /** Enable shake on error */
  shakeOnError?: boolean;
  /** Enable glow feedback */
  glowFeedback?: boolean;
  /** Enable pulse on focus */
  pulseOnFocus?: boolean;
  /** Shake intensity */
  shakeIntensity?: number;
  /** Glow intensity */
  glowIntensity?: number;
}

export const useFormAnimation = (options: UseFormAnimationOptions = {}) => {
  const {
    shakeOnError = true,
    glowFeedback = true,
    pulseOnFocus = true,
    shakeIntensity = 10,
    glowIntensity = 1,
  } = options;

  const [shouldShake, setShouldShake] = React.useState(false);
  const [validationState, setValidationState] = React.useState<ValidationState>('idle');
  const [isFocused, setIsFocused] = React.useState(false);

  const triggerShake = useCallback(() => {
    if (shakeOnError) {
      setShouldShake(true);
      setTimeout(() => setShouldShake(false), 500);
    }
  }, [shakeOnError]);

  const handleValidation = useCallback(
    (isValid: boolean | null, isValidating?: boolean) => {
      if (!glowFeedback) {
        setValidationState('idle');
        return;
      }

      if (isValidating) {
        setValidationState('validating');
      } else if (isValid === true) {
        setValidationState('valid');
      } else if (isValid === false) {
        setValidationState('invalid');
        if (shakeOnError) {
          triggerShake();
        }
      } else {
        setValidationState('idle');
      }
    },
    [glowFeedback, shakeOnError, triggerShake]
  );

  const handleFocus = useCallback(() => {
    if (pulseOnFocus) {
      setIsFocused(true);
    }
  }, [pulseOnFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  const reset = useCallback(() => {
    setShouldShake(false);
    setValidationState('idle');
    setIsFocused(false);
  }, []);

  return {
    shouldShake,
    validationState,
    isFocused,
    triggerShake,
    handleValidation,
    handleFocus,
    handleBlur,
    reset,
    animationProps: {
      shake: shouldShake,
      validationState,
      isFocused,
      shakeIntensity,
      glowIntensity,
    },
  };
};

export default AnimatedFormField;
