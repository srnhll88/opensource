/**
 * Design System V2 - Form Progress Component
 *
 * Premium animated form completion tracking with visual feedback.
 *
 * Features:
 * - Animated progress circle/bar
 * - Field completion tracking
 * - Section progress indicators
 * - Spring physics animations
 * - Celebration effects on completion
 * - Real-time validation status
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  interpolate,
  Extrapolation,
  runOnJS,
  Easing,
  FadeIn,
  FadeOut,
  SlideInRight,
  Layout,
} from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '../theme';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { spacing, borderRadius } from '../tokens';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { withOpacity } from '../utils/colorUtils';
import { SuccessCheckmark } from './animations/FormAnimations';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ============================================================================
// SPRING CONFIGS
// ============================================================================

const SPRING_CONFIG = {
  progress: { damping: 15, stiffness: 100 },
  bounce: { damping: 8, stiffness: 200 },
  celebration: { damping: 5, stiffness: 150 },
};

// ============================================================================
// TYPES
// ============================================================================

export interface FormField {
  name: string;
  label?: string;
  required?: boolean;
  valid?: boolean;
  touched?: boolean;
}

export interface FormSection {
  id: string;
  title: string;
  fields: FormField[];
}

export interface FormProgressProps {
  /** Array of form fields */
  fields?: FormField[];
  /** Grouped sections */
  sections?: FormSection[];
  /** Current form values */
  values?: Record<string, any>;
  /** Current form errors */
  errors?: Record<string, string>;
  /** Progress display variant */
  variant?: 'circle' | 'bar' | 'steps' | 'compact';
  /** Size of the progress indicator */
  size?: 'sm' | 'md' | 'lg';
  /** Show percentage text */
  showPercentage?: boolean;
  /** Show field details */
  showFieldDetails?: boolean;
  /** Custom label */
  label?: string;
  /** Callback when progress reaches 100% */
  onComplete?: () => void;
  /** Enable celebration animation */
  celebrateOnComplete?: boolean;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface CircularProgressProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  showPercentage?: boolean;
  color?: string;
  backgroundColor?: string;
  label?: string;
  isComplete?: boolean;
}

export interface LinearProgressProps {
  progress: number;
  height?: number;
  showPercentage?: boolean;
  color?: string;
  backgroundColor?: string;
  label?: string;
  isComplete?: boolean;
}

