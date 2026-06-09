/**
 * Design System V2 - Live Region Component
 *
 * Premium ARIA live region with animated announcements.
 *
 * Features:
 * - Animated announcement display
 * - Toast-style visible announcements
 * - Queue management for multiple messages
 * - Spring animations
 * - 100% token compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  SlideInUp,
  SlideOutUp,
  SlideInDown,
  SlideOutDown,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, borderRadius, typography, iconSize } from '../tokens';
import Icon from '../components/Icon';
import announcer, {
  type Announcement as AnnouncerAnnouncement,
  type AnnouncementVisualType,
} from './utils/a11yAnnouncer';
import { announceAccessibility } from '../hooks/accessibilityShared';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================================
// TYPES
// ============================================================================

export type PolitenessLevel = 'polite' | 'assertive' | 'off';
export type RelevantChanges = 'additions' | 'removals' | 'text' | 'all';
export type AnnouncementType = 'info' | 'success' | 'warning' | 'error';
export type AnimationDirection = 'up' | 'down' | 'left' | 'right';
type RuntimePolitenessLevel = Exclude<PolitenessLevel, 'off'>;

export interface LiveRegionProps {
  message: string;
  politeness?: PolitenessLevel;
  atomic?: boolean;
  relevant?: RelevantChanges;
  clearAfter?: number;
  visible?: boolean;
  role?: 'status' | 'alert' | 'log';
  children?: React.ReactNode;
  /** Show animated visual announcement */
  showVisual?: boolean;
  /** Announcement type for styling */
  type?: AnnouncementType;
  /** Animation direction */
  animationDirection?: AnimationDirection;
  /** Glass effect */
  glass?: boolean;
  /** Position for visual announcement */
  position?: 'top' | 'bottom';
  /** Icon to display */
  icon?: string;
  /** Custom duration before auto-hide (ms) */
  duration?: number;
  /** Callback when announcement is dismissed */
  onDismiss?: () => void;
}

export interface VisualAnnouncementProps {
  message: string;
  type?: AnnouncementType;
  icon?: string;
  glass?: boolean;
  position?: 'top' | 'bottom';
  direction?: AnimationDirection;
  duration?: number;
  onDismiss?: () => void;
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 18,
  stiffness: 180,
  mass: 1,
};

// ============================================================================
// ICON MAP
// ============================================================================

const TYPE_ICONS: Record<AnnouncementType, string> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-circle',
  error: 'x-circle',
};

// ============================================================================
// VISUAL ANNOUNCEMENT COMPONENT
// ============================================================================

export const VisualAnnouncement: React.FC<VisualAnnouncementProps> = ({
  message,
  type = 'info',
  icon,
  glass = true,
  position = 'top',
  direction = 'down',
  duration = 3000,
  onDismiss,
}) => {
  const { theme, isDark } = useTheme();
  const [isVisible, setIsVisible] = useState(true);
  const progress = useSharedValue(0);

  // Get colors based on type
  const typeColors = useMemo(() => {
    switch (type) {
      case 'success':
        return {
          bg: theme.colors.semantic.success,
          text: theme.colors.text.inverse,
          icon: theme.colors.text.inverse,
        };
      case 'warning':
        return {
          bg: theme.colors.semantic.warning,
          text: theme.colors.text.primary,
          icon: theme.colors.text.primary,
        };
      case 'error':
        return {
          bg: theme.colors.semantic.error,
          text: theme.colors.text.inverse,
          icon: theme.colors.text.inverse,
        };
      case 'info':
      default:
        return {
          bg: theme.colors.semantic.info,
          text: theme.colors.text.inverse,
          icon: theme.colors.text.inverse,
        };
    }
  }, [type, theme]);

  // Get entering/exiting animations based on direction
  const getEnteringAnimation = () => {
    switch (direction) {
      case 'up':
        return SlideInUp.springify()
          .damping(SPRING_CONFIG.damping)
          .stiffness(SPRING_CONFIG.stiffness);
      case 'down':
      default:
        return SlideInDown.springify()
          .damping(SPRING_CONFIG.damping)
          .stiffness(SPRING_CONFIG.stiffness);
    }
  };

  const getExitingAnimation = () => {
    switch (direction) {
      case 'up':
        return SlideOutUp.duration(200);
      case 'down':
      default:
        return SlideOutDown.duration(200);
    }
  };

  // Start progress animation and auto-hide
  useEffect(() => {
    if (duration > 0) {
      progress.value = withTiming(1, { duration, easing: Easing.linear });

      const timer = setTimeout(() => {
        setIsVisible(false);
        onDismiss?.();
      }, duration);

      return () => clearTimeout(timer);
    }

    return undefined;
  }, [duration, onDismiss]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (!isVisible) return null;

  const displayIcon = icon || TYPE_ICONS[type];

  const content = (
    <View style={styles.announcementContent}>
      {displayIcon && <Icon name={displayIcon as any} size={iconSize.lg} color={typeColors.icon} />}
      <Text style={[styles.announcementText, { color: typeColors.text }]} numberOfLines={2}>
        {message}
      </Text>
    </View>
  );

  return (
    <Animated.View
      entering={getEnteringAnimation()}
      exiting={getExitingAnimation()}
      style={[
        styles.announcementContainer,
        position === 'top' ? styles.positionTop : styles.positionBottom,
      ]}
    >
      {glass ? (
        <View style={[styles.glassAnnouncement, { borderColor: theme.colors.border.primary }]}>
          <BlurView
            intensity={isDark ? 60 : 40}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.glassOverlay, { backgroundColor: `${typeColors.bg}30` }]} />
          {content}
          {/* Progress bar */}
          <View style={[styles.progressTrack, { backgroundColor: theme.colors.border.primary }]}>
            <Animated.View
              style={[styles.progressBar, { backgroundColor: typeColors.bg }, progressStyle]}
            />
          </View>
        </View>
      ) : (
        <View style={[styles.solidAnnouncement, { backgroundColor: typeColors.bg }]}>
          {content}
          {/* Progress bar */}
          <View style={[styles.progressTrack, { backgroundColor: `${typeColors.text}20` }]}>
            <Animated.View
              style={[styles.progressBar, { backgroundColor: typeColors.text }, progressStyle]}
            />
          </View>
        </View>
      )}
    </Animated.View>
  );
};

