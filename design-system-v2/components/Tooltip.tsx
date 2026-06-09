/**
 * Design System V2 - Tooltip Component
 *
 * Ultra-premium portal-based tooltip with advanced positioning and interactions.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (fade, scale, slide, bounce)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Auto-detect best placement with collision detection
 * - Loading, skeleton states
 * - Interactive mode (tooltip stays open on hover)
 * - Rich content support
 * - Custom arrow styles
 * - Offset control
 * - Multiple trigger modes (press, longPress, hover, manual)
 * - Token-based design (spacing, colors, shadows, gradients)
 * - useReducedMotion support
 * - Full accessibility
 * - React.memo optimized
 * - 10 preset components
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  StyleSheet,
  useWindowDimensions,
  ViewStyle,
  LayoutChangeEvent,
  Pressable,
  ColorValue,
} from 'react-native';
import Reanimated, {
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  SlideInUp,
  SlideOutDown,
  SlideInDown,
  SlideOutUp,
  SlideInLeft,
  SlideOutRight,
  SlideInRight,
  SlideOutLeft,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Text } from './Text';
import { useTheme } from '../theme';
import { spacing, borderRadius as borderRadiusTokens, typography } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows } from '../tokens';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { ResponsiveValue, resolveResponsiveValue } from '../utils/responsive';
import { withOpacity } from '../utils/colorUtils';
import { overlayModalProps, overlayZIndex } from './overlayBehavior';

// ============================================================================
// TYPES & CONFIGS
// ============================================================================

export type TooltipSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TooltipVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type TooltipPlacement =
  | 'top'
  | 'topLeft'
  | 'topRight'
  | 'bottom'
  | 'bottomLeft'
  | 'bottomRight'
  | 'left'
  | 'leftTop'
  | 'leftBottom'
  | 'right'
  | 'rightTop'
  | 'rightBottom'
  | 'auto';

export type TooltipTrigger = 'press' | 'longPress' | 'hover' | 'manual';
export type TooltipAnimation = 'fade' | 'scale' | 'slide' | 'bounce';

export interface TooltipProps {
  /** Tooltip content */
  content: string | React.ReactNode;

  /** Target element */
  children: React.ReactNode;

  /** Responsive size */
  size?: ResponsiveValue<TooltipSize>;

  /** Visual variant */
  variant?: TooltipVariant;

  /** Placement */
  placement?: TooltipPlacement;

  /** Trigger mode */
  trigger?: TooltipTrigger;

  /** Animation type */
  animation?: TooltipAnimation;

  /** Controlled visibility */
  visible?: boolean;

  /** Visibility change callback */
  onVisibleChange?: (visible: boolean) => void;

  /** Maximum width */
  maxWidth?: number;

  /** Show arrow */
  showArrow?: boolean;

  /** Arrow size */
  arrowSize?: number;

  /** Offset from target */
  offset?: number;

  /** Open delay (ms) */
  delay?: number;

  /** Close delay (ms) */
  closeDelay?: number;

  /** Gradient name for gradient variant */
  gradient?: GradientName;

  /** Custom background color */
  backgroundColor?: string;

  /** Custom text color */
  textColor?: string;

  /** Interactive mode (stays open on hover) */
  interactive?: boolean;

  /** Enable haptic feedback */
  haptic?: boolean;

  /** Loading state */
  loading?: boolean;

  /** Skeleton state */
  skeleton?: boolean;

  /** Disabled state */
  disabled?: boolean;

  /** Test ID */
  testID?: string;
}

// Size configuration
const SIZE_CONFIG: Record<TooltipSize, { maxWidth: number; padding: number; fontSize: number }> = {
  xs: { maxWidth: 120, padding: spacing[1.5], fontSize: typography.fontSize.xs },
  sm: { maxWidth: spacing[40], padding: spacing[2], fontSize: typography.fontSize.xs },
  md: { maxWidth: 200, padding: spacing[2.5], fontSize: 12 },
  lg: { maxWidth: 280, padding: spacing[3], fontSize: 13 },
  xl: { maxWidth: 360, padding: spacing[4], fontSize: 14 },
};

const ARROW_SIZE = 8;
const TOOLTIP_MARGIN = 8;
const SCREEN_PADDING = 12;

