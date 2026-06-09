/**
 * Design System V2 - Onboarding & Tutorial Components
 *
 * Components for feature discovery and user onboarding flows.
 *
 * Components:
 * - CoachMark: Highlights a UI element with overlay + tooltip
 * - Spotlight: Focus + dim background effect
 * - OnboardingTour: Multi-step walkthrough controller
 * - FeatureBadge: "New" badge for feature discovery
 * - OnboardingProvider + useOnboarding: Track completed tours
 *
 * @version 1.0.0
 * @updated 2026-02-09
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  TouchableWithoutFeedback,
  Modal,
  useWindowDimensions,
  ViewStyle,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  FadeIn,
  FadeOut,
  Easing,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, touchTargets, typography } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// ONBOARDING PROVIDER
// ============================================================================

const ONBOARDING_STORAGE_KEY = '@ds_v2_onboarding_completed';

interface OnboardingContextValue {
  completedTours: string[];
  isTourCompleted: (tourId: string) => boolean;
  completeTour: (tourId: string) => Promise<void>;
  resetTour: (tourId: string) => Promise<void>;
  resetAllTours: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextValue | undefined>(undefined);

export interface OnboardingProviderProps {
  children: ReactNode;
}

export const OnboardingProvider: React.FC<OnboardingProviderProps> = ({ children }) => {
  const [completedTours, setCompletedTours] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_STORAGE_KEY).then((data) => {
      if (!data) return;
      try {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          setCompletedTours(parsed.filter((entry): entry is string => typeof entry === 'string'));
        }
      } catch {
        setCompletedTours([]);
      }
    });
  }, []);

  const isTourCompleted = useCallback(
    (tourId: string) => completedTours.includes(tourId),
    [completedTours]
  );

  const completeTour = useCallback(async (tourId: string) => {
    setCompletedTours((prev) => {
      if (prev.includes(tourId)) {
        return prev;
      }
      const next = [...prev, tourId];
      AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const resetTour = useCallback(async (tourId: string) => {
    setCompletedTours((prev) => {
      const next = prev.filter((id) => id !== tourId);
      AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const resetAllTours = useCallback(async () => {
    setCompletedTours([]);
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ completedTours, isTourCompleted, completeTour, resetTour, resetAllTours }),
    [completedTours, isTourCompleted, completeTour, resetTour, resetAllTours]
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
};

export const useOnboarding = (): OnboardingContextValue => {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used within OnboardingProvider');
  return ctx;
};

// ============================================================================
// COACH MARK
// ============================================================================

export interface CoachMarkProps {
  visible: boolean;
  targetLayout: { x: number; y: number; width: number; height: number } | null;
  title: string;
  description?: string;
  step?: number;
  totalSteps?: number;
  placement?: 'top' | 'bottom' | 'auto';
  onNext?: () => void;
  onSkip?: () => void;
  nextLabel?: string;
  skipLabel?: string;
}

export const CoachMark: React.FC<CoachMarkProps> = ({
  visible,
  targetLayout,
  title,
  description,
  step,
  totalSteps,
  placement = 'auto',
  onNext,
  onSkip,
  nextLabel = 'Next',
  skipLabel = 'Skip',
}) => {
  const { theme } = useTheme();
  const { light: triggerLight } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const reducedMotion = useReducedMotion();
  const { height: screenH } = useWindowDimensions();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const handleRequestClose = useCallback(() => {
    if (onSkip) {
      onSkip();
      return;
    }
    onNext?.();
  }, [onNext, onSkip]);

  const handleSkipPress = useCallback(() => {
    if (!screenReader) {
      triggerLight();
    }
    onSkip?.();
  }, [onSkip, screenReader, triggerLight]);

  const handleNextPress = useCallback(() => {
    if (!screenReader) {
      triggerLight();
    }
    onNext?.();
  }, [onNext, screenReader, triggerLight]);

  if (!visible || !targetLayout) return null;

  const cutoutPadding = spacing[2];
  const cutout = {
    x: targetLayout.x - cutoutPadding,
    y: targetLayout.y - cutoutPadding,
    width: targetLayout.width + cutoutPadding * 2,
    height: targetLayout.height + cutoutPadding * 2,
  };

  // Decide placement
  const resolvedPlacement =
    placement === 'auto' ? (targetLayout.y > screenH / 2 ? 'top' : 'bottom') : placement;

  const tooltipStyle: ViewStyle =
    resolvedPlacement === 'bottom'
      ? {
          position: 'absolute',
          top: cutout.y + cutout.height + spacing[3],
          left: spacing[4],
          right: spacing[4],
        }
      : {
          position: 'absolute',
          bottom: screenH - cutout.y + spacing[3],
          left: spacing[4],
          right: spacing[4],
        };

  const isLast = step !== undefined && totalSteps !== undefined && step >= totalSteps;
  const overlayColor = withOpacity(theme.colors.background.overlay, 0.86);

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      {/* Overlay */}
      <Animated.View
        entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
        style={StyleSheet.absoluteFill}
      >
        {/* Dark overlay with cutout simulation using 4 Views */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]} />

        {/* Cutout (transparent area) */}
        <View
          style={{
            position: 'absolute',
            top: cutout.y,
            left: cutout.x,
            width: cutout.width,
            height: cutout.height,
            borderRadius: borderRadius.md,
            borderWidth: 2,
            borderColor: theme.colors.interactive.primary,
            backgroundColor: 'transparent',
            // Use elevation trick to create cutout effect
            ...Platform.select({
              ios: { overflow: 'visible' },
              android: { elevation: 0 },
            }),
          }}
        />

        {/* Tooltip */}
        <Animated.View
          entering={shouldAnimateVisuals ? FadeIn.duration(300).delay(150) : undefined}
          style={[
            tooltipStyle,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderRadius: borderRadius.lg,
              padding: spacing[4],
              ...theme.shadows.lg,
            },
          ]}
        >
          {/* Step indicator */}
          {step !== undefined && totalSteps !== undefined && (
            <Text
              variant="caption"
              color={theme.colors.text.tertiary}
              style={{ marginBottom: spacing[1] }}
            >
              {step} / {totalSteps}
            </Text>
          )}

          <Text variant="bodyBold" color={theme.colors.text.primary}>
            {title}
          </Text>

          {description && (
            <Text
              variant="body"
              color={theme.colors.text.secondary}
              style={{ marginTop: spacing[1] }}
            >
              {description}
            </Text>
          )}

          {/* Dots */}
          {totalSteps && totalSteps > 1 && (
            <View style={styles.dotsRow}>
              {Array.from({ length: totalSteps }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        i + 1 === step
                          ? theme.colors.interactive.primary
                          : theme.colors.border.secondary,
                    },
                  ]}
                />
              ))}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actionsRow}>
            {onSkip && (
              <Button
                variant="ghost"
                size="sm"
                onPress={handleSkipPress}
                accessibilityRole="button"
              >
                {skipLabel}
              </Button>
            )}
            <View style={{ flex: 1 }} />
            {onNext && (
              <Button
                variant="primary"
                size="sm"
                onPress={handleNextPress}
                accessibilityRole="button"
                style={styles.nextButton}
              >
                {isLast ? 'Done' : nextLabel}
              </Button>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// ============================================================================
// SPOTLIGHT
// ============================================================================

export interface SpotlightProps {
  visible: boolean;
  targetLayout: { x: number; y: number; width: number; height: number } | null;
  borderRadiusValue?: number;
  padding?: number;
  onDismiss?: () => void;
}

export const Spotlight: React.FC<SpotlightProps> = ({
  visible,
  targetLayout,
  borderRadiusValue = borderRadius.md,
  padding = spacing[2],
  onDismiss,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const handleRequestClose = useCallback(() => {
    onDismiss?.();
  }, [onDismiss]);

  if (!visible || !targetLayout) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <TouchableWithoutFeedback
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss spotlight"
      >
        <Animated.View
          entering={shouldAnimateVisuals ? FadeIn.duration(250) : undefined}
          exiting={shouldAnimateVisuals ? FadeOut.duration(200) : undefined}
          style={StyleSheet.absoluteFill}
        >
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: withOpacity(theme.colors.background.overlay, 0.9) },
            ]}
          />
          <View
            style={{
              position: 'absolute',
              top: targetLayout.y - padding,
              left: targetLayout.x - padding,
              width: targetLayout.width + padding * 2,
              height: targetLayout.height + padding * 2,
              borderRadius: borderRadiusValue,
              borderWidth: 2,
              borderColor: theme.colors.interactive.primary,
              backgroundColor: 'transparent',
            }}
          />
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// ============================================================================
// ONBOARDING TOUR
// ============================================================================

export interface TourStep {
  targetRef: React.RefObject<View>;
  title: string;
  description?: string;
}

export interface OnboardingTourProps {
  tourId: string;
  steps: TourStep[];
  onComplete?: () => void;
  onSkip?: () => void;
  autoStart?: boolean;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  tourId,
  steps,
  onComplete,
  onSkip,
  autoStart = true,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [active, setActive] = useState(false);
  const [targetLayout, setTargetLayout] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  // Try to use onboarding context if available
  let onboardingCtx: OnboardingContextValue | undefined;
  try {
    onboardingCtx = useOnboarding();
  } catch {
    // OnboardingProvider not wrapped - work standalone
  }

  useEffect(() => {
    if (autoStart) {
      if (onboardingCtx && onboardingCtx.isTourCompleted(tourId)) return;
      // Delay to ensure layout is ready
      const timer = setTimeout(() => setActive(true), 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoStart, tourId]);

  useEffect(() => {
    if (!active || !steps[currentStep]) return;
    const ref = steps[currentStep].targetRef;
    ref.current?.measureInWindow((x, y, width, height) => {
      setTargetLayout({ x, y, width, height });
    });
  }, [active, currentStep, steps]);

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      setActive(false);
      onboardingCtx?.completeTour(tourId);
      onComplete?.();
    }
  }, [currentStep, steps.length, tourId, onComplete, onboardingCtx]);

  const handleSkip = useCallback(() => {
    setActive(false);
    onboardingCtx?.completeTour(tourId);
    onSkip?.();
  }, [tourId, onSkip, onboardingCtx]);

  if (!active || !steps[currentStep]) return null;

  return (
    <CoachMark
      visible={active}
      targetLayout={targetLayout}
      title={steps[currentStep].title}
      description={steps[currentStep].description}
      step={currentStep + 1}
      totalSteps={steps.length}
      onNext={handleNext}
      onSkip={handleSkip}
    />
  );
};

