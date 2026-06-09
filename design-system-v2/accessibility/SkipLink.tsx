/**
 * Design System V2 - Skip Link Component
 *
 * Premium skip link with animated reveal and gradient effects.
 *
 * Features:
 * - Animated reveal on focus
 * - Gradient background options
 * - Spring animations
 * - Multiple positions
 * - 100% token compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useRef, useState, useCallback, useMemo } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  AccessibilityInfo,
  findNodeHandle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, borderRadius, typography, iconSize } from '../tokens';
import Icon from '../components/Icon';

// ============================================================================
// TYPES
// ============================================================================

export type SkipLinkVariant = 'solid' | 'gradient' | 'glass' | 'outline';
export type SkipLinkPosition = 'top' | 'bottom';
export type SkipLinkSize = 'sm' | 'md' | 'lg';

export interface SkipLinkProps {
  targetRef: React.RefObject<any>;
  label?: string;
  children?: React.ReactNode;
  /** Always visible (useful for testing) */
  visible?: boolean;
  /** Position on screen */
  position?: SkipLinkPosition;
  /** Auto-focus on mount */
  autoFocus?: boolean;
  /** Skip link variant */
  variant?: SkipLinkVariant;
  /** Gradient name for gradient variant */
  gradient?: 'primary' | 'secondary' | 'success' | 'rainbow';
  /** Show icon before label */
  showIcon?: boolean;
  /** Custom icon */
  icon?: string;
  /** Size variant */
  size?: SkipLinkSize;
  /** Callback when skip link is activated */
  onSkip?: () => void;
}