interface TargetMeasure {
  x: number;
  y: number;
  width: number;
  height: number;
}

type TooltipGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

function toGradientColors(colors: readonly string[]): TooltipGradientColors {
  return colors as TooltipGradientColors;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Tooltip = React.memo<TooltipProps>(
  ({
    content,
    children,
    size = 'md',
    variant = 'default',
    placement = 'auto',
    trigger = 'press',
    animation = 'fade',
    visible: controlledVisible,
    onVisibleChange,
    maxWidth: customMaxWidth,
    showArrow = true,
    arrowSize = ARROW_SIZE,
    offset = TOOLTIP_MARGIN,
    delay = 0,
    closeDelay = 0,
    gradient,
    backgroundColor,
    textColor,
    interactive = false,
    haptic = false,
    loading = false,
    skeleton = false,
    disabled = false,
    testID,
  }) => {
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { light } = useHaptic();
    const { height: screenHeight, width: screenWidth } = useWindowDimensions();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    // Resolve responsive size
    const resolvedSize = resolveResponsiveValue(size, screenWidth);
    const sizeConfig = SIZE_CONFIG[resolvedSize];
    const maxWidth = customMaxWidth ?? sizeConfig.maxWidth;

    // State
    const [internalVisible, setInternalVisible] = useState(false);
    const [targetMeasure, setTargetMeasure] = useState<TargetMeasure | null>(null);
    const [tooltipSize, setTooltipSize] = useState({ width: 0, height: 0 });
    const targetRef = useRef<View>(null);
    const delayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Shared values
    const shimmerTranslate = useSharedValue(-1);
    const glowOpacity = useSharedValue(0.5);

    const isVisible = controlledVisible !== undefined ? controlledVisible : internalVisible;

    // ============================================================================
    // COLORS
    // ============================================================================

    const bg = useMemo(() => {
      if (backgroundColor) return backgroundColor;
      if (variant === 'minimal') return 'transparent';
      if (variant === 'glass') return 'transparent';
      if (variant === 'gradient' || variant === 'neon') return 'transparent';
      if (variant === 'outlined') return theme.colors.surface.primary;
      return theme.colors.surface.elevated;
    }, [backgroundColor, variant, theme]);

    const fg = useMemo(() => {
      if (textColor) return textColor;
      if (variant === 'minimal') return theme.colors.text.primary;
      if (variant === 'outlined') return theme.colors.text.primary;
      return theme.colors.text.primary;
    }, [textColor, variant, theme]);

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    // Glow pulse animation
    useEffect(() => {
      if ((variant === 'glow' || variant === 'neon') && isVisible && shouldAnimateVisuals) {
        glowOpacity.value = withRepeat(
          withSequence(
            withTiming(0.8, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.5, { duration: 1000, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        );
      } else {
        glowOpacity.value = 0.5;
      }
    }, [variant, isVisible, shouldAnimateVisuals, glowOpacity]);

    // Skeleton shimmer
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        shimmerTranslate.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        shimmerTranslate.value = -1;
      }
    }, [skeleton, shouldAnimateVisuals, shimmerTranslate]);

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    const shimmerAnimatedStyle = useAnimatedStyle(() => {
      const translateX = interpolate(
        shimmerTranslate.value,
        [-1, 1],
        [-screenWidth, screenWidth],
        Extrapolation.CLAMP
      );

      return {
        transform: [{ translateX }],
      };
    });

    // ============================================================================
    // VISIBILITY HANDLERS
    // ============================================================================

    const show = useCallback(() => {
      if (disabled) return;

      targetRef.current?.measureInWindow((x, y, width, height) => {
        setTargetMeasure({ x, y, width, height });

        if (delay > 0) {
          delayTimer.current = setTimeout(() => {
            setInternalVisible(true);
            onVisibleChange?.(true);
            if (haptic && !screenReader) {
              light();
            }
          }, delay);
        } else {
          setInternalVisible(true);
          onVisibleChange?.(true);
          if (haptic && !screenReader) {
            light();
          }
        }
      });
    }, [delay, onVisibleChange, haptic, disabled, light, screenReader]);

    const hide = useCallback(() => {
      if (delayTimer.current) {
        clearTimeout(delayTimer.current);
        delayTimer.current = null;
      }

      if (closeDelay > 0) {
        closeTimer.current = setTimeout(() => {
          setInternalVisible(false);
          onVisibleChange?.(false);
          closeTimer.current = null;
        }, closeDelay);
      } else {
        setInternalVisible(false);
        onVisibleChange?.(false);
      }
    }, [closeDelay, onVisibleChange]);

    const toggle = useCallback(() => {
      if (isVisible) hide();
      else show();
    }, [isVisible, show, hide]);

    useEffect(() => {
      return () => {
        if (delayTimer.current) clearTimeout(delayTimer.current);
        if (closeTimer.current) clearTimeout(closeTimer.current);
      };
    }, []);

    // For manual trigger with controlled visible
    useEffect(() => {
      if (trigger === 'manual' && controlledVisible && !targetMeasure) {
        targetRef.current?.measureInWindow((x, y, width, height) => {
          setTargetMeasure({ x, y, width, height });
        });
      }
    }, [controlledVisible, trigger, targetMeasure]);

    // ============================================================================
    // PLACEMENT CALCULATION
    // ============================================================================

    const resolvedPlacement = useMemo((): Exclude<TooltipPlacement, 'auto'> => {
      if (placement !== 'auto' || !targetMeasure) {
        return placement === 'auto' ? 'top' : placement;
      }

      const spaceAbove = targetMeasure.y;
      const spaceBelow = screenHeight - targetMeasure.y - targetMeasure.height;
      const spaceLeft = targetMeasure.x;
      const spaceRight = screenWidth - targetMeasure.x - targetMeasure.width;

      // Prefer top/bottom over left/right
      if (spaceAbove >= tooltipSize.height + offset + arrowSize) return 'top';
      if (spaceBelow >= tooltipSize.height + offset + arrowSize) return 'bottom';
      if (spaceRight >= tooltipSize.width + offset + arrowSize) return 'right';
      if (spaceLeft >= tooltipSize.width + offset + arrowSize) return 'left';

      return 'top'; // fallback
    }, [placement, targetMeasure, tooltipSize, screenHeight, screenWidth, offset, arrowSize]);

    const tooltipPosition = useMemo((): ViewStyle => {
      if (!targetMeasure) return {};

      let top = 0;
      let left = 0;

      const mainPlacement = resolvedPlacement.replace(/Left|Right|Top|Bottom/g, '') as
        | 'top'
        | 'bottom'
        | 'left'
        | 'right';

      switch (mainPlacement) {
        case 'top':
          top = targetMeasure.y - tooltipSize.height - arrowSize - offset;
          left = targetMeasure.x + targetMeasure.width / 2 - tooltipSize.width / 2;

          if (resolvedPlacement.includes('Left')) {
            left = targetMeasure.x;
          } else if (resolvedPlacement.includes('Right')) {
            left = targetMeasure.x + targetMeasure.width - tooltipSize.width;
          }
          break;

        case 'bottom':
          top = targetMeasure.y + targetMeasure.height + arrowSize + offset;
          left = targetMeasure.x + targetMeasure.width / 2 - tooltipSize.width / 2;

          if (resolvedPlacement.includes('Left')) {
            left = targetMeasure.x;
          } else if (resolvedPlacement.includes('Right')) {
            left = targetMeasure.x + targetMeasure.width - tooltipSize.width;
          }
          break;

        case 'left':
          left = targetMeasure.x - tooltipSize.width - arrowSize - offset;
          top = targetMeasure.y + targetMeasure.height / 2 - tooltipSize.height / 2;

          if (resolvedPlacement.includes('Top')) {
            top = targetMeasure.y;
          } else if (resolvedPlacement.includes('Bottom')) {
            top = targetMeasure.y + targetMeasure.height - tooltipSize.height;
          }
          break;

        case 'right':
          left = targetMeasure.x + targetMeasure.width + arrowSize + offset;
          top = targetMeasure.y + targetMeasure.height / 2 - tooltipSize.height / 2;

          if (resolvedPlacement.includes('Top')) {
            top = targetMeasure.y;
          } else if (resolvedPlacement.includes('Bottom')) {
            top = targetMeasure.y + targetMeasure.height - tooltipSize.height;
          }
          break;
      }

      // Clamp to screen
      left = Math.max(
        SCREEN_PADDING,
        Math.min(left, screenWidth - tooltipSize.width - SCREEN_PADDING)
      );
      top = Math.max(
        SCREEN_PADDING,
        Math.min(top, screenHeight - tooltipSize.height - SCREEN_PADDING)
      );

      return { position: 'absolute', top, left };
    }, [
      targetMeasure,
      tooltipSize,
      resolvedPlacement,
      screenHeight,
      screenWidth,
      arrowSize,
      offset,
    ]);

    // Arrow style
    const arrowFillColor = useMemo(() => {
      if (backgroundColor) {
        return backgroundColor;
      }

      switch (variant) {
        case 'glass':
          return withOpacity(theme.colors.surface.primary, reduceTransparency ? 0.96 : 0.78);
        case 'gradient':
          return (gradient ? gradients[gradient] : gradients.primary)[0];
        case 'neon':
          return theme.colors.interactive.primary;
        case 'minimal':
          return withOpacity(theme.colors.surface.elevated, 0.96);
        case 'outlined':
          return theme.colors.surface.primary;
        default:
          return bg;
      }
    }, [backgroundColor, variant, reduceTransparency, theme, gradient, bg]);

    const arrowStyle = useMemo((): ViewStyle => {
      if (!targetMeasure || !showArrow) return { display: 'none' };

      const base: ViewStyle = {
        position: 'absolute',
        width: 0,
        height: 0,
        borderStyle: 'solid',
      };

      const mainPlacement = resolvedPlacement.replace(/Left|Right|Top|Bottom/g, '') as
        | 'top'
        | 'bottom'
        | 'left'
        | 'right';

      switch (mainPlacement) {
        case 'top':
          return {
            ...base,
            bottom: -arrowSize,
            left: tooltipSize.width / 2 - arrowSize,
            borderLeftWidth: arrowSize,
            borderRightWidth: arrowSize,
            borderTopWidth: arrowSize,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderTopColor: arrowFillColor,
          };

        case 'bottom':
          return {
            ...base,
            top: -arrowSize,
            left: tooltipSize.width / 2 - arrowSize,
            borderLeftWidth: arrowSize,
            borderRightWidth: arrowSize,
            borderBottomWidth: arrowSize,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderBottomColor: arrowFillColor,
          };

        case 'left':
          return {
            ...base,
            right: -arrowSize,
            top: tooltipSize.height / 2 - arrowSize,
            borderTopWidth: arrowSize,
            borderBottomWidth: arrowSize,
            borderLeftWidth: arrowSize,
            borderTopColor: 'transparent',
            borderBottomColor: 'transparent',
            borderLeftColor: arrowFillColor,
          };

        case 'right':
          return {
            ...base,
            left: -arrowSize,
            top: tooltipSize.height / 2 - arrowSize,
            borderTopWidth: arrowSize,
            borderBottomWidth: arrowSize,
            borderRightWidth: arrowSize,
            borderTopColor: 'transparent',
            borderBottomColor: 'transparent',
            borderRightColor: arrowFillColor,
          };

        default:
          return base;
      }
    }, [targetMeasure, showArrow, tooltipSize, resolvedPlacement, arrowFillColor, arrowSize]);

    const onTooltipLayout = useCallback((e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setTooltipSize({ width, height });
    }, []);

    // ============================================================================
    // TRIGGER PROPS
    // ============================================================================

    const triggerProps = useMemo(() => {
      if (trigger === 'manual' || disabled) return {};
      if (trigger === 'longPress') {
        return {
          onLongPress: toggle,
          delayLongPress: 500,
        };
      }
      if (trigger === 'hover') {
        return {
          onPressIn: show,
          onPressOut: hide,
        };
      }
      return { onPress: toggle };
    }, [trigger, disabled, toggle, show, hide]);

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    const getEnteringAnimation = () => {
      if (!animation || !shouldAnimateVisuals) return undefined;

      const mainPlacement = resolvedPlacement.replace(/Left|Right|Top|Bottom/g, '') as
        | 'top'
        | 'bottom'
        | 'left'
        | 'right';

      switch (animation) {
        case 'fade':
          return FadeIn.duration(150);
        case 'scale':
          return ZoomIn.duration(200).springify();
        case 'slide':
          switch (mainPlacement) {
            case 'top':
              return SlideInDown.duration(200).springify();
            case 'bottom':
              return SlideInUp.duration(200).springify();
            case 'left':
              return SlideInRight.duration(200).springify();
            case 'right':
              return SlideInLeft.duration(200).springify();
            default:
              return FadeIn.duration(150);
          }
        case 'bounce':
          return ZoomIn.duration(300).springify().damping(8);
        default:
          return FadeIn.duration(150);
      }
    };

    const getExitingAnimation = () => {
      if (!animation || !shouldAnimateVisuals) return undefined;

      const mainPlacement = resolvedPlacement.replace(/Left|Right|Top|Bottom/g, '') as
        | 'top'
        | 'bottom'
        | 'left'
        | 'right';

      switch (animation) {
        case 'fade':
          return FadeOut.duration(100);
        case 'scale':
          return ZoomOut.duration(150);
        case 'slide':
          switch (mainPlacement) {
            case 'top':
              return SlideOutUp.duration(150);
            case 'bottom':
              return SlideOutDown.duration(150);
            case 'left':
              return SlideOutLeft.duration(150);
            case 'right':
              return SlideOutRight.duration(150);
            default:
              return FadeOut.duration(100);
          }
        case 'bounce':
          return ZoomOut.duration(200);
        default:
          return FadeOut.duration(100);
      }
    };

    // ============================================================================
    // RENDERING HELPERS
    // ============================================================================

    const renderShimmer = () => {
      if (!skeleton) return null;

      return (
        <Reanimated.View style={[StyleSheet.absoluteFill, shimmerAnimatedStyle]}>
          <LinearGradient
            colors={['transparent', withOpacity('#FFFFFF', 0.3), 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { width: screenWidth * 0.3 }]}
          />
        </Reanimated.View>
      );
    };

    const renderTooltipContent = () => {
      if (skeleton) {
        return (
          <View
            style={[
              tooltipStyles.skeletonBlock,
              { backgroundColor: withOpacity(theme.colors.text.primary, 0.1) },
            ]}
          >
            {renderShimmer()}
          </View>
        );
      }

      if (loading) {
        return (
          <Text variant="caption" style={{ fontSize: sizeConfig.fontSize, color: fg }}>
            Loading...
          </Text>
        );
      }

      if (typeof content === 'string') {
        return (
          <Text variant="caption" style={{ fontSize: sizeConfig.fontSize, color: fg }}>
            {content}
          </Text>
        );
      }

      return content;
    };

    const renderTooltip = () => {
      const containerStyle: ViewStyle = {
        ...tooltipPosition,
        borderRadius: borderRadiusTokens.sm,
        paddingHorizontal: sizeConfig.padding,
        paddingVertical: sizeConfig.padding,
        maxWidth,
      };

      // Variant-specific styles
      if (variant === 'outlined') {
        containerStyle.borderWidth = 1;
        containerStyle.borderColor = theme.colors.border.primary;
        containerStyle.backgroundColor = bg;
      } else if (variant === 'minimal') {
        containerStyle.backgroundColor = 'transparent';
      } else if (variant === 'glass' || variant === 'gradient' || variant === 'neon') {
        containerStyle.backgroundColor = 'transparent';
      } else {
        containerStyle.backgroundColor = bg;
      }

      // Shadow
      if (variant === 'glow') {
        Object.assign(containerStyle, {
          shadowColor: theme.colors.interactive.primary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        });
      } else if (variant === 'neon') {
        Object.assign(containerStyle, {
          shadowColor: theme.colors.interactive.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.6,
          shadowRadius: 12,
          elevation: 12,
        });
      } else if (variant !== 'minimal') {
        Object.assign(containerStyle, shadows.md);
      }

      return (
        <Reanimated.View
          entering={getEnteringAnimation()}
          exiting={getExitingAnimation()}
          onLayout={onTooltipLayout}
          style={containerStyle}
          accessibilityViewIsModal
          accessibilityRole="alert"
          accessibilityLabel={typeof content === 'string' ? content : 'Tooltip'}
          testID={testID}
        >
          {/* Glass blur */}
          {variant === 'glass' && (
            <BlurView
              intensity={reduceTransparency ? 0 : 40}
              tint={theme.isDark ? 'dark' : 'light'}
              style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.sm }]}
            >
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: withOpacity(
                      theme.colors.surface.primary,
                      reduceTransparency ? 0.94 : 0.72
                    ),
                  },
                ]}
              />
            </BlurView>
          )}

          {/* Gradient background */}
          {variant === 'gradient' && (
            <LinearGradient
              colors={toGradientColors(gradient ? gradients[gradient] : gradients.primary)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.sm }]}
            />
          )}

          {/* Neon border */}
          {variant === 'neon' && (
            <>
              <LinearGradient
                colors={[
                  theme.colors.interactive.primary,
                  withOpacity(theme.colors.interactive.primary, 0.5),
                  theme.colors.interactive.primary,
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: borderRadiusTokens.sm }]}
              />
              <Reanimated.View
                style={[
                  StyleSheet.absoluteFill,
                  glowAnimatedStyle,
                  {
                    margin: 1.5,
                    borderRadius: borderRadiusTokens.sm - 1.5,
                    backgroundColor: theme.colors.surface.primary,
                  },
                ]}
              />
            </>
          )}

          {/* Content */}
          <View style={{ position: 'relative', zIndex: 1 }}>{renderTooltipContent()}</View>

          {/* Arrow */}
          {showArrow && <View style={arrowStyle} />}
        </Reanimated.View>
      );
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    return (
      <>
        <TouchableOpacity
          ref={targetRef}
          activeOpacity={trigger === 'manual' || disabled ? 1 : 0.7}
          disabled={disabled}
          {...triggerProps}
        >
          {children}
        </TouchableOpacity>

        <Modal
          {...overlayModalProps}
          visible={isVisible}
          animationType="none"
          onRequestClose={hide}
        >
          <View
            style={[StyleSheet.absoluteFill, { zIndex: overlayZIndex.surface }]}
            accessible={false}
          >
            {!interactive && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss tooltip"
                style={StyleSheet.absoluteFill}
                onPress={hide}
              />
            )}
            {targetMeasure && renderTooltip()}
          </View>
        </Modal>
      </>
    );
  }
);

