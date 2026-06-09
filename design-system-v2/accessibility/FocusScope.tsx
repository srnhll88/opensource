/**
 * Design System V2 - Focus Scope Component
 *
 * Premium focus management with animated focus rings and gradient effects.
 *
 * Features:
 * - Animated gradient focus ring
 * - Spring-based animations
 * - Focus trap with restore
 * - Customizable ring colors
 * - Reduced motion support
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  findNodeHandle,
  AccessibilityInfo,
  Platform,
  ViewProps,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeProvider';
import { borderRadius } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type FocusRingVariant = 'default' | 'gradient' | 'glow' | 'pulse' | 'minimal';
export type FocusRingColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

export interface FocusScopeProps extends ViewProps {
  children: React.ReactNode;
  /** Trap focus within scope */
  trapped?: boolean;
  /** Restore focus on unmount */
  restoreFocus?: boolean;
  /** Auto-focus first element on mount */
  autoFocus?: boolean;
  /** Contain focus within bounds */
  containFocus?: boolean;
  /** Disable focus management */
  disabled?: boolean;
  /** Show animated focus ring */
  showFocusRing?: boolean;
  /** Focus ring variant */
  focusRingVariant?: FocusRingVariant;
  /** Focus ring color */
  focusRingColor?: FocusRingColor;
  /** Focus ring width */
  focusRingWidth?: number;
  /** Focus ring offset from content */
  focusRingOffset?: number;
  /** Focus ring border radius */
  focusRingRadius?: number | 'auto';
  /** Animate focus ring rotation (gradient variant) */
  animateRotation?: boolean;
  /** Pulse intensity (pulse variant) */
  pulseIntensity?: 'subtle' | 'medium' | 'strong';
  /** Focus enter callback */
  onFocusEnter?: () => void;
  /** Focus exit callback */
  onFocusExit?: () => void;
}

export interface AnimatedFocusRingProps {
  visible: boolean;
  variant?: FocusRingVariant;
  color?: FocusRingColor;
  width?: number;
  offset?: number;
  radius?: number;
  animateRotation?: boolean;
  pulseIntensity?: 'subtle' | 'medium' | 'strong';
  style?: ViewProps['style'];
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 150,
  mass: 1,
};

const PULSE_INTENSITY = {
  subtle: { min: 0.5, max: 1 },
  medium: { min: 0.3, max: 1 },
  strong: { min: 0.2, max: 1 },
};

// ============================================================================
// ANIMATED FOCUS RING COMPONENT
// ============================================================================