// ============================================================================
// LIVE REGION COMPONENT
// ============================================================================

export const LiveRegion: React.FC<LiveRegionProps> = ({
  message,
  politeness = 'polite',
  atomic = true,
  relevant = 'additions',
  clearAfter,
  visible = false,
  role = 'status',
  children,
  showVisual = false,
  type = 'info',
  animationDirection = 'down',
  glass = true,
  position = 'top',
  icon,
  duration = 3000,
  onDismiss,
}) => {
  const [announcement, setAnnouncement] = useState(message);
  const [showVisualAnnouncement, setShowVisualAnnouncement] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRegionPoliteness = politeness === 'off' ? 'none' : politeness;
  const liveRegionRole = role === 'alert' ? 'alert' : 'none';

  useEffect(() => {
    setAnnouncement(message);

    if (message) {
      // Announce to screen reader
      if (politeness !== 'off') {
        announceAccessibility(message, { queue: politeness !== 'assertive' });
      }

      // Show visual announcement if enabled
      if (showVisual) {
        setShowVisualAnnouncement(true);
      }
    } else {
      setShowVisualAnnouncement(false);
    }

    if (clearAfter && message) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        setAnnouncement('');
        setShowVisualAnnouncement(false);
      }, clearAfter);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [message, clearAfter, showVisual, politeness]);

  const handleDismiss = useCallback(() => {
    setShowVisualAnnouncement(false);
    onDismiss?.();
  }, [onDismiss]);

  return (
    <>
      {/* Hidden accessible region */}
      <View
        style={[styles.container, !visible && styles.visuallyHidden]}
        accessible
        accessibilityLiveRegion={liveRegionPoliteness}
        accessibilityRole={liveRegionRole}
        importantForAccessibility="yes"
      >
        {children || <Text style={styles.hiddenText}>{announcement}</Text>}
      </View>

      {/* Visual announcement */}
      {showVisualAnnouncement && (
        <VisualAnnouncement
          message={message}
          type={type}
          icon={icon}
          glass={glass}
          position={position}
          direction={animationDirection}
          duration={duration}
          onDismiss={handleDismiss}
        />
      )}
    </>
  );
};

// ============================================================================
// ANNOUNCEMENT QUEUE
// ============================================================================

interface QueuedAnnouncement extends AnnouncerAnnouncement {
  id: string;
  message: string;
  politeness: RuntimePolitenessLevel;
  type?: AnnouncementType;
  icon?: string;
  duration?: number;
}

export class AnnouncementQueue {
  private subscriptionId = `announcement-queue-${Date.now()}-${Math.random()}`;
  private unsubscribe: (() => void) | null = null;

  setOnAnnouncementChange(callback: (announcement: QueuedAnnouncement | null) => void) {
    this.unsubscribe?.();
    this.unsubscribe = announcer.subscribe(this.subscriptionId, (announcement) => {
      callback(announcement as QueuedAnnouncement | null);
    });
  }

  add(
    message: string,
    politeness: PolitenessLevel = 'polite',
    options?: { type?: AnnouncementType; icon?: string; duration?: number }
  ) {
    announcer.announce(message, {
      politeness: politeness === 'assertive' ? 'assertive' : 'polite',
      priority: politeness === 'assertive' ? 'high' : 'normal',
      duration: options?.duration,
      clearAfter: options?.duration,
      type: options?.type as AnnouncementVisualType | undefined,
      icon: options?.icon,
    });
  }

