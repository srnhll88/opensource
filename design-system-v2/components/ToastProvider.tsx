/**
 * Design System V2 - Toast Queue Manager (ToastProvider)
 *
 * Global toast provider with queue management, swipe-to-dismiss,
 * and a global API for calling from anywhere (including outside React).
 *
 * Features:
 * - ToastProvider wraps the app and manages toast state
 * - useToast() hook returns toast API inside React components
 * - Global toast object for calling from anywhere
 * - Queue management - stacks multiple toasts, max 3 visible
 * - Each toast auto-dismisses with configurable duration
 * - Swipe-to-dismiss via GestureDetector
 * - Types: success, error, warning, info, loading
 * - Positioning: top (default) or bottom
 * - Action buttons within toasts
 * - Replace/update existing toast by ID
 * - Dismiss all, dismiss by ID
 * - Haptic feedback per toast type
 * - Accessibility announcements
 * - 100% Token Compliance
 *
 * @version 16.0.0
 * @updated 2026-02-14
 */

import { logger } from '../../shared/logger';

const log = logger.child('ToastProvider');

import React, {
  createContext,
  useContext,
  useCallback,
  useRef,
  useMemo,
  useEffect,
  useState,
  memo,
} from 'react';
import { View, StyleSheet, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
  SlideInUp,
  SlideInDown,
  SlideOutUp,
  SlideOutDown,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  BounceIn,
  BounceOut,
} from 'react-native-reanimated';
import { Toast } from './Toast';
import { spacing } from '../tokens';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';

// ============================================================================
// TYPES
// ============================================================================

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';
export type ToastPosition = 'top' | 'bottom';
export type ToastVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';
export type ToastAnimation = 'slide' | 'fade' | 'bounce' | 'scale';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastConfig {
  id?: string;
  message: string;
  description?: string;
  type?: ToastType;
  duration?: number;
  showProgress?: boolean;
  position?: ToastPosition;
  action?: ToastAction;
  haptic?: boolean;
  variant?: ToastVariant;
  animation?: ToastAnimation;
  onDismiss?: () => void;
  onShow?: () => void;
}

interface InternalToast extends Required<
  Pick<
    ToastConfig,
    | 'id'
    | 'message'
    | 'type'
    | 'duration'
    | 'showProgress'
    | 'position'
    | 'haptic'
    | 'variant'
    | 'animation'
  >
> {
  description?: string;
  action?: ToastAction;
  onDismiss?: () => void;
  onShow?: () => void;
  createdAt: number;
}