function hasCompletedFieldValue(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

// ============================================================================
// CIRCULAR PROGRESS COMPONENT
// ============================================================================

const CircularProgress: React.FC<CircularProgressProps> = ({
  progress,
  size = 100,
  strokeWidth = 8,
  showPercentage = true,
  color,
  backgroundColor,
  label,
  isComplete = false,
}) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();
  const animatedProgress = useSharedValue(0);
  const scale = useSharedValue(1);

  const progressColor = color || theme.colors.interactive.primary;
  const bgColor = backgroundColor || theme.colors.surface.tertiary;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  useEffect(() => {
    animatedProgress.value = reduceMotion ? progress : withSpring(progress, SPRING_CONFIG.progress);

    if (!reduceMotion && progress >= 1) {
      scale.value = withSequence(
        withSpring(1.1, SPRING_CONFIG.bounce),
        withSpring(1, SPRING_CONFIG.progress)
      );
    } else {
      scale.value = 1;
    }
  }, [animatedProgress, progress, reduceMotion, scale]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.value),
  }));

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const percentage = Math.round(progress * 100);

  return (
    <Animated.View style={[styles.circularContainer, containerStyle]}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {/* Background circle */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={bgColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress circle */}
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={isComplete ? theme.colors.semantic.success : progressColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            animatedProps={animatedProps}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      </Svg>
      <View style={[styles.circularContent, { width: size, height: size }]}>
        {isComplete ? (
          <SuccessCheckmark visible size={size * 0.3} />
        ) : showPercentage ? (
          <Text
            size={size > 80 ? 'xl' : 'lg'}
            weight="bold"
            style={{ color: theme.colors.text.primary }}
          >
            {percentage}%
          </Text>
        ) : null}
        {label && (
          <Text size="xs" style={{ color: theme.colors.text.secondary, marginTop: spacing[1] }}>
            {label}
          </Text>
        )}
      </View>
    </Animated.View>
  );
};

// ============================================================================
// LINEAR PROGRESS COMPONENT
// ============================================================================

const LinearProgress: React.FC<LinearProgressProps> = ({
  progress,
  height = 8,
  showPercentage = true,
  color,
  backgroundColor,
  label,
  isComplete = false,
}) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();
  const animatedProgress = useSharedValue(0);
  const glowOpacity = useSharedValue(0);

  const progressColor = color || theme.colors.interactive.primary;
  const bgColor = backgroundColor || theme.colors.surface.tertiary;

  useEffect(() => {
    animatedProgress.value = reduceMotion ? progress : withSpring(progress, SPRING_CONFIG.progress);

    if (!reduceMotion && progress >= 1) {
      glowOpacity.value = withSequence(
        withTiming(0.8, { duration: 200 }),
        withDelay(500, withTiming(0, { duration: 300 }))
      );
    } else {
      glowOpacity.value = 0;
    }
  }, [animatedProgress, glowOpacity, progress, reduceMotion]);

  const animatedWidth = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const percentage = Math.round(progress * 100);

  return (
    <View style={styles.linearContainer}>
      {(label || showPercentage) && (
        <View style={styles.linearHeader}>
          {label && (
            <Text size="sm" style={{ color: theme.colors.text.secondary }}>
              {label}
            </Text>
          )}
          {showPercentage && (
            <Text
              size="sm"
              weight="semibold"
              style={{
                color: isComplete ? theme.colors.semantic.success : theme.colors.text.primary,
              }}
            >
              {percentage}%
            </Text>
          )}
        </View>
      )}
      <View
        style={[styles.linearTrack, { height, backgroundColor: bgColor, borderRadius: height / 2 }]}
      >
        <Animated.View
          style={[
            styles.linearFill,
            {
              backgroundColor: isComplete ? theme.colors.semantic.success : progressColor,
              borderRadius: height / 2,
            },
            animatedWidth,
          ]}
        >
          <Animated.View
            style={[
              styles.linearGlow,
              {
                backgroundColor: isComplete ? theme.colors.semantic.success : progressColor,
              },
              glowStyle,
            ]}
          />
        </Animated.View>
      </View>
    </View>
  );
};

// ============================================================================
// STEPS PROGRESS COMPONENT
// ============================================================================

interface StepsProgressProps {
  sections: FormSection[];
  values: Record<string, any>;
  errors: Record<string, string>;
}