// ============================================================================
// FEATURE BADGE
// ============================================================================

export interface FeatureBadgeProps {
  visible?: boolean;
  featureId?: string;
  label?: string;
  variant?: 'dot' | 'badge';
  color?: string;
}

export const FeatureBadge: React.FC<FeatureBadgeProps> = ({
  visible: controlledVisible,
  featureId,
  label = 'New',
  variant = 'badge',
  color,
}) => {
  const { theme } = useTheme();
  const { light: triggerLight } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const reducedMotion = useReducedMotion();
  const [autoVisible, setAutoVisible] = useState(true);
  const pulse = useSharedValue(1);

  const bgColor = color || theme.colors.semantic.error;

  useEffect(() => {
    if (featureId) {
      AsyncStorage.getItem(`@ds_feature_seen_${featureId}`).then((val) => {
        if (val) setAutoVisible(false);
      });
    }
  }, [featureId]);

  useEffect(() => {
    if (reducedMotion || screenReader) {
      pulse.value = 1;
      return;
    }

    pulse.value = withRepeat(
      withSequence(withTiming(1.2, { duration: 600 }), withTiming(1, { duration: 600 })),
      3
    );
  }, [reducedMotion, screenReader, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const isVisible = controlledVisible !== undefined ? controlledVisible : autoVisible;

  const handleFirstView = useCallback(() => {
    if (featureId) {
      AsyncStorage.setItem(`@ds_feature_seen_${featureId}`, 'true');
      setAutoVisible(false);
    }
    if (!screenReader) {
      triggerLight();
    }
  }, [featureId, screenReader, triggerLight]);

  if (!isVisible) return null;

  if (variant === 'dot') {
    return (
      <Animated.View
        style={[
          pulseStyle,
          {
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: bgColor,
            position: 'absolute',
            top: -2,
            right: -2,
          },
        ]}
      />
    );
  }

  return (
    <Pressable
      onPress={handleFirstView}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${label} feature badge`}
    >
      <Animated.View
        style={[
          pulseStyle,
          {
            backgroundColor: bgColor,
            borderRadius: borderRadius.full,
            paddingHorizontal: spacing[2],
            paddingVertical: spacing[0.5],
            minHeight: touchTargets.minimum * 0.7,
            justifyContent: 'center',
          },
        ]}
      >
        <Text
          variant="caption"
          color={theme.colors.text.inverse}
          style={{ fontSize: typography.fontSize.xs, fontWeight: '700' }}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  nextButton: {
    minWidth: spacing[24],
  },
});

export default {
  CoachMark,
  Spotlight,
  OnboardingTour,
  FeatureBadge,
  OnboardingProvider,
  useOnboarding,
};