export interface ToastAPI {
  show: (config: ToastConfig) => string;
  success: (message: string, config?: Partial<ToastConfig>) => string;
  error: (message: string, config?: Partial<ToastConfig>) => string;
  warning: (message: string, config?: Partial<ToastConfig>) => string;
  info: (message: string, config?: Partial<ToastConfig>) => string;
  loading: (message: string, config?: Partial<ToastConfig>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
  update: (id: string, config: Partial<ToastConfig>) => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 4000;
const SWIPE_THRESHOLD = 100;
const SWIPE_VELOCITY_THRESHOLD = 500;

// ============================================================================
// CONTEXT
// ============================================================================

const ToastContext = createContext<ToastAPI | null>(null);

// ============================================================================
// GLOBAL TOAST API (works outside React)
// ============================================================================

let globalToastAPI: ToastAPI | null = null;

export const toast = {
  show: (config: ToastConfig) => {
    if (!globalToastAPI) {
      log.warn('ToastProvider not mounted. Wrap your app with <ToastProvider>.');
      return '';
    }
    return globalToastAPI.show(config);
  },
  success: (message: string, config?: Partial<ToastConfig>) => {
    if (!globalToastAPI) return '';
    return globalToastAPI.success(message, config);
  },
  error: (message: string, config?: Partial<ToastConfig>) => {
    if (!globalToastAPI) return '';
    return globalToastAPI.error(message, config);
  },
  warning: (message: string, config?: Partial<ToastConfig>) => {
    if (!globalToastAPI) return '';
    return globalToastAPI.warning(message, config);
  },
  info: (message: string, config?: Partial<ToastConfig>) => {
    if (!globalToastAPI) return '';
    return globalToastAPI.info(message, config);
  },
  loading: (message: string, config?: Partial<ToastConfig>) => {
    if (!globalToastAPI) return '';
    return globalToastAPI.loading(message, config);
  },
  dismiss: (id: string) => {
    if (!globalToastAPI) return;
    globalToastAPI.dismiss(id);
  },
  dismissAll: () => {
    if (!globalToastAPI) return;
    globalToastAPI.dismissAll();
  },
  update: (id: string, config: Partial<ToastConfig>) => {
    if (!globalToastAPI) return;
    globalToastAPI.update(id, config);
  },
};

// ============================================================================
// TOAST ITEM COMPONENT (Internal, swipeable)
// ============================================================================

interface ToastItemProps {
  toast: InternalToast;
  onDismiss: (id: string) => void;
  index: number;
  total: number;
}

const ToastItem = memo(({ toast, onDismiss, index, total }: ToastItemProps) => {
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  const handleDismiss = useCallback(() => {
    onDismiss(toast.id);
    toast.onDismiss?.();
  }, [onDismiss, toast]);

  // Pan gesture for swipe-to-dismiss
  const panGesture = Gesture.Pan()
    .enabled(!screenReader)
    .onUpdate((event) => {
      'worklet';
      translateX.value = event.translationX;
      opacity.value = Math.max(0.3, 1 - Math.abs(event.translationX) / 200);
    })
    .onEnd((event) => {
      'worklet';
      const shouldDismiss =
        Math.abs(event.translationX) > SWIPE_THRESHOLD ||
        Math.abs(event.velocityX) > SWIPE_VELOCITY_THRESHOLD;

      if (shouldDismiss) {
        const direction = event.translationX > 0 ? 1 : -1;
        translateX.value = withSpring(direction * 400, { damping: 15, stiffness: 200 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(handleDismiss)();
      } else {
        translateX.value = withSpring(0, { damping: 15, stiffness: 300 });
        opacity.value = withTiming(1, { duration: 150 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  // Entrance/exit animations based on animation type and position
  const getEntering = () => {
    if (!shouldAnimateVisuals) return FadeIn.duration(150);

    switch (toast.animation) {
      case 'slide':
        return toast.position === 'top'
          ? SlideInUp.duration(300).springify()
          : SlideInDown.duration(300).springify();
      case 'fade':
        return FadeIn.duration(250);
      case 'bounce':
        return BounceIn.duration(400);
      case 'scale':
        return ZoomIn.duration(250).springify();
      default:
        return toast.position === 'top'
          ? SlideInUp.duration(300).springify()
          : SlideInDown.duration(300).springify();
    }
  };

  const getExiting = () => {
    if (!shouldAnimateVisuals) return FadeOut.duration(150);

    switch (toast.animation) {
      case 'slide':
        return toast.position === 'top' ? SlideOutUp.duration(200) : SlideOutDown.duration(200);
      case 'fade':
        return FadeOut.duration(200);
      case 'bounce':
        return BounceOut.duration(300);
      case 'scale':
        return ZoomOut.duration(200);
      default:
        return toast.position === 'top' ? SlideOutUp.duration(200) : SlideOutDown.duration(200);
    }
  };

  // Stack offset (slight scale and translate for stacked toasts)
  const stackOffset = useMemo(() => {
    if (toast.position === 'top') {
      return {
        marginTop: index === 0 ? 0 : -spacing[2],
        zIndex: total - index,
      };
    } else {
      return {
        marginBottom: index === 0 ? 0 : -spacing[2],
        zIndex: total - index,
      };
    }
  }, [index, total, toast.position]);

  return (
    <GestureDetector gesture={panGesture}>
      <Reanimated.View
        entering={getEntering()}
        exiting={getExiting()}
        style={[animatedStyle, stackOffset, { width: '100%', paddingHorizontal: spacing[4] }]}
      >
        <Toast
          id={toast.id}
          message={toast.message}
          description={toast.description}
          type={toast.type}
          variant={toast.variant}
          position={toast.position}
          animation={toast.animation}
          showProgress={toast.showProgress}
          duration={toast.duration}
          action={toast.action}
          haptic={toast.haptic}
          onDismiss={handleDismiss}
          size="md"
        />
      </Reanimated.View>
    </GestureDetector>
  );
});

ToastItem.displayName = 'ToastItem';

// ============================================================================
// TOAST PROVIDER
// ============================================================================

interface ToastProviderProps {
  children: React.ReactNode;
  maxVisible?: number;
  defaultDuration?: number;
  defaultPosition?: ToastPosition;
  defaultVariant?: ToastVariant;
  defaultAnimation?: ToastAnimation;
  defaultHaptic?: boolean;
}

let toastIdCounter = 0;
function generateToastId(): string {
  toastIdCounter += 1;
  return `toast_${Date.now()}_${toastIdCounter}`;
}

export const ToastProvider = memo(
  ({
    children,
    maxVisible = MAX_VISIBLE,
    defaultDuration = DEFAULT_DURATION,
    defaultPosition = 'top',
    defaultVariant = 'filled',
    defaultAnimation = 'slide',
    defaultHaptic = true,
  }: ToastProviderProps) => {
    const [toasts, setToasts] = useState<InternalToast[]>([]);
    const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
    const insets = useSafeAreaInsets();
    const { screenReader } = useAccessibilitySnapshot();
    const { notification, impact } = useHaptic();

    // Dismiss toast by ID
    const dismiss = useCallback((id: string) => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      const timer = timersRef.current.get(id);
      if (timer) {
        clearTimeout(timer);
        timersRef.current.delete(id);
      }
    }, []);

    // Dismiss all toasts
    const dismissAll = useCallback(() => {
      setToasts([]);
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    }, []);

    // Update existing toast
    const update = useCallback(
      (id: string, config: Partial<ToastConfig>) => {
        setToasts((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  message: config.message ?? t.message,
                  description: config.description ?? t.description,
                  type: config.type ?? t.type,
                  variant: config.variant ?? t.variant,
                  duration: config.duration ?? t.duration,
                  showProgress: config.showProgress ?? t.showProgress,
                  action: config.action ?? t.action,
                }
              : t
          )
        );

        // Reset timer if duration changed
        if (config.duration !== undefined) {
          const timer = timersRef.current.get(id);
          if (timer) {
            clearTimeout(timer);
            timersRef.current.delete(id);
          }

          if (config.duration > 0) {
            const newTimer = setTimeout(() => {
              dismiss(id);
            }, config.duration);
            timersRef.current.set(id, newTimer);
          }
        }
      },
      [dismiss]
    );

    // Show toast (core logic)
    const show = useCallback(
      (config: ToastConfig): string => {
        const id = config.id || generateToastId();
        const duration = config.duration ?? defaultDuration;
        const position = config.position ?? defaultPosition;
        const variant = config.variant ?? defaultVariant;
        const animation = config.animation ?? defaultAnimation;
        const haptic = config.haptic ?? defaultHaptic;

        const newToast: InternalToast = {
          id,
          message: config.message,
          description: config.description,
          type: config.type || 'info',
          duration,
          showProgress: config.showProgress ?? true,
          position,
          variant,
          animation,
          haptic,
          action: config.action,
          onDismiss: config.onDismiss,
          onShow: config.onShow,
          createdAt: Date.now(),
        };

        // Replace if ID already exists
        setToasts((prev) => {
          const existing = prev.find((t) => t.id === id);
          if (existing) {
            return prev.map((t) => (t.id === id ? newToast : t));
          } else {
            const updated = [...prev, newToast];
            if (updated.length > maxVisible) {
              const toRemove = updated[0];
              if (!toRemove) {
                return updated.slice(1);
              }
              const orphanedTimer = timersRef.current.get(toRemove.id);
              if (orphanedTimer) {
                clearTimeout(orphanedTimer);
                timersRef.current.delete(toRemove.id);
              }
              return updated.slice(1);
            }
            return updated;
          }
        });

        // Auto-dismiss timer
        const existingTimer = timersRef.current.get(id);
        if (existingTimer) {
          clearTimeout(existingTimer);
          timersRef.current.delete(id);
        }

        if (duration > 0) {
          const timer = setTimeout(() => {
            dismiss(id);
          }, duration);
          timersRef.current.set(id, timer);
        }

        // Haptic feedback
        if (haptic && !screenReader) {
          switch (newToast.type) {
            case 'success':
              notification('success');
              break;
            case 'error':
              notification('error');
              break;
            case 'warning':
              notification('warning');
              break;
            default:
              impact('light');
          }
        }

        // Accessibility announcement
        const announcement = config.description
          ? `${config.message}. ${config.description}`
          : config.message;
        announceAccessibility(announcement, { queue: true });

        // onShow callback
        newToast.onShow?.();

        return id;
      },
      [
        defaultDuration,
        defaultPosition,
        defaultVariant,
        defaultAnimation,
        defaultHaptic,
        maxVisible,
        dismiss,
        screenReader,
        notification,
        impact,
      ]
    );

    // Convenience methods
    const success = useCallback(
      (message: string, config?: Partial<ToastConfig>) =>
        show({ ...config, message, type: 'success' }),
      [show]
    );

    const error = useCallback(
      (message: string, config?: Partial<ToastConfig>) =>
        show({ ...config, message, type: 'error' }),
      [show]
    );

    const warning = useCallback(
      (message: string, config?: Partial<ToastConfig>) =>
        show({ ...config, message, type: 'warning' }),
      [show]
    );

    const info = useCallback(
      (message: string, config?: Partial<ToastConfig>) =>
        show({ ...config, message, type: 'info' }),
      [show]
    );

    const loading = useCallback(
      (message: string, config?: Partial<ToastConfig>) =>
        show({ ...config, message, type: 'loading', duration: 0 }),
      [show]
    );

    const api = useMemo<ToastAPI>(
      () => ({
        show,
        success,
        error,
        warning,
        info,
        loading,
        dismiss,
        dismissAll,
        update,
      }),
      [show, success, error, warning, info, loading, dismiss, dismissAll, update]
    );

    // Register global API
    useEffect(() => {
      globalToastAPI = api;
      return () => {
        globalToastAPI = null;
      };
    }, [api]);

    // Cleanup timers on unmount
    useEffect(() => {
      return () => {
        timersRef.current.forEach((timer) => clearTimeout(timer));
        timersRef.current.clear();
      };
    }, []);

    // Separate toasts by position
    const topToasts = useMemo(() => toasts.filter((t) => t.position === 'top'), [toasts]);
    const bottomToasts = useMemo(() => toasts.filter((t) => t.position === 'bottom'), [toasts]);

    const topOffset =
      Platform.OS === 'ios' ? insets.top : (StatusBar.currentHeight || 0) + spacing[2];
    const bottomOffset = insets.bottom + spacing[2];

    return (
      <ToastContext.Provider value={api}>
        {children}

        {/* Top toasts */}
        {topToasts.length > 0 && (
          <View
            style={[
              styles.container,
              {
                top: topOffset,
                paddingTop: spacing[2],
              },
            ]}
            pointerEvents="box-none"
          >
            {topToasts.map((toast, index) => (
              <ToastItem
                key={toast.id}
                toast={toast}
                onDismiss={dismiss}
                index={index}
                total={topToasts.length}
              />
            ))}
          </View>
        )}

        {/* Bottom toasts */}
        {bottomToasts.length > 0 && (
          <View
            style={[
              styles.container,
              {
                bottom: bottomOffset,
                paddingBottom: spacing[2],
              },
            ]}
            pointerEvents="box-none"
          >
            {bottomToasts.map((toast, index) => (
              <ToastItem
                key={toast.id}
                toast={toast}
                onDismiss={dismiss}
                index={index}
                total={bottomToasts.length}
              />
            ))}
          </View>
        )}
      </ToastContext.Provider>
    );
  }
);

ToastProvider.displayName = 'ToastProvider';

// ============================================================================
// HOOK
// ============================================================================

export function useToast(): ToastAPI {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * FilledToastProvider - Default solid background toasts
 */
export const FilledToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="filled">{children}</ToastProvider>
));
FilledToastProvider.displayName = 'FilledToastProvider';

/**
 * OutlinedToastProvider - Border-only toasts
 */
export const OutlinedToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="outlined">{children}</ToastProvider>
));
OutlinedToastProvider.displayName = 'OutlinedToastProvider';

/**
 * MinimalToastProvider - Minimal toasts with subtle backgrounds
 */
export const MinimalToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="minimal">{children}</ToastProvider>
));
MinimalToastProvider.displayName = 'MinimalToastProvider';

/**
 * GlassToastProvider - Frosted glass toasts with blur
 */
export const GlassToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="glass">{children}</ToastProvider>
));
GlassToastProvider.displayName = 'GlassToastProvider';