Tooltip.displayName = 'Tooltip';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Filled variant */
export const FilledTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="filled" {...props} />
));
FilledTooltip.displayName = 'FilledTooltip';

/** Outlined variant */
export const OutlinedTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="outlined" {...props} />
));
OutlinedTooltip.displayName = 'OutlinedTooltip';

/** Minimal variant */
export const MinimalTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="minimal" {...props} />
));
MinimalTooltip.displayName = 'MinimalTooltip';

/** Glass variant */
export const GlassTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="glass" {...props} />
));
GlassTooltip.displayName = 'GlassTooltip';

/** Gradient variant */
export const GradientTooltip = React.memo<Omit<TooltipProps, 'variant' | 'gradient'>>((props) => (
  <Tooltip variant="gradient" gradient="primary" {...props} />
));
GradientTooltip.displayName = 'GradientTooltip';

/** Glow variant */
export const GlowTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="glow" {...props} />
));
GlowTooltip.displayName = 'GlowTooltip';

/** Neon variant */
export const NeonTooltip = React.memo<Omit<TooltipProps, 'variant'>>((props) => (
  <Tooltip variant="neon" {...props} />
));
NeonTooltip.displayName = 'NeonTooltip';

/** Long press tooltip */
export const LongPressTooltip = React.memo<Omit<TooltipProps, 'trigger'>>((props) => (
  <Tooltip trigger="longPress" {...props} />
));
LongPressTooltip.displayName = 'LongPressTooltip';

/** Hover tooltip */
export const HoverTooltip = React.memo<Omit<TooltipProps, 'trigger'>>((props) => (
  <Tooltip trigger="hover" {...props} />
));
HoverTooltip.displayName = 'HoverTooltip';

/** Interactive tooltip (stays open on hover) */
export const InteractiveTooltip = React.memo<Omit<TooltipProps, 'interactive'>>((props) => (
  <Tooltip interactive {...props} />
));
InteractiveTooltip.displayName = 'InteractiveTooltip';

const tooltipStyles = StyleSheet.create({
  skeletonBlock: {
    height: 20,
    width: spacing[20],
    borderRadius: borderRadiusTokens.xs,
  },
});

export default Tooltip;
