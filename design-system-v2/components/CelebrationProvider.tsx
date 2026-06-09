/**
 * Design System V2 - Celebration Provider
 *
 * Global provider for celebration animations.
 * Wrap your app with this provider to enable celebrations anywhere.
 *
 * Usage:
 * ```tsx
 * // In App.tsx
 * <CelebrationProvider>
 *   <App />
 * </CelebrationProvider>
 *
 * // In any component
 * const { celebrate } = useCelebrate();
 * celebrate.confetti();
 * celebrate.badge('New Milestone!');
 * ```
 *
 * @version 1.0.0
 */

import React, {
  createContext,
  useContext,
  useRef,
  useCallback,
  useMemo,
  useEffect,
  ReactNode,
} from 'react';
import { Celebration, CelebrationHandle, CelebrationType, CelebrationConfig } from './Celebration';
import { useTheme } from '../theme';
import { accentPalette, brandPalette } from '../tokens/palette';

// ============================================================================
// TYPES
// ============================================================================

interface CelebrateContextValue {
  trigger: (type: CelebrationType, config?: CelebrationConfig) => void;
  confetti: (config?: CelebrationConfig) => void;
  fireworks: (config?: CelebrationConfig) => void;
  stars: (config?: CelebrationConfig) => void;
  emoji: (emoji: string, config?: CelebrationConfig) => void;
  glow: (config?: CelebrationConfig) => void;
  badge: (message: string, config?: CelebrationConfig) => void;
  checkmark: (config?: CelebrationConfig) => void;
  stop: () => void;

  // Preset celebrations
  goalAchieved: (goalName?: string) => void;
  streakMilestone: (days: number) => void;
  habitComplete: () => void;
  levelUp: (level?: number) => void;
  celebrate: {
    trigger: (type: CelebrationType, config?: CelebrationConfig) => void;
    confetti: (config?: CelebrationConfig) => void;
    fireworks: (config?: CelebrationConfig) => void;
    stars: (config?: CelebrationConfig) => void;
    emoji: (emoji: string, config?: CelebrationConfig) => void;
    glow: (config?: CelebrationConfig) => void;
    badge: (message: string, config?: CelebrationConfig) => void;
    checkmark: (config?: CelebrationConfig) => void;
    stop: () => void;
    goalAchieved: (goalName?: string) => void;
    streakMilestone: (days: number) => void;
    levelUp: (level?: number) => void;
  };
}

// ============================================================================
// CONTEXT
// ============================================================================

const CelebrateContext = createContext<CelebrateContextValue | null>(null);

// ============================================================================
// PROVIDER
// ============================================================================

interface CelebrationProviderProps {
  children: ReactNode;
}