const StepsProgress: React.FC<StepsProgressProps> = ({ sections, values, errors }) => {
  const { theme } = useTheme();

  const getSectionProgress = (section: FormSection) => {
    const completedFields = section.fields.filter((field) => {
      const value = values[field.name];
      const hasError = !!errors[field.name];
      return hasCompletedFieldValue(value) && !hasError;
    }).length;
    return section.fields.length > 0 ? completedFields / section.fields.length : 0;
  };

  return (
    <View style={styles.stepsContainer}>
      {sections.map((section, index) => {
        const progress = getSectionProgress(section);
        const isComplete = progress >= 1;

        return (
          <Animated.View
            key={section.id}
            entering={SlideInRight.delay(index * 100).springify()}
            layout={Layout.springify()}
            style={[
              styles.stepItem,
              {
                backgroundColor: withOpacity(
                  theme.colors.surface.secondary,
                  theme.isDark ? 0.88 : 1
                ),
              },
            ]}
          >
            <View style={styles.stepHeader}>
              <View style={styles.stepIndicator}>
                {isComplete ? (
                  <SuccessCheckmark visible size={20} />
                ) : (
                  <Text size="sm" weight="semibold" style={{ color: theme.colors.text.secondary }}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <View style={styles.stepInfo}>
                <Text size="sm" weight="medium" style={{ color: theme.colors.text.primary }}>
                  {section.title}
                </Text>
                <Text size="xs" style={{ color: theme.colors.text.tertiary }}>
                  {Math.round(progress * 100)}% complete
                </Text>
              </View>
            </View>
            <LinearProgress
              progress={progress}
              height={4}
              showPercentage={false}
              isComplete={isComplete}
            />
          </Animated.View>
        );
      })}
    </View>
  );
};

// ============================================================================
// COMPACT PROGRESS COMPONENT
// ============================================================================

interface CompactProgressProps {
  progress: number;
  label?: string;
  isComplete?: boolean;
}

const CompactProgress: React.FC<CompactProgressProps> = ({
  progress,
  label,
  isComplete = false,
}) => {
  const { theme } = useTheme();
  const percentage = Math.round(progress * 100);

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      style={[
        styles.compactContainer,
        {
          backgroundColor: isComplete
            ? withOpacity(theme.colors.semantic.success, 0.12)
            : theme.colors.surface.secondary,
        },
      ]}
    >
      {isComplete ? (
        <SuccessCheckmark visible size={16} />
      ) : (
        <Icon name="loader" size={16} color={theme.colors.interactive.primary} />
      )}
      <Text
        size="sm"
        weight="medium"
        style={{
          color: isComplete ? theme.colors.semantic.success : theme.colors.text.primary,
        }}
      >
        {label || `${percentage}% complete`}
      </Text>
    </Animated.View>
  );
};

// ============================================================================
// MAIN FORM PROGRESS COMPONENT
// ============================================================================

export const FormProgress: React.FC<FormProgressProps> = ({
  fields = [],
  sections = [],
  values = {},
  errors = {},
  variant = 'circle',
  size = 'md',
  showPercentage = true,
  showFieldDetails = false,
  label,
  onComplete,
  celebrateOnComplete = true,
  style,
}) => {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { success } = useHaptic();
  const confettiScale = useSharedValue(0);
  const hasCalledComplete = React.useRef(false);

  // Calculate progress from fields
  const allFields = useMemo(() => {
    if (sections.length > 0) {
      return sections.flatMap((s) => s.fields);
    }
    return fields;
  }, [fields, sections]);

  const progress = useMemo(() => {
    if (allFields.length === 0) return 0;

    const requiredFields = allFields.filter((f) => f.required !== false);
    if (requiredFields.length === 0) return 1;

    const completedFields = requiredFields.filter((field) => {
      const value = values[field.name];
      const hasError = !!errors[field.name];
      return hasCompletedFieldValue(value) && !hasError;
    });

    return completedFields.length / requiredFields.length;
  }, [allFields, values, errors]);

  const isComplete = progress >= 1;

  // Trigger celebration and callback
  useEffect(() => {
    if (isComplete && !hasCalledComplete.current) {
      hasCalledComplete.current = true;

      if (celebrateOnComplete && !reduceMotion && !screenReader) {
        confettiScale.value = withSequence(
          withSpring(1.2, SPRING_CONFIG.celebration),
          withSpring(0, SPRING_CONFIG.progress)
        );
      } else {
        confettiScale.value = 0;
      }

      if (!screenReader) {
        success();
      }
      announceAccessibility(label ? `${label} complete.` : 'Form progress complete.', {
        queue: true,
      });
      onComplete?.();
    } else if (!isComplete) {
      hasCalledComplete.current = false;
    }
  }, [
    celebrateOnComplete,
    confettiScale,
    isComplete,
    label,
    onComplete,
    reduceMotion,
    screenReader,
    success,
  ]);

  // Size mappings
  const sizeMap = {
    sm: { circle: 60, bar: 4 },
    md: { circle: 100, bar: 8 },
    lg: { circle: 140, bar: 12 },
  };

  const celebrationStyle = useAnimatedStyle(() => ({
    transform: [{ scale: confettiScale.value }],
    opacity: confettiScale.value,
  }));

  return (
    <View style={[styles.container, style]}>
      {/* Celebration overlay */}
      {celebrateOnComplete && (
        <Animated.View style={[styles.celebrationOverlay, celebrationStyle]}>
          <Icon name="star" size={40} color={theme.colors.semantic.success} />
        </Animated.View>
      )}

      {/* Progress indicator based on variant */}
      {variant === 'circle' && (
        <CircularProgress
          progress={progress}
          size={sizeMap[size].circle}
          showPercentage={showPercentage}
          label={label}
          isComplete={isComplete}
        />
      )}

      {variant === 'bar' && (
        <LinearProgress
          progress={progress}
          height={sizeMap[size].bar}
          showPercentage={showPercentage}
          label={label}
          isComplete={isComplete}
        />
      )}

      {variant === 'steps' && sections.length > 0 && (
        <StepsProgress sections={sections} values={values} errors={errors} />
      )}

      {variant === 'compact' && (
        <CompactProgress progress={progress} label={label} isComplete={isComplete} />
      )}

      {/* Field details */}
      {showFieldDetails && variant !== 'steps' && (
        <Animated.View entering={FadeIn.delay(200).duration(200)} style={styles.fieldDetails}>
          {allFields.map((field, index) => {
            const hasValue = hasCompletedFieldValue(values[field.name]);
            const hasError = !!errors[field.name];
            const isFieldComplete = hasValue && !hasError;

            return (
              <Animated.View
                key={field.name}
                entering={SlideInRight.delay(index * 50).springify()}
                style={[
                  styles.fieldItem,
                  {
                    backgroundColor: withOpacity(
                      theme.colors.surface.secondary,
                      theme.isDark ? 0.88 : 1
                    ),
                  },
                ]}
              >
                {isFieldComplete ? (
                  <SuccessCheckmark visible size={14} />
                ) : hasError ? (
                  <Icon name="x-circle" size={14} color={theme.colors.semantic.error} />
                ) : (
                  <View
                    style={[styles.fieldDot, { backgroundColor: theme.colors.border.primary }]}
                  />
                )}
                <Text
                  size="xs"
                  style={{
                    color: isFieldComplete
                      ? theme.colors.semantic.success
                      : hasError
                        ? theme.colors.semantic.error
                        : theme.colors.text.secondary,
                    textDecorationLine: isFieldComplete ? 'line-through' : 'none',
                  }}
                >
                  {field.label || field.name}
                  {field.required && ' *'}
                </Text>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
};

// ============================================================================
// HOOK FOR FORM PROGRESS
// ============================================================================

export interface UseFormProgressOptions {
  fields: FormField[];
  values: Record<string, any>;
  errors: Record<string, string>;
  onComplete?: () => void;
}

export const useFormProgress = ({ fields, values, errors, onComplete }: UseFormProgressOptions) => {
  const hasCalledComplete = React.useRef(false);

  const progress = useMemo(() => {
    if (fields.length === 0) return 0;

    const requiredFields = fields.filter((f) => f.required !== false);
    if (requiredFields.length === 0) return 1;

    const completedFields = requiredFields.filter((field) => {
      const value = values[field.name];
      const hasError = !!errors[field.name];
      return hasCompletedFieldValue(value) && !hasError;
    });

    return completedFields.length / requiredFields.length;
  }, [fields, values, errors]);

  const isComplete = progress >= 1;
  const percentage = Math.round(progress * 100);

  const completedCount = useMemo(() => {
    const requiredFields = fields.filter((f) => f.required !== false);
    return requiredFields.filter((field) => {
      const value = values[field.name];
      const hasError = !!errors[field.name];
      return hasCompletedFieldValue(value) && !hasError;
    }).length;
  }, [fields, values, errors]);

  const totalCount = useMemo(() => {
    return fields.filter((f) => f.required !== false).length;
  }, [fields]);

  useEffect(() => {
    if (isComplete && !hasCalledComplete.current) {
      hasCalledComplete.current = true;
      onComplete?.();
    } else if (!isComplete) {
      hasCalledComplete.current = false;
    }
  }, [isComplete, onComplete]);

  return {
    progress,
    percentage,
    isComplete,
    completedCount,
    totalCount,
    remainingCount: totalCount - completedCount,
  };
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  circularContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circularContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linearContainer: {
    width: '100%',
  },
  linearHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  linearTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  linearFill: {
    height: '100%',
    position: 'relative',
  },
  linearGlow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 20,
    borderRadius: 10,
  },
  stepsContainer: {
    gap: spacing[3],
  },
  stepItem: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[3],
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  stepIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInfo: {
    flex: 1,
    gap: spacing[1],
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2],
  },
  fieldDetails: {
    marginTop: spacing[4],
    gap: spacing[2],
  },
  fieldItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.sm,
    gap: spacing[2],
  },
  fieldDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  celebrationOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -20,
    marginLeft: -20,
    zIndex: 10,
  },
});

export default FormProgress;