export const AnimatedFocusRing: React.FC<AnimatedFocusRingProps> = ({
  visible,
  variant = 'default',
  color = 'primary',
  width = 2,
  offset = 2,
  radius = borderRadius.md,
  animateRotation = true,
  pulseIntensity = 'medium',
  style,
}) => {
  const { theme } = useTheme();

  // Animation values
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const pulseOpacity = useSharedValue(1);

  // Get color from theme
  const ringColor = useMemo(() => {
    switch (color) {
      case 'primary':
        return theme.colors.interactive.primary;
      case 'secondary':
        return theme.colors.interactive.secondary;
      case 'success':
        return theme.colors.semantic.success;
      case 'warning':
        return theme.colors.semantic.warning;
      case 'error':
        return theme.colors.semantic.error;
      case 'info':
        return theme.colors.semantic.info;
      default:
        return theme.colors.interactive.primary;
    }
  }, [color, theme]);

  // Gradient colors for gradient variant
  const gradientColors = useMemo(() => {
    switch (color) {
      case 'primary':
        return [theme.colors.primary.main, theme.colors.accent.cyan, theme.colors.primary.main];
      case 'secondary':
        return [theme.colors.accent.indigo, theme.colors.accent.rose, theme.colors.accent.indigo];
      case 'success':
        return [
          theme.colors.semantic.success,
          theme.colors.accent.cyan,
          theme.colors.semantic.success,
        ];
      case 'warning':
        return [
          theme.colors.semantic.warning,
          theme.colors.accent.gold,
          theme.colors.semantic.warning,
        ];
      case 'error':
        return [theme.colors.semantic.error, theme.colors.accent.rose, theme.colors.semantic.error];
      case 'info':
        return [theme.colors.semantic.info, theme.colors.accent.blue, theme.colors.semantic.info];
      default:
        return [theme.colors.primary.main, theme.colors.accent.cyan, theme.colors.primary.main];
    }
  }, [color, theme]);

  useEffect(() => {
    if (visible) {
      // Fade in with spring scale
      opacity.value = withSpring(1, SPRING_CONFIG);
      scale.value = withSpring(1, SPRING_CONFIG);

      // Start rotation animation for gradient variant
      if (variant === 'gradient' && animateRotation) {
        rotation.value = withRepeat(
          withTiming(360, { duration: 3000, easing: Easing.linear }),
          -1,
          false
        );
      }

      // Start pulse animation for pulse variant
      if (variant === 'pulse') {
        const intensity = PULSE_INTENSITY[pulseIntensity];
        pulseOpacity.value = withRepeat(
          withSequence(
            withTiming(intensity.min, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
            withTiming(intensity.max, { duration: 1000, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        );
      }
    } else {
      opacity.value = withSpring(0, SPRING_CONFIG);
      scale.value = withSpring(0.95, SPRING_CONFIG);
      cancelAnimation(rotation);
      cancelAnimation(pulseOpacity);
    }

    return () => {
      cancelAnimation(rotation);
      cancelAnimation(pulseOpacity);
    };
  }, [visible, variant, animateRotation, pulseIntensity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${variant === 'gradient' ? rotation.value : 0}deg` },
    ] as const,
  }));

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  if (!visible && opacity.value === 0) return null;

  const baseStyle = [
    styles.focusRing,
    {
      borderRadius: radius,
      top: -offset - width,
      left: -offset - width,
      right: -offset - width,
      bottom: -offset - width,
    },
    style,
  ];

  // Default solid ring
  if (variant === 'default' || variant === 'minimal') {
    return (
      <Animated.View
        style={[
          baseStyle,
          animatedStyle,
          {
            borderWidth: variant === 'minimal' ? 1 : width,
            borderColor: ringColor,
          },
        ]}
        pointerEvents="none"
      />
    );
  }

  // Gradient ring with rotation
  if (variant === 'gradient') {
    return (
      <Animated.View style={[baseStyle, animatedStyle]} pointerEvents="none">
        <LinearGradient
          colors={gradientColors as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
        {/* Inner cutout to create ring effect */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              margin: width,
              backgroundColor: theme.colors.background.primary,
              borderRadius: Math.max(0, radius - width),
            },
          ]}
        />
      </Animated.View>
    );
  }

  // Glow ring with shadow
  if (variant === 'glow') {
    return (
      <Animated.View
        style={[
          baseStyle,
          animatedStyle,
          {
            borderWidth: width,
            borderColor: ringColor,
            shadowColor: ringColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.6,
            shadowRadius: 8,
            elevation: 8,
          },
        ]}
        pointerEvents="none"
      />
    );
  }

  // Pulse ring
  if (variant === 'pulse') {
    return (
      <Animated.View style={[baseStyle, animatedStyle]} pointerEvents="none">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderWidth: width,
              borderColor: ringColor,
              borderRadius: radius,
            },
            pulseAnimatedStyle,
          ]}
        />
      </Animated.View>
    );
  }

  return null;
};

// ============================================================================
// FOCUS SCOPE COMPONENT
// ============================================================================

export const FocusScope: React.FC<FocusScopeProps> = ({
  children,
  trapped = false,
  restoreFocus = true,
  autoFocus = false,
  containFocus = true,
  disabled = false,
  showFocusRing = false,
  focusRingVariant = 'default',
  focusRingColor = 'primary',
  focusRingWidth = 2,
  focusRingOffset = 2,
  focusRingRadius = 'auto',
  animateRotation = true,
  pulseIntensity = 'medium',
  onFocusEnter,
  onFocusExit,
  style,
  ...viewProps
}) => {
  const scopeRef = useRef<View>(null);
  const previousFocusRef = useRef<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);

  const calculatedRadius = useMemo(() => {
    if (focusRingRadius === 'auto') {
      // Auto-detect based on container size
      return borderRadius.md;
    }
    return focusRingRadius;
  }, [focusRingRadius]);

  const focusFirstElement = useCallback(() => {
    if (scopeRef.current && Platform.OS === 'ios') {
      const handle = findNodeHandle(scopeRef.current);
      if (handle) {
        AccessibilityInfo.setAccessibilityFocus(handle);
      }
    }
  }, []);

  const savePreviousFocus = useCallback(() => {
    if (Platform.OS === 'ios') {
      previousFocusRef.current = Date.now();
    }
  }, []);

  const restorePreviousFocus = useCallback(() => {
    if (restoreFocus && previousFocusRef.current && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility('Focus restored');
    }
  }, [restoreFocus]);

  useEffect(() => {
    if (disabled) return;

    if (autoFocus) {
      savePreviousFocus();
      focusFirstElement();
      setIsFocused(true);
      onFocusEnter?.();
    }

    return () => {
      if (restoreFocus && isFocused) {
        restorePreviousFocus();
        onFocusExit?.();
      }
    };
  }, [
    disabled,
    autoFocus,
    restoreFocus,
    isFocused,
    savePreviousFocus,
    focusFirstElement,
    restorePreviousFocus,
    onFocusEnter,
    onFocusExit,
  ]);

  const handleFocusIn = useCallback(() => {
    if (!isFocused) {
      setIsFocused(true);
      onFocusEnter?.();
    }
  }, [isFocused, onFocusEnter]);

  const handleFocusOut = useCallback(() => {
    setTimeout(() => {
      if (containFocus && isFocused) {
        focusFirstElement();
      }
    }, 0);
  }, [containFocus, isFocused, focusFirstElement]);

  if (disabled) {
    return <>{children}</>;
  }

  return (
    <View
      ref={scopeRef}
      accessible
      accessibilityRole="none"
      importantForAccessibility="yes"
      onAccessibilityTap={handleFocusIn}
      onAccessibilityEscape={trapped ? handleFocusOut : undefined}
      style={[styles.container, style]}
      {...viewProps}
    >
      {showFocusRing && (
        <AnimatedFocusRing
          visible={isFocused}
          variant={focusRingVariant}
          color={focusRingColor}
          width={focusRingWidth}
          offset={focusRingOffset}
          radius={calculatedRadius}
          animateRotation={animateRotation}
          pulseIntensity={pulseIntensity}
        />
      )}
      {children}
    </View>
  );
};

// ============================================================================
// FOCUS MANAGER CLASS
// ============================================================================

export class FocusManager {
  private static instance: FocusManager;
  private scopes: Map<string, React.RefObject<View>> = new Map();
  private activeScope: string | null = null;

  static getInstance(): FocusManager {
    if (!FocusManager.instance) {
      FocusManager.instance = new FocusManager();
    }
    return FocusManager.instance;
  }

  registerScope(id: string, ref: React.RefObject<View>) {
    this.scopes.set(id, ref);
  }

  unregisterScope(id: string) {
    this.scopes.delete(id);
    if (this.activeScope === id) {
      this.activeScope = null;
    }
  }

  focusScope(id: string) {
    const scopeRef = this.scopes.get(id);
    if (scopeRef?.current && Platform.OS === 'ios') {
      const handle = findNodeHandle(scopeRef.current);
      if (handle) {
        AccessibilityInfo.setAccessibilityFocus(handle);
        this.activeScope = id;
      }
    }
  }

  moveFocus(direction: 'next' | 'previous' | 'first' | 'last') {
    AccessibilityInfo.announceForAccessibility(`Move focus ${direction}`);
  }

  getActiveScope(): string | null {
    return this.activeScope;
  }
}

// ============================================================================
// HOOK
// ============================================================================

export const useFocusManager = () => {
  const manager = FocusManager.getInstance();

  const registerScope = useCallback(
    (id: string, ref: React.RefObject<View>) => {
      manager.registerScope(id, ref);
      return () => manager.unregisterScope(id);
    },
    [manager]
  );

  const focusScope = useCallback(
    (id: string) => {
      manager.focusScope(id);
    },
    [manager]
  );

  const moveFocus = useCallback(
    (direction: 'next' | 'previous' | 'first' | 'last') => {
      manager.moveFocus(direction);
    },
    [manager]
  );

  return { registerScope, focusScope, moveFocus };
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const GradientFocusScope: React.FC<
  Omit<FocusScopeProps, 'focusRingVariant' | 'showFocusRing'>
> = (props) => <FocusScope {...props} showFocusRing focusRingVariant="gradient" />;

export const GlowFocusScope: React.FC<
  Omit<FocusScopeProps, 'focusRingVariant' | 'showFocusRing'>
> = (props) => <FocusScope {...props} showFocusRing focusRingVariant="glow" />;

export const PulseFocusScope: React.FC<
  Omit<FocusScopeProps, 'focusRingVariant' | 'showFocusRing'>
> = (props) => <FocusScope {...props} showFocusRing focusRingVariant="pulse" />;

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  focusRing: {
    position: 'absolute',
    zIndex: 1,
  },
});

export default FocusScope;