/**
 * GradientToastProvider - Gradient background toasts
 */
export const GradientToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="gradient">{children}</ToastProvider>
));
GradientToastProvider.displayName = 'GradientToastProvider';

/**
 * GlowToastProvider - Toasts with colored glow effect
 */
export const GlowToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="glow">{children}</ToastProvider>
));
GlowToastProvider.displayName = 'GlowToastProvider';

/**
 * NeonToastProvider - Neon gradient border toasts
 */
export const NeonToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultVariant="neon">{children}</ToastProvider>
));
NeonToastProvider.displayName = 'NeonToastProvider';

/**
 * BottomToastProvider - Toasts positioned at bottom
 */
export const BottomToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultPosition="bottom">{children}</ToastProvider>
));
BottomToastProvider.displayName = 'BottomToastProvider';

/**
 * BounceToastProvider - Toasts with bounce entrance animation
 */
export const BounceToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultAnimation="bounce">{children}</ToastProvider>
));
BounceToastProvider.displayName = 'BounceToastProvider';

/**
 * SilentToastProvider - Toasts without haptic feedback
 */
export const SilentToastProvider = memo(({ children }: { children: React.ReactNode }) => (
  <ToastProvider defaultHaptic={false}>{children}</ToastProvider>
));
SilentToastProvider.displayName = 'SilentToastProvider';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'stretch',
    zIndex: 9999,
  },
});