  clear() {
    announcer.clearQueue();
  }

  getQueueLength(): number {
    return announcer.getQueueLength();
  }
}

// ============================================================================
// HOOKS
// ============================================================================

export const useAnnouncement = () => {
  const queueRef = useRef<AnnouncementQueue | null>(null);
  const [currentAnnouncement, setCurrentAnnouncement] = useState<QueuedAnnouncement | null>(null);
  const [queueLength, setQueueLength] = useState(announcer.getQueueLength());

  if (!queueRef.current) {
    queueRef.current = new AnnouncementQueue();
  }

  useEffect(() => {
    queueRef.current?.setOnAnnouncementChange((announcement) => {
      setCurrentAnnouncement(announcement);
      setQueueLength(announcer.getQueueLength());
    });
  }, []);

  const announce = useCallback(
    (
      message: string,
      politeness: PolitenessLevel = 'polite',
      options?: { type?: AnnouncementType; icon?: string; duration?: number }
    ) => {
      queueRef.current?.add(message, politeness, options);
      setQueueLength(announcer.getQueueLength());
    },
    []
  );

  const announceSuccess = useCallback(
    (message: string, duration?: number) => {
      announce(message, 'polite', { type: 'success', icon: 'check-circle', duration });
    },
    [announce]
  );

  const announceError = useCallback(
    (message: string, duration?: number) => {
      announce(message, 'assertive', { type: 'error', icon: 'x-circle', duration });
    },
    [announce]
  );

  const announceWarning = useCallback(
    (message: string, duration?: number) => {
      announce(message, 'polite', { type: 'warning', icon: 'alert-circle', duration });
    },
    [announce]
  );

  const announceInfo = useCallback(
    (message: string, duration?: number) => {
      announce(message, 'polite', { type: 'info', icon: 'info', duration });
    },
    [announce]
  );

  const clearQueue = useCallback(() => {
    queueRef.current?.clear();
    setQueueLength(announcer.getQueueLength());
  }, []);

  return {
    announce,
    announceSuccess,
    announceError,
    announceWarning,
    announceInfo,
    clearQueue,
    currentAnnouncement,
    queueLength,
  };
};

// ============================================================================
// ANNOUNCEMENT PROVIDER
// ============================================================================

interface AnnouncementContextValue {
  announce: (
    message: string,
    politeness?: PolitenessLevel,
    options?: { type?: AnnouncementType; icon?: string; duration?: number }
  ) => void;
  announceSuccess: (message: string, duration?: number) => void;
  announceError: (message: string, duration?: number) => void;
  announceWarning: (message: string, duration?: number) => void;
  announceInfo: (message: string, duration?: number) => void;
  clearQueue: () => void;
}

const AnnouncementContext = React.createContext<AnnouncementContextValue | null>(null);

export const AnnouncementProvider: React.FC<{
  children: React.ReactNode;
  glass?: boolean;
  position?: 'top' | 'bottom';
}> = ({ children, glass = true, position = 'top' }) => {
  const {
    announce,
    announceSuccess,
    announceError,
    announceWarning,
    announceInfo,
    clearQueue,
    currentAnnouncement,
  } = useAnnouncement();

  return (
    <AnnouncementContext.Provider
      value={{
        announce,
        announceSuccess,
        announceError,
        announceWarning,
        announceInfo,
        clearQueue,
      }}
    >
      {children}
      {currentAnnouncement && (
        <VisualAnnouncement
          message={currentAnnouncement.message}
          type={currentAnnouncement.type}
          icon={currentAnnouncement.icon}
          glass={glass}
          position={position}
          duration={currentAnnouncement.duration}
        />
      )}
    </AnnouncementContext.Provider>
  );
};

export const useAnnouncementContext = () => {
  const context = React.useContext(AnnouncementContext);
  if (!context) {
    throw new Error('useAnnouncementContext must be used within AnnouncementProvider');
  }
  return context;
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  visuallyHidden: {
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
  hiddenText: {
    fontSize: typography.fontSize['2xs'],
    color: 'transparent',
  },
  announcementContainer: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    zIndex: 9999,
    alignItems: 'center',
  },
  positionTop: {
    top: spacing[12],
  },
  positionBottom: {
    bottom: spacing[12],
  },
  glassAnnouncement: {
    borderRadius: borderRadius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    maxWidth: SCREEN_WIDTH - spacing[8],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  solidAnnouncement: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    maxWidth: SCREEN_WIDTH - spacing[8],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  announcementContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[3],
  },
  announcementText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.medium,
    lineHeight: typography.lineHeight.normal * typography.fontSize.sm,
  },
  progressTrack: {
    height: 2,
    width: '100%',
  },
  progressBar: {
    height: '100%',
  },
});

export default LiveRegion;
