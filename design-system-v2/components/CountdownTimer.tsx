/**
 * Design System V2 - CountdownTimer Component
 *
 * Animated countdown display with multiple visual styles.
 *
 * Features:
 * - Flip/slide/fade digit transitions
 * - Circular progress variant
 * - Gradient support
 * - Haptic on completion
 * - Pause/resume/reset
 * - Custom format (HH:MM:SS, MM:SS, SS)
 * - Theme-aware
 * - Accessibility (live region announces time)
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, ViewStyle, useWindowDimensions } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  cancelAnimation,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Text } from './Text';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot, announceAccessibility } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
// Local helpers replacing missing external utilities
function useNowTicker({
  enabled,
  intervalMs = 1000,
}: {
  enabled: boolean;
  intervalMs?: number;
  align?: boolean;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [enabled, intervalMs]);
  return now;
}

function createDeadlineFromSeconds(seconds: number, options?: { nowMs?: number }) {
  const now = options?.nowMs ?? Date.now();
  return now + seconds * 1000;
}

function getRemainingSeconds(deadlineMs: number, options?: { nowMs?: number }) {
  const now = options?.nowMs ?? Date.now();
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}

// ============================================================================
// TYPES
// ============================================================================

export type CountdownFormat = 'HH:MM:SS' | 'MM:SS' | 'SS' | 'auto';
export type CountdownVariant = 'digital' | 'circular' | 'minimal' | 'cards';

export interface CountdownTimerProps {
  /** Target duration in seconds */
  duration: number;
  /** Whether the timer is running */
  running?: boolean;
  /** Display format */
  format?: CountdownFormat;
  /** Visual variant */
  variant?: CountdownVariant;
  /** Called when countdown reaches zero */
  onComplete?: () => void;
  /** Called every second with remaining time */
  onTick?: (remaining: number) => void;
  /** Text size */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Show progress (for circular variant) */
  showProgress?: boolean;
  /** Custom color */
  color?: string;
  /** Warning threshold (seconds remaining, turns orange/red) */
  warningAt?: number;
  /** Danger threshold (seconds remaining, turns red) */
  dangerAt?: number;
  /** Haptic on complete */
  haptic?: boolean;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// SIZE CONFIGS
// ============================================================================

const sizeConfigs = {
  sm: { fontSize: 20, digitWidth: 20, colonWidth: 10, cardPadding: 4 },
  md: { fontSize: 32, digitWidth: 28, colonWidth: 14, cardPadding: 8 },
  lg: { fontSize: 48, digitWidth: 40, colonWidth: 18, cardPadding: 12 },
  xl: { fontSize: 64, digitWidth: 52, colonWidth: 22, cardPadding: 16 },
};

