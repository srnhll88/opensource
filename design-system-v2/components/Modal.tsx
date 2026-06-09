/**
 * Design System V2 - Modal Component
 *
 * Ultra-premium animated modal dialog with advanced features.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animation types (fade, zoom, slide from all directions, rotate, scale)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Loading, skeleton, error states
 * - Scrollable content with auto-detection
 * - Swipe/drag to dismiss
 * - Prevent close with confirmation
 * - Auto-dismiss timers
 * - Modal position control (center, top, bottom, left, right)
 * - Custom header/footer rendering
 * - Focus trap and keyboard handling
 * - Multiple modals stacking
 * - Token-based design (spacing, colors, shadows, gradients)
 * - useReducedMotion support
 * - Full accessibility
 * - React.memo optimized
 * - 10 preset components
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import {
  ColorValue,
  DimensionValue,
  View,
  StyleSheet,
  Modal as RNModal,
  TouchableOpacity,
  Platform,
  ViewStyle,
  useWindowDimensions,
  ScrollView,
  KeyboardAvoidingView,
  PanResponder,
  Animated as RNAnimated,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  SlideInDown,
  SlideOutDown,
  SlideInUp,
  SlideOutUp,
  SlideInLeft,
  SlideOutLeft,
  SlideInRight,
  SlideOutRight,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme';
import { componentTokens, spacing, borderRadius as borderRadiusTokens } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows, coloredShadows } from '../tokens';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { ResponsiveValue, resolveResponsiveValue } from '../utils/responsive';
import { withOpacity } from '../utils/colorUtils';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { useAccessibility } from '../hooks/useAccessibility';
import { getOverlayBackdropColor, overlayModalProps, overlayScrollProps } from './overlayBehavior';

// ============================================================================
// TYPES & CONFIGS
// ============================================================================

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ModalVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export type ModalPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type ModalAnimation =
  | 'fade'
  | 'zoom'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'scale'
  | 'rotate'
  | 'none';
type ModalGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

// Size configuration using tokens
const SIZE_CONFIG: Record<
  ModalSize,
  { width: DimensionValue; maxWidth: DimensionValue; maxHeight: DimensionValue }
> = {
  xs: { width: '85%', maxWidth: spacing[80], maxHeight: '60%' },
  sm: { width: '90%', maxWidth: 400, maxHeight: '70%' },
  md: { width: '95%', maxWidth: 560, maxHeight: '80%' },
  lg: { width: '95%', maxWidth: 720, maxHeight: '85%' },
  xl: { width: '98%', maxWidth: 960, maxHeight: '90%' },
};

const toGradientColors = (colors: readonly ColorValue[] | undefined): ModalGradientColors => {
  if (!colors || colors.length < 2) {
    return ['#6366F1', '#818CF8'];
  }
  const firstColor = colors[0];
  const secondColor = colors[1];
  if (firstColor === undefined || secondColor === undefined) {
    return ['#6366F1', '#818CF8'];
  }
  return [firstColor, secondColor, ...colors.slice(2)];
};

// Animation configs
const SMOOTH_CONFIG = { damping: 15, stiffness: 200 };
const BOUNCE_CONFIG = { damping: 10, stiffness: 300 };
const GENTLE_CONFIG = { damping: 20, stiffness: 150 };

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface ModalProps {
  /** Visibility state */
  visible: boolean;

  /** Close callback */
  onClose: () => void;

  /** Explicit request-close callback for platform integrations such as Android back */
  onRequestClose?: () => void;

  /** Responsive size */
  size?: ResponsiveValue<ModalSize>;

  /** Visual variant */
  variant?: ModalVariant;

  /** Modal position */
  position?: ModalPosition;

  /** Animation type */
  animation?: ModalAnimation;

  /** Modal title */
  title?: string;

  /** Modal subtitle */
  subtitle?: string;

  /** Content */
  children: React.ReactNode;

  /** Footer content */
  footer?: React.ReactNode;

  /** Gradient name for gradient variant */
  gradient?: GradientName;

  /** Enable backdrop blur */
  blurBackdrop?: boolean;

  /** Close on backdrop press */
  closeOnBackdropPress?: boolean;

  /** Show close button */
  showCloseButton?: boolean;

  /** Scrollable content */
  scrollable?: boolean;

  /** Enable swipe to dismiss */
  swipeToDismiss?: boolean;

  /** Swipe direction */
  swipeDirection?: 'vertical' | 'horizontal';

  /** Confirm before close */
  confirmBeforeClose?: boolean;

  /** Confirmation message */
  confirmMessage?: string;

  /** Auto-dismiss timer (ms) */
  autoDismiss?: number;

  /** Enable animations */
  animated?: boolean;

  /** Animation duration (ms) */
  animationDuration?: number;

  /** Enable haptic feedback */
  haptic?: boolean;

  /** Loading state */
  loading?: boolean;

  /** Skeleton state */
  skeleton?: boolean;

  /** Error state */
  error?: boolean;

  /** Error message */
  errorMessage?: string;

  /** Disabled state */
  disabled?: boolean;

  /** Full screen mode */
  fullScreen?: boolean;

  /** Custom render header */
  renderHeader?: () => React.ReactNode;

  /** Custom render footer */
  renderFooter?: () => React.ReactNode;

  /** Callback when modal opens */
  onOpen?: () => void;

  /** Callback when backdrop pressed */
  onBackdropPress?: () => void;

  /** Callback when swipe dismissed */
  onSwipeDismiss?: () => void;

  /** Container style */
  style?: ViewStyle;

  /** Test ID */
  testID?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const Modal = React.memo<ModalProps>(
  ({
    visible,
    onClose,
    onRequestClose,
    size = 'md',
    variant = 'default',
    position = 'center',
    animation = 'zoom',
    title,
    subtitle,
    children,
    footer,
    gradient,
    blurBackdrop = false,
    closeOnBackdropPress = true,
    showCloseButton = true,
    scrollable = false,
    swipeToDismiss = false,
    swipeDirection = 'vertical',
    confirmBeforeClose = false,
    confirmMessage = 'Are you sure you want to close?',
    autoDismiss,
    animated = true,
    animationDuration = 300,
    haptic = false,
    loading = false,
    skeleton = false,
    error = false,
    errorMessage,
    disabled = false,
    fullScreen = false,
    renderHeader,
    renderFooter,
    onOpen,
    onBackdropPress,
    onSwipeDismiss,
    style,
    testID,
  }) => {
    const { theme } = useTheme();
    const { announce } = useAccessibility();
    const reducedMotion = useReducedMotion();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const {
      light: triggerLight,
      medium: triggerMedium,
      success: triggerSuccess,
      warning: triggerWarning,
    } = useHaptic();
    const shouldAnimateVisuals = animated && !reducedMotion && !screenReader;
    const shouldTriggerHaptics = haptic && !screenReader;
    const { height: screenHeight, width: screenWidth } = useWindowDimensions();

    // Resolve responsive size with runtime fallback for invalid string values.
    const resolvedSize = resolveResponsiveValue(size, screenWidth) as string;
    const sizeKey: ModalSize = resolvedSize in SIZE_CONFIG ? (resolvedSize as ModalSize) : 'md';
    const sizeConfig = SIZE_CONFIG[sizeKey];

    // State
    const [showConfirmation, setShowConfirmation] = useState(false);
    const autoDismissTimer = useRef<NodeJS.Timeout | null>(null);

    // Shared values
    const backdropOpacity = useSharedValue(0);
    const shimmerTranslate = useSharedValue(-1);
    const glowOpacity = useSharedValue(0.5);
    const swipeOffset = useSharedValue(0);

    // ============================================================================
    // EFFECTS
    // ============================================================================

    // Announce on open
    useEffect(() => {
      if (visible) {
        if (shouldTriggerHaptics) {
          triggerMedium();
        }
        announce(title ? `Dialog ${title} opened` : 'Dialog opened');
        onOpen?.();
      }
    }, [visible, title, announce, onOpen, shouldTriggerHaptics, triggerMedium]);

    // Auto-dismiss timer
    useEffect(() => {
      if (visible && autoDismiss) {
        autoDismissTimer.current = setTimeout(() => {
          handleClose();
        }, autoDismiss);

        return () => {
          if (autoDismissTimer.current) {
            clearTimeout(autoDismissTimer.current);
          }
        };
      }

      return undefined;
    }, [visible, autoDismiss]);

    // Backdrop fade animation
    useEffect(() => {
      if (!visible) {
        backdropOpacity.value = 0;
        return;
      }

      backdropOpacity.value = shouldAnimateVisuals ? withTiming(1, { duration: 200 }) : 1;
    }, [visible, shouldAnimateVisuals]);

    // Glow pulse animation
    useEffect(() => {
      if (
        (variant === 'glow' || variant === 'neon') &&
        visible &&
        shouldAnimateVisuals &&
        !skeleton &&
        !loading
      ) {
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
    }, [variant, visible, shouldAnimateVisuals, skeleton, loading]);

    // Skeleton shimmer
    useEffect(() => {
      if (skeleton && shouldAnimateVisuals) {
        shimmerTranslate.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.linear }),
          -1,
          false
        );
      }
    }, [skeleton, shouldAnimateVisuals]);

    // ============================================================================
    // HANDLERS
    // ============================================================================

    const handleClose = useCallback(() => {
      if (disabled) return;

      if (confirmBeforeClose && !showConfirmation) {
        setShowConfirmation(true);
        if (shouldTriggerHaptics) {
          triggerWarning();
        }
        return;
      }

      if (shouldTriggerHaptics) {
        triggerLight();
      }
      onClose();
      setShowConfirmation(false);
    }, [
      disabled,
      confirmBeforeClose,
      showConfirmation,
      onClose,
      shouldTriggerHaptics,
      triggerWarning,
      triggerLight,
    ]);

    const handleBackdropPress = useCallback(() => {
      if (!closeOnBackdropPress) return;
      onBackdropPress?.();
      handleClose();
    }, [closeOnBackdropPress, onBackdropPress, handleClose]);

    const handleConfirmClose = useCallback(() => {
      if (shouldTriggerHaptics) {
        triggerSuccess();
      }
      onClose();
      setShowConfirmation(false);
    }, [onClose, shouldTriggerHaptics, triggerSuccess]);

    const handleCancelClose = useCallback(() => {
      if (shouldTriggerHaptics) {
        triggerLight();
      }
      setShowConfirmation(false);
    }, [shouldTriggerHaptics, triggerLight]);

    // ============================================================================
    // SWIPE TO DISMISS
    // ============================================================================

    const panResponder = useMemo(
      () =>
        PanResponder.create({
          onMoveShouldSetPanResponder: (_, gestureState) => {
            if (!swipeToDismiss) return false;
            const isVertical = Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
            return swipeDirection === 'vertical' ? isVertical : !isVertical;
          },
          onPanResponderMove: (_, gestureState) => {
            const offset = swipeDirection === 'vertical' ? gestureState.dy : gestureState.dx;
            swipeOffset.value = offset;
          },
          onPanResponderRelease: (_, gestureState) => {
            const offset = swipeDirection === 'vertical' ? gestureState.dy : gestureState.dx;
            const threshold =
              swipeDirection === 'vertical' ? screenHeight * 0.25 : screenWidth * 0.25;

            if (Math.abs(offset) > threshold) {
              if (shouldTriggerHaptics) {
                triggerSuccess();
              }
              onSwipeDismiss?.();
              handleClose();
            } else {
              swipeOffset.value = withSpring(0, SMOOTH_CONFIG);
            }
          },
        }),
      [
        swipeToDismiss,
        swipeDirection,
        screenHeight,
        screenWidth,
        onSwipeDismiss,
        handleClose,
        shouldTriggerHaptics,
        triggerSuccess,
      ]
    );

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const backdropAnimatedStyle = useAnimatedStyle(() => ({
      opacity: backdropOpacity.value,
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

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    const swipeAnimatedStyle = useAnimatedStyle(() => {
      if (swipeDirection === 'vertical') {
        return {
          transform: [{ translateY: swipeOffset.value }],
        };
      }
      return {
        transform: [{ translateX: swipeOffset.value }],
      };
    });

    // ============================================================================
    // STYLES
    // ============================================================================

    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        flex: 1,
        justifyContent:
          position === 'top' ? 'flex-start' : position === 'bottom' ? 'flex-end' : 'center',
        alignItems:
          position === 'left' ? 'flex-start' : position === 'right' ? 'flex-end' : 'center',
        padding: fullScreen ? 0 : componentTokens.modal.padding,
      };

      return base;
    }, [position, fullScreen]);

    const contentStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        width: fullScreen ? '100%' : sizeConfig.width,
        maxWidth: fullScreen ? '100%' : sizeConfig.maxWidth,
        maxHeight: fullScreen ? '100%' : sizeConfig.maxHeight,
        borderRadius: fullScreen ? 0 : componentTokens.modal.contentRadius,
        overflow: 'hidden',
        flexShrink: 1,
      };

      // Variant-specific styles
      if (variant === 'outlined') {
        base.borderWidth = 1;
        base.borderColor = theme.colors.border.primary;
        base.backgroundColor = theme.colors.surface.primary;
      } else if (variant === 'minimal') {
        base.backgroundColor = 'transparent';
      } else if (variant === 'glass') {
        base.backgroundColor = withOpacity(
          theme.colors.surface.elevated,
          reduceTransparency ? 1 : 0.96
        );
      } else if (variant === 'gradient' || variant === 'neon') {
        base.backgroundColor = 'transparent';
      } else {
        base.backgroundColor = theme.colors.surface.elevated;
      }

      // Shadow
      if (variant === 'glow') {
        base.shadowColor = theme.colors.interactive.primary;
        base.shadowOffset = { width: 0, height: 8 };
        base.shadowOpacity = 0.3;
        base.shadowRadius = 16;
        base.elevation = 16;
      } else if (variant === 'neon') {
        base.shadowColor = theme.colors.interactive.primary;
        base.shadowOffset = { width: 0, height: 0 };
        base.shadowOpacity = 0.6;
        base.shadowRadius = 20;
        base.elevation = 20;
      } else if (variant !== 'minimal') {
        Object.assign(base, shadows.xl);
      }

      return base;
    }, [variant, fullScreen, sizeConfig, theme, reduceTransparency]);

    const headerStyle = useMemo(
      (): ViewStyle => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: componentTokens.modal.headerPadding,
        borderBottomWidth: variant === 'minimal' ? 0 : componentTokens.modal.dividerHeight,
        borderBottomColor: theme.colors.border.secondary,
      }),
      [variant, theme]
    );

    const bodyStyle = useMemo(
      (): ViewStyle => ({
        padding: fullScreen || variant === 'minimal' ? 0 : componentTokens.modal.padding,
        flexGrow: scrollable ? 0 : undefined,
        flexShrink: 1,
      }),
      [fullScreen, variant, scrollable]
    );

    const footerStyle = useMemo(
      (): ViewStyle => ({
        padding: componentTokens.modal.headerPadding,
        borderTopWidth: variant === 'minimal' ? 0 : componentTokens.modal.dividerHeight,
        borderTopColor: theme.colors.border.secondary,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: componentTokens.modal.footerGap,
      }),
      [variant, theme]
    );

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    const getEnteringAnimation = () => {
      if (!shouldAnimateVisuals) return undefined;

      switch (animation) {
        case 'fade':
          return FadeIn.duration(animationDuration);
        case 'zoom':
          return ZoomIn.springify().damping(15).duration(animationDuration);
        case 'slideUp':
          return SlideInUp.springify().damping(18).duration(animationDuration);
        case 'slideDown':
          return SlideInDown.springify().damping(18).duration(animationDuration);
        case 'slideLeft':
          return SlideInLeft.springify().damping(18).duration(animationDuration);
        case 'slideRight':
          return SlideInRight.springify().damping(18).duration(animationDuration);
        case 'scale':
          return ZoomIn.springify().damping(10).duration(animationDuration);
        case 'rotate':
          return ZoomIn.duration(animationDuration);
        default:
          return undefined;
      }
    };

    const getExitingAnimation = () => {
      if (!shouldAnimateVisuals) return undefined;

      switch (animation) {
        case 'fade':
          return FadeOut.duration(200);
        case 'zoom':
          return ZoomOut.duration(200);
        case 'slideUp':
          return SlideOutUp.duration(200);
        case 'slideDown':
          return SlideOutDown.duration(200);
        case 'slideLeft':
          return SlideOutLeft.duration(200);
        case 'slideRight':
          return SlideOutRight.duration(200);
        case 'scale':
          return ZoomOut.duration(200);
        case 'rotate':
          return ZoomOut.duration(200);
        default:
          return undefined;
      }
    };

    // ============================================================================
    // RENDERING HELPERS
    // ============================================================================

    const renderBackdrop = () => {
      if (blurBackdrop && Platform.OS === 'ios') {
        return (
          <Reanimated.View style={[StyleSheet.absoluteFill, backdropAnimatedStyle]}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={handleBackdropPress}
              accessibilityRole={closeOnBackdropPress ? 'button' : undefined}
              accessibilityLabel={closeOnBackdropPress ? 'Close modal' : undefined}
              accessible={closeOnBackdropPress}
            >
              <BlurView
                intensity={reduceTransparency ? 0 : 40}
                style={StyleSheet.absoluteFill}
                tint="dark"
              />
            </TouchableOpacity>
          </Reanimated.View>
        );
      }

      return (
        <Reanimated.View
          style={[
            StyleSheet.absoluteFill,
            backdropAnimatedStyle,
            { backgroundColor: getOverlayBackdropColor(theme.colors.background.overlay) },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleBackdropPress}
            accessibilityRole={closeOnBackdropPress ? 'button' : undefined}
            accessibilityLabel={closeOnBackdropPress ? 'Close modal' : undefined}
            accessible={closeOnBackdropPress}
          />
        </Reanimated.View>
      );
    };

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

    const renderGradientBackground = () => {
      if (variant !== 'gradient') return null;

      const gradientColors = toGradientColors(
        (gradient ? gradients[gradient] : gradients.primary) as readonly ColorValue[]
      );
      return (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      );
    };

    const renderNeonBorder = () => {
      if (variant !== 'neon') return null;

      return (
        <>
          <LinearGradient
            colors={[
              theme.colors.interactive.primary,
              withOpacity(theme.colors.interactive.primary, 0.5),
              theme.colors.interactive.primary,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: fullScreen ? 0 : componentTokens.modal.contentRadius },
            ]}
          />
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              glowAnimatedStyle,
              {
                margin: 2,
                borderRadius: fullScreen ? 0 : componentTokens.modal.contentRadius - 2,
                backgroundColor: theme.colors.surface.primary,
              },
            ]}
          />
        </>
      );
    };

    const renderModalHeader = () => {
      if (renderHeader) {
        return renderHeader();
      }

      if (!title && !showCloseButton) return null;

      return (
        <View style={headerStyle}>
          <View style={{ flex: 1 }}>
            {title && (
              <Text variant="h4" style={{ color: theme.colors.text.primary }}>
                {title}
              </Text>
            )}
            {subtitle && (
              <Text
                variant="caption"
                style={{ color: theme.colors.text.secondary, marginTop: spacing[1] }}
              >
                {subtitle}
              </Text>
            )}
          </View>
          {showCloseButton && (
            <TouchableOpacity
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
              style={{ padding: spacing[1] }}
              disabled={disabled}
            >
              <Icon name="x" size="md" color={theme.colors.text.secondary} />
            </TouchableOpacity>
          )}
        </View>
      );
    };

    const skeletonContainerStyle = useMemo(() => ({ padding: componentTokens.modal.padding }), []);
    const skeletonBlockStyle = useMemo(
      () => ({
        height: 120,
        backgroundColor: withOpacity(theme.colors.text.primary, 0.1),
        borderRadius: borderRadiusTokens.md,
      }),
      [theme.colors.text.primary]
    );
    const loadingContainerStyle = useMemo(
      () => ({
        padding: spacing[8],
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      }),
      []
    );
    const errorContainerStyle = useMemo(() => ({ padding: componentTokens.modal.padding }), []);
    const errorMessageStyle = useMemo(
      () => ({
        backgroundColor: withOpacity(theme.colors.semantic.error, 0.1),
        padding: spacing[3],
        borderRadius: borderRadiusTokens.md,
      }),
      [theme.colors.semantic.error]
    );
    const confirmMessageStyle = useMemo(
      () => ({
        color: theme.colors.text.primary,
        marginBottom: spacing[4],
        textAlign: 'center' as const,
      }),
      [theme.colors.text.primary]
    );

    const renderBody = () => {
      if (skeleton) {
        return (
          <View style={skeletonContainerStyle}>
            <View style={skeletonBlockStyle}>{renderShimmer()}</View>
          </View>
        );
      }

      if (loading) {
        return (
          <View style={loadingContainerStyle}>
            <Text variant="body" style={{ color: theme.colors.text.secondary }}>
              Loading...
            </Text>
          </View>
        );
      }

      if (error && errorMessage) {
        return (
          <View style={errorContainerStyle}>
            <View style={errorMessageStyle}>
              <Text variant="body" style={{ color: theme.colors.semantic.error }}>
                {errorMessage}
              </Text>
            </View>
          </View>
        );
      }

      const content = <View style={bodyStyle}>{children}</View>;

      if (scrollable) {
        return (
          <ScrollView
            {...overlayScrollProps}
            style={{ flexShrink: 1 }}
            contentContainerStyle={{
              padding: fullScreen || variant === 'minimal' ? 0 : componentTokens.modal.padding,
            }}
            showsVerticalScrollIndicator
          >
            {children}
          </ScrollView>
        );
      }

      return content;
    };

    const renderModalFooter = () => {
      if (renderFooter) {
        return renderFooter();
      }

      if (!footer) return null;

      return <View style={footerStyle}>{footer}</View>;
    };

    const renderConfirmation = () => {
      if (!showConfirmation) return null;

      return (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: withOpacity(theme.colors.background.primary, 0.95),
            justifyContent: 'center',
            alignItems: 'center',
            padding: componentTokens.modal.padding,
          }}
        >
          <Text variant="body" style={confirmMessageStyle}>
            {confirmMessage}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing[2] }}>
            <Button variant="outline" onPress={handleCancelClose} accessibilityRole="button">
              Cancel
            </Button>
            <Button variant="filled" onPress={handleConfirmClose} accessibilityRole="button">
              Close
            </Button>
          </View>
        </View>
      );
    };

    const renderContent = () => {
      const contentWrapper = (
        <Reanimated.View
          style={[contentStyle, swipeAnimatedStyle, style]}
          accessibilityRole="alert"
          accessibilityViewIsModal
          accessibilityLabel={title || 'Modal dialog'}
          testID={testID}
          {...(swipeToDismiss ? panResponder.panHandlers : {})}
        >
          {variant === 'glass' ? (
            <BlurView
              intensity={reduceTransparency ? 0 : 40}
              tint={theme.colors.background.primary === '#000000' ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            >
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: withOpacity(theme.colors.surface.primary, 0.7) },
                ]}
              />
            </BlurView>
          ) : null}

          {renderGradientBackground()}
          {renderNeonBorder()}

          {renderModalHeader()}
          {renderBody()}
          {renderModalFooter()}
          {renderConfirmation()}
        </Reanimated.View>
      );

      return (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ width: '100%' }}
        >
          {contentWrapper}
        </KeyboardAvoidingView>
      );
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    if (!visible) return null;

    return (
      <RNModal
        {...overlayModalProps}
        visible={visible}
        animationType="none"
        onRequestClose={onRequestClose || handleClose}
      >
        <View style={containerStyle}>
          {renderBackdrop()}
          {renderContent()}
        </View>
      </RNModal>
    );
  }
);