export function CelebrationProvider({ children }: CelebrationProviderProps) {
  const { theme } = useTheme();
  const celebrationRef = useRef<CelebrationHandle>(null);
  const scheduledTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const schedule = useCallback((callback: () => void, delayMs: number) => {
    const timer = setTimeout(() => {
      scheduledTimers.current = scheduledTimers.current.filter((entry) => entry !== timer);
      callback();
    }, delayMs);
    scheduledTimers.current = [...scheduledTimers.current, timer];
    return timer;
  }, []);

  const clearScheduled = useCallback(() => {
    scheduledTimers.current.forEach((timer) => clearTimeout(timer));
    scheduledTimers.current = [];
  }, []);

  useEffect(() => clearScheduled, [clearScheduled]);

  const presetPalettes = useMemo(
    () => ({
      goal: [
        accentPalette.violet,
        accentPalette.indigo,
        theme.colors.interactive.primary,
        theme.colors.semantic.info,
      ],
      streak: [accentPalette.orange, theme.colors.semantic.warning, accentPalette.rose],
      personalRecord: [
        accentPalette.gold,
        theme.colors.semantic.warning,
        theme.colors.interactive.primary,
      ],
    }),
    [theme]
  );

  // Base methods
  const trigger = useCallback((type: CelebrationType, config?: CelebrationConfig) => {
    celebrationRef.current?.trigger(type, config);
  }, []);

  const confetti = useCallback((config?: CelebrationConfig) => {
    celebrationRef.current?.confetti(config);
  }, []);

  const fireworks = useCallback((config?: CelebrationConfig) => {
    celebrationRef.current?.fireworks(config);
  }, []);

  const stars = useCallback((config?: CelebrationConfig) => {
    celebrationRef.current?.stars(config);
  }, []);

  const emoji = useCallback((emojiChar: string, config?: CelebrationConfig) => {
    celebrationRef.current?.emoji(emojiChar, config);
  }, []);

  const glow = useCallback((config?: CelebrationConfig) => {
    celebrationRef.current?.glow(config);
  }, []);

  const badge = useCallback((message: string, config?: CelebrationConfig) => {
    celebrationRef.current?.badge(message, config);
  }, []);

  const checkmark = useCallback((config?: CelebrationConfig) => {
    celebrationRef.current?.checkmark(config);
  }, []);

  const stop = useCallback(() => {
    clearScheduled();
    celebrationRef.current?.stop();
  }, [clearScheduled]);

  // ============================================================================
  // PRESET CELEBRATIONS
  // ============================================================================

  /**
   * Goal Achieved - Fireworks + Badge
   */
  const goalAchieved = useCallback(
    (goalName?: string) => {
      celebrationRef.current?.trigger('fireworks', {
        intensity: 'high',
        colors: presetPalettes.goal,
        duration: 2000,
      });
      schedule(() => {
        celebrationRef.current?.badge(goalName || 'Goal Achieved!', {
          colors: presetPalettes.goal,
          duration: 2500,
        });
      }, 400);
    },
    [schedule, presetPalettes]
  );

  /**
   * Streak Milestone - Emoji rain + Glow
   */
  const streakMilestone = useCallback(
    (days: number) => {
      celebrationRef.current?.trigger('emoji', {
        emoji: '🔥',
        intensity: 'high',
        duration: 2500,
      });
      schedule(() => {
        celebrationRef.current?.badge(`${days} Day Streak!`, {
          colors: presetPalettes.streak,
          duration: 2500,
        });
      }, 500);
    },
    [schedule, presetPalettes]
  );

  /**
   * Habit Complete - Quick checkmark + subtle confetti
   */
  const habitComplete = useCallback(() => {
    celebrationRef.current?.checkmark({ duration: 1500 });
    schedule(() => {
      celebrationRef.current?.trigger('confetti', {
        intensity: 'low',
        duration: 1500,
      });
    }, 200);
  }, [schedule]);

  /**
   * Level Up - Big celebration
   */
  const levelUp = useCallback(
    (level?: number) => {
      celebrationRef.current?.trigger('fireworks', {
        intensity: 'high',
        duration: 2000,
      });
      schedule(() => {
        celebrationRef.current?.trigger('stars', {
          intensity: 'medium',
          duration: 1500,
        });
      }, 500);
      schedule(() => {
        celebrationRef.current?.badge(level ? `Level ${level}!` : 'Level Up!', {
          colors: presetPalettes.personalRecord,
          duration: 3000,
        });
      }, 1000);
    },
    [schedule, presetPalettes]
  );

  // Memoize context value
  const contextValue = useMemo<CelebrateContextValue>(
    () => ({
      trigger,
      confetti,
      fireworks,
      stars,
      emoji,
      glow,
      badge,
      checkmark,
      stop,
      goalAchieved,
      streakMilestone,
      habitComplete,
      levelUp,
      celebrate: {
        trigger,
        confetti,
        fireworks,
        stars,
        emoji,
        glow,
        badge,
        checkmark,
        stop,
        goalAchieved,
        streakMilestone,
        levelUp,
      },
    }),
    [
      trigger,
      confetti,
      fireworks,
      stars,
      emoji,
      glow,
      badge,
      checkmark,
      stop,
      goalAchieved,
      streakMilestone,
      habitComplete,
      levelUp,
    ]
  );

  return (
    <CelebrateContext.Provider value={contextValue}>
      {children}
      <Celebration ref={celebrationRef} />
    </CelebrateContext.Provider>
  );
}

// ============================================================================
// HOOK
// ============================================================================

export function useCelebrate(): CelebrateContextValue {
  const context = useContext(CelebrateContext);

  if (!context) {
    throw new Error('useCelebrate must be used within a CelebrationProvider');
  }

  return context;
}

export default CelebrationProvider;