export interface SkipLinksContainerProps {
  children: React.ReactNode;
  style?: any;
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
// SIZE CONFIGURATION
// ============================================================================

const SIZE_CONFIG: Record<
  SkipLinkSize,
  {
    paddingV: number;
    paddingH: number;
    fontSize: number;
    iconSize: number;
    borderRadius: number;
  }
> = {
  sm: {
    paddingV: spacing[2],
    paddingH: spacing[3],
    fontSize: typography.fontSize.sm,
    iconSize: iconSize.md,
    borderRadius: borderRadius.md,
  },
  md: {
    paddingV: spacing[3],
    paddingH: spacing[4],
    fontSize: typography.fontSize.md,
    iconSize: iconSize.lg,
    borderRadius: borderRadius.lg,
  },
  lg: {
    paddingV: spacing[4],
    paddingH: spacing[6],
    fontSize: typography.fontSize.lg,
    iconSize: iconSize.xl,
    borderRadius: borderRadius.xl,
  },
};

// ============================================================================
// SKIP LINK COMPONENT
// ============================================================================

export const SkipLink: React.FC<SkipLinkProps> = ({
  targetRef,
  label = 'Skip to main content',
  children,
  visible = false,
  position = 'top',
  autoFocus = false,
  variant = 'gradient',
  gradient = 'primary',
  showIcon = true,
  icon = 'arrow-down',
  size = 'md',
  onSkip,
}) => {
  const { theme, isDark } = useTheme();
  const skipLinkRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Animation values
  const scale = useSharedValue(1);
  const opacity = useSharedValue(visible ? 1 : 0);

  // Size configuration
  const sizeConfig = SIZE_CONFIG[size];

  // Gradient colors based on variant
  const gradientColors = useMemo(() => {
    switch (gradient) {
      case 'primary':
        return [theme.colors.primary.main, theme.colors.accent.cyan];
      case 'secondary':
        return [theme.colors.accent.indigo, theme.colors.accent.rose];
      case 'success':
        return [theme.colors.semantic.success, theme.colors.accent.cyan];
      case 'rainbow':
        return [
          theme.colors.accent.rose,
          theme.colors.accent.gold,
          theme.colors.accent.cyan,
          theme.colors.accent.indigo,
        ];
      default:
        return [theme.colors.primary.main, theme.colors.accent.cyan];
    }
  }, [gradient, theme]);

  const handleSkip = useCallback(() => {
    if (targetRef.current) {
      const handle = findNodeHandle(targetRef.current);
      if (handle) {
        AccessibilityInfo.setAccessibilityFocus(handle);
      }
    }
    onSkip?.();
  }, [targetRef, onSkip]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    opacity.value = withSpring(1, SPRING_CONFIG);
    scale.value = withSpring(1, SPRING_CONFIG);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    if (!visible) {
      opacity.value = withSpring(0, SPRING_CONFIG);
    }
  }, [visible]);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.97, SPRING_CONFIG);
  }, []);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, SPRING_CONFIG);
  }, []);

  React.useEffect(() => {
    if (autoFocus && skipLinkRef.current) {
      const handle = findNodeHandle(skipLinkRef.current);
      if (handle) {
        AccessibilityInfo.setAccessibilityFocus(handle);
      }
    }
  }, [autoFocus]);

  React.useEffect(() => {
    if (visible) {
      opacity.value = withSpring(1, SPRING_CONFIG);
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      {
        translateY: interpolate(
          opacity.value,
          [0, 1],
          [position === 'top' ? -20 : 20, 0],
          Extrapolation.CLAMP
        ),
      },
    ] as const,
  }));

  // If not visible and not focused, render hidden
  const isShown = visible || isFocused;

  const renderContent = () => {
    const textStyle = [
      styles.skipLinkText,
      {
        fontSize: sizeConfig.fontSize,
        color: variant === 'outline' ? theme.colors.interactive.primary : theme.colors.text.inverse,
      },
    ];

    const iconColor =
      variant === 'outline' ? theme.colors.interactive.primary : theme.colors.text.inverse;

    return (
      <View style={styles.contentRow}>
        {showIcon && <Icon name={icon as any} size={sizeConfig.iconSize} color={iconColor} />}
        {children || <Text style={textStyle}>{label}</Text>}
      </View>
    );
  };

  const baseButtonStyle = [
    styles.skipLink,
    position === 'bottom' && styles.skipLinkBottom,
    !isShown && styles.visuallyHidden,
    {
      padding: sizeConfig.paddingV,
      paddingHorizontal: sizeConfig.paddingH,
      borderRadius: sizeConfig.borderRadius,
    },
  ];

  // Render based on variant
  const renderSkipLink = () => {
    switch (variant) {
      case 'gradient':
        return (
          <Animated.View style={animatedStyle}>
            <TouchableOpacity
              ref={skipLinkRef}
              style={[baseButtonStyle, styles.gradientButton]}
              onPress={handleSkip}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              accessible
              accessibilityRole="link"
              accessibilityLabel={label}
              accessibilityHint="Activates to skip navigation"
            >
              <LinearGradient
                colors={gradientColors as [string, string, ...string[]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
              />
              {renderContent()}
            </TouchableOpacity>
          </Animated.View>
        );

      case 'glass':
        return (
          <Animated.View style={animatedStyle}>
            <TouchableOpacity
              ref={skipLinkRef}
              style={[
                baseButtonStyle,
                styles.glassButton,
                { borderColor: theme.colors.border.primary },
              ]}
              onPress={handleSkip}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              accessible
              accessibilityRole="link"
              accessibilityLabel={label}
              accessibilityHint="Activates to skip navigation"
            >
              <BlurView
                intensity={isDark ? 60 : 40}
                tint={isDark ? 'dark' : 'light'}
                style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
              />
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: `${theme.colors.interactive.primary}30`,
                    borderRadius: sizeConfig.borderRadius,
                  },
                ]}
              />
              {renderContent()}
            </TouchableOpacity>
          </Animated.View>
        );

      case 'outline':
        return (
          <Animated.View style={animatedStyle}>
            <TouchableOpacity
              ref={skipLinkRef}
              style={[
                baseButtonStyle,
                styles.outlineButton,
                {
                  borderColor: theme.colors.interactive.primary,
                  backgroundColor: theme.colors.background.primary,
                },
              ]}
              onPress={handleSkip}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              accessible
              accessibilityRole="link"
              accessibilityLabel={label}
              accessibilityHint="Activates to skip navigation"
            >
              {renderContent()}
            </TouchableOpacity>
          </Animated.View>
        );

      case 'solid':
      default:
        return (
          <Animated.View style={animatedStyle}>
            <TouchableOpacity
              ref={skipLinkRef}
              style={[baseButtonStyle, { backgroundColor: theme.colors.interactive.primary }]}
              onPress={handleSkip}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              accessible
              accessibilityRole="link"
              accessibilityLabel={label}
              accessibilityHint="Activates to skip navigation"
            >
              {renderContent()}
            </TouchableOpacity>
          </Animated.View>
        );
    }
  };

  return renderSkipLink();
};

// ============================================================================
// SKIP LINKS CONTAINER
// ============================================================================

export const SkipLinksContainer: React.FC<SkipLinksContainerProps> = ({ children, style }) => {
  return (
    <View style={[styles.container, style]} accessible={false}>
      {children}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const GradientSkipLink: React.FC<Omit<SkipLinkProps, 'variant'>> = (props) => (
  <SkipLink {...props} variant="gradient" />
);

export const GlassSkipLink: React.FC<Omit<SkipLinkProps, 'variant'>> = (props) => (
  <SkipLink {...props} variant="glass" />
);

export const MinimalSkipLink: React.FC<Omit<SkipLinkProps, 'variant' | 'showIcon'>> = (props) => (
  <SkipLink {...props} variant="outline" showIcon={false} size="sm" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
  },
  skipLink: {
    position: 'absolute',
    top: spacing[4],
    alignSelf: 'center',
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  skipLinkBottom: {
    top: undefined,
    bottom: spacing[4],
  },
  gradientButton: {
    overflow: 'hidden',
  },
  glassButton: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  outlineButton: {
    borderWidth: 2,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    zIndex: 1,
  },
  skipLinkText: {
    fontFamily: typography.fontFamily.semiBold,
  },
  visuallyHidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: 'hidden',
    opacity: 0,
  },
});

export default SkipLink;