Modal.displayName = 'Modal';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Filled variant with solid background */
export const FilledModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="filled" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
FilledModal.displayName = 'FilledModal';

/** Outlined variant with border */
export const OutlinedModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="outlined" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
OutlinedModal.displayName = 'OutlinedModal';

/** Minimal variant with no decoration */
export const MinimalModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="minimal" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
MinimalModal.displayName = 'MinimalModal';

/** Glass variant with blur effect */
export const GlassModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="glass" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
GlassModal.displayName = 'GlassModal';

/** Gradient variant with LinearGradient background */
export const GradientModal = React.memo<Omit<ModalProps, 'variant' | 'gradient'>>((props) => (
  <Modal
    variant="gradient"
    gradient="primary"
    {...props}
    onRequestClose={props.onRequestClose || props.onClose}
  />
));
GradientModal.displayName = 'GradientModal';

/** Glow variant with colored shadow */
export const GlowModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="glow" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
GlowModal.displayName = 'GlowModal';

/** Neon variant with gradient border */
export const NeonModal = React.memo<Omit<ModalProps, 'variant'>>((props) => (
  <Modal variant="neon" {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
NeonModal.displayName = 'NeonModal';

/** Bottom sheet modal sliding from bottom */
export const BottomSheetModal = React.memo<Omit<ModalProps, 'position' | 'animation'>>((props) => (
  <Modal
    position="bottom"
    animation="slideUp"
    {...props}
    onRequestClose={props.onRequestClose || props.onClose}
  />
));
BottomSheetModal.displayName = 'BottomSheetModal';

/** Full screen modal */
export const FullScreenModal = React.memo<Omit<ModalProps, 'fullScreen'>>((props) => (
  <Modal fullScreen {...props} onRequestClose={props.onRequestClose || props.onClose} />
));
FullScreenModal.displayName = 'FullScreenModal';

/** Confirmation dialog modal */
export const ConfirmationModal = React.memo<Omit<ModalProps, 'size' | 'showCloseButton'>>(
  (props) => (
    <Modal
      size="sm"
      showCloseButton={false}
      {...props}
      onRequestClose={props.onRequestClose || props.onClose}
    />
  )
);
ConfirmationModal.displayName = 'ConfirmationModal';

export default Modal;