// ============================================================================
// COMPONENT
// ============================================================================

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  duration,
  running = true,
  format = 'auto',
  variant = 'digital',
  onComplete,
  onTick,
  size = 'md',
  showProgress = true,
  color,
  warningAt = 30,
  dangerAt = 10,
  haptic = true,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic } = useHaptic();
  const { width: screenWidth } = useWindowDimensions();
  const { screenReader, fontScale } = useAccessibilitySnapshot();
  const reducedMotion = useReducedMotion();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const sizeConfig = sizeConfigs[size];
  const emphasisScale = useSharedValue(1);

  const [remaining, setRemaining] = useState(duration);
  const completedRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);
  const now = useNowTicker({ enabled: running && remaining > 0, intervalMs: 1000, align: true });

  // Reset when duration changes
  useEffect(() => {
    setRemaining(duration);
    completedRef.current = false;
    deadlineRef.current = running && duration > 0 ? createDeadlineFromSeconds(duration) : null;
  }, [duration, running]);

  // Start or resume from the current remaining time.
  useEffect(() => {
    if (!running || remaining <= 0) {
      deadlineRef.current = null;
      return;
    }

    if (deadlineRef.current === null) {
      deadlineRef.current = createDeadlineFromSeconds(remaining, { nowMs: now });
    }
  }, [now, remaining, running]);

  // Timer logic pinned to a deadline so pause/resume and backgrounding stay accurate.
  useEffect(() => {
    if (!running || remaining <= 0 || deadlineRef.current === null) {
      return;
    }

    const nextRemaining = getRemainingSeconds(deadlineRef.current, { nowMs: now });
    setRemaining((prev) => {
      if (prev === nextRemaining) {
        return prev;
      }

      onTick?.(nextRemaining);
      return nextRemaining;
    });

    if (nextRemaining <= 0 && !completedRef.current) {
      completedRef.current = true;
      deadlineRef.current = null;

      if (haptic && !screenReader) {
        triggerHaptic('success');
      }

      announceAccessibility('Timer complete');
      onComplete?.();
    }
  }, [haptic, now, onComplete, onTick, remaining, running, screenReader, triggerHaptic]);

  useEffect(() => {
    if (running && remaining > 0 && remaining <= dangerAt && shouldAnimateVisuals) {
      emphasisScale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: 450, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 450, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      return;
    }

    cancelAnimation(emphasisScale);
    emphasisScale.value = withSpring(1, { damping: 18, stiffness: 220 });
  }, [running, remaining, dangerAt, shouldAnimateVisuals, emphasisScale]);

  // ============================================================================
  // FORMAT
  // ============================================================================

  const resolvedFormat = useMemo((): CountdownFormat => {
    if (format !== 'auto') return format;
    if (duration >= 3600) return 'HH:MM:SS';
    if (duration >= 60) return 'MM:SS';
    return 'SS';
  }, [format, duration]);

  const { hours, minutes, seconds } = useMemo(
    () => ({
      hours: Math.floor(remaining / 3600),
      minutes: Math.floor((remaining % 3600) / 60),
      seconds: remaining % 60,
    }),
    [remaining]
  );

  const timeString = useMemo(() => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    switch (resolvedFormat) {
      case 'HH:MM:SS':
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
      case 'MM:SS':
        return `${pad(minutes)}:${pad(seconds)}`;
      case 'SS':
        return `${seconds}`;
      default:
        return `${pad(minutes)}:${pad(seconds)}`;
    }
  }, [resolvedFormat, hours, minutes, seconds]);

  // ============================================================================
  // COLORS
  // ============================================================================

  const timerColor = useMemo(() => {
    if (color) return color;
    if (remaining <= dangerAt) return theme.colors.semantic.error;
    if (remaining <= warningAt) return theme.colors.semantic.warning;
    return theme.colors.text.primary;
  }, [color, remaining, dangerAt, warningAt, theme]);

  const progressPercent = duration > 0 ? remaining / duration : 0;
  const responsiveScale = screenWidth >= 768 ? 1.15 : screenWidth < 360 ? 0.88 : 1;
  const effectiveFontScale = Math.min(fontScale, 1.15);
  const resolvedFontSize = Math.round(sizeConfig.fontSize * responsiveScale * effectiveFontScale);
  const resolvedCardPadding = Math.round(sizeConfig.cardPadding * responsiveScale);
  const timerBackgroundColor = withOpacity(
    timerColor,
    remaining <= dangerAt ? 0.16 : remaining <= warningAt ? 0.12 : 0.08
  );
  const timerBorderColor = withOpacity(
    timerColor,
    remaining <= dangerAt ? 0.4 : remaining <= warningAt ? 0.28 : 0.18
  );
  const animatedTimerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emphasisScale.value }],
  }));
  const accessibilityValueText = useMemo(() => {
    if (remaining <= 0) return 'Complete';
    if (resolvedFormat === 'HH:MM:SS')
      return `${hours} hours ${minutes} minutes ${seconds} seconds remaining`;
    if (resolvedFormat === 'MM:SS') return `${minutes} minutes ${seconds} seconds remaining`;
    return `${seconds} seconds remaining`;
  }, [remaining, resolvedFormat, hours, minutes, seconds]);

  const renderLinearProgress = () => {
    if (!showProgress || duration <= 0 || variant === 'circular') {
      return null;
    }

    return (
      <View
        style={[
          styles.progressTrack,
          {
            backgroundColor: theme.colors.surface.secondary,
            borderRadius: borderRadius.full,
            marginTop: spacing[2],
          },
        ]}
        accessible={false}
        importantForAccessibility="no"
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.max(0, Math.min(progressPercent, 1)) * 100}%`,
              backgroundColor: timerColor,
            },
          ]}
        />
      </View>
    );
  };

  // ============================================================================
  // RENDER VARIANTS
  // ============================================================================

  if (variant === 'circular') {
    const circleSize = sizeConfig.fontSize * 2.5;
    const strokeWidth = size === 'sm' ? 3 : size === 'lg' ? 6 : size === 'xl' ? 8 : 4;
    const radius = (circleSize - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    return (
      <Reanimated.View
        style={[
          styles.circularContainer,
          {
            width: circleSize,
            height: circleSize,
            minWidth: touchTargets.minimum * 2,
            minHeight: touchTargets.minimum * 2,
          },
          style,
          animatedTimerStyle,
        ]}
        accessible
        accessibilityRole="timer"
        accessibilityLabel="Countdown timer"
        accessibilityValue={{ text: accessibilityValueText }}
        accessibilityLiveRegion="polite"
      >
        {/* Background circle */}
        {showProgress && (
          <View
            style={[
              styles.circleTrack,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: circleSize / 2,
                borderWidth: strokeWidth,
                borderColor: theme.colors.border.secondary,
              },
            ]}
          />
        )}
        {/* Progress (simplified - using border trick) */}
        {showProgress && (
          <View
            style={[
              styles.circleProgress,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: circleSize / 2,
                borderWidth: strokeWidth,
                borderColor: timerColor,
                borderRightColor: 'transparent',
                borderBottomColor: progressPercent < 0.5 ? 'transparent' : timerColor,
                transform: [{ rotate: `${-90 + 360 * (1 - progressPercent)}deg` }],
              },
            ]}
          />
        )}
        {/* Time text */}
        <Text
          size={resolvedFontSize * 0.6}
          weight="bold"
          color={timerColor}
          style={styles.circleText}
        >
          {timeString}
        </Text>
      </Reanimated.View>
    );
  }

  if (variant === 'cards') {
    const digits = timeString.split('');

    return (
      <Reanimated.View
        style={[
          styles.cardsShell,
          { backgroundColor: timerBackgroundColor, borderColor: timerBorderColor },
          style,
          animatedTimerStyle,
        ]}
        accessible
        accessibilityRole="timer"
        accessibilityLabel="Countdown timer"
        accessibilityValue={{ text: accessibilityValueText }}
        accessibilityLiveRegion="polite"
      >
        <View style={styles.cardsContainer}>
          {digits.map((digit, i) => (
            <View
              key={i}
              style={
                digit === ':'
                  ? styles.colonContainer
                  : [
                      styles.digitCard,
                      {
                        backgroundColor: theme.colors.surface.secondary,
                        borderRadius: borderRadius.sm,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: timerBorderColor,
                        minWidth: Math.max(
                          sizeConfig.digitWidth * responsiveScale,
                          touchTargets.minimum
                        ),
                        paddingHorizontal: resolvedCardPadding,
                        paddingVertical: resolvedCardPadding * 0.75,
                      },
                    ]
              }
            >
              <Text
                size={resolvedFontSize}
                weight="bold"
                color={timerColor}
                style={digit === ':' ? styles.colon : undefined}
              >
                {digit}
              </Text>
            </View>
          ))}
        </View>
        {renderLinearProgress()}
      </Reanimated.View>
    );
  }

  if (variant === 'minimal') {
    return (
      <Reanimated.View
        style={[style, animatedTimerStyle]}
        accessible
        accessibilityRole="timer"
        accessibilityLabel="Countdown timer"
        accessibilityValue={{ text: accessibilityValueText }}
        accessibilityLiveRegion="polite"
      >
        <Text size={resolvedFontSize} weight="medium" color={timerColor} style={styles.monoText}>
          {timeString}
        </Text>
        {renderLinearProgress()}
      </Reanimated.View>
    );
  }

  // Default digital variant
  return (
    <Reanimated.View
      style={[
        styles.digitalShell,
        {
          backgroundColor: timerBackgroundColor,
          borderColor: timerBorderColor,
        },
        style,
        animatedTimerStyle,
      ]}
      accessible
      accessibilityRole="timer"
      accessibilityLabel="Countdown timer"
      accessibilityValue={{ text: accessibilityValueText }}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.digitalContainer}>
        <Text size={resolvedFontSize} weight="bold" color={timerColor} style={styles.monoText}>
          {timeString}
        </Text>
      </View>
      {renderLinearProgress()}
    </Reanimated.View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  digitalShell: {
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minWidth: touchTargets.minimum * 2.5,
  },
  digitalContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circularContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleTrack: {
    position: 'absolute',
  },
  circleProgress: {
    position: 'absolute',
  },
  circleText: {
    textAlign: 'center',
  },
  cardsShell: {
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
  },
  cardsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  digitCard: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: spacing[8],
  },
  colonContainer: {
    paddingHorizontal: spacing[0.5],
  },
  colon: {
    textAlign: 'center',
  },
  monoText: {
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
});

export default CountdownTimer;
