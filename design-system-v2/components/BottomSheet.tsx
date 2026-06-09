/**
 * Design System V2 - BottomSheet Component
 *
 * Ultra-premium draggable bottom sheet with advanced gesture controls.
 *
 * Features:
 * - 5 responsive sizes (xs, sm, md, lg, xl) with ResponsiveValue support
 * - 8 variants (default, filled, outlined, minimal, glass, gradient, glow, neon)
 * - 18+ animations (entrance, exit, snap, bounce, shimmer)
 * - Shared haptic runtime with accessibility-aware feedback
 * - Multiple snap points (detents) with smooth transitions
 * - Loading, skeleton, error states
 * - Swipe velocity detection
 * - Over-drag resistance
 * - Header and footer sections
 * - Custom handle rendering
 * - Modal mode vs persistent mode
 * - Backdrop blur support
 * - Token-based design (spacing, colors, shadows, gradients)
 * - useReducedMotion support
 * - Full accessibility
 * - React.memo optimized
 * - 10 preset components
 *
 * @version 16.0.0 - Ultra-Premium Edition
 * @updated 2026-02-14
 */

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useMemo,
  useState,
} from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  TouchableWithoutFeedback,
  ViewStyle,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  runOnJS,
  interpolate,
  Extrapolate,
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme';
import { spacing, borderRadius as borderRadiusTokens, containerSizes } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { shadows } from '../tokens';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { ResponsiveValue, resolveResponsiveValue } from '../utils/responsive';
import { withOpacity } from '../utils/colorUtils';
import { Text } from './Text';
import { Icon } from './Icon';
import { getOverlayBackdropColor, overlayScrollProps, overlayZIndex } from './overlayBehavior';

// ============================================================================
// TYPES & CONFIGS
// ============================================================================

export type BottomSheetSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type BottomSheetVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

// Size configuration using tokens (snap points as % of screen height)
const SIZE_CONFIG: Record<BottomSheetSize, { snapPoints: number[] }> = {
  xs: { snapPoints: [0.25, 0.4] }, // 25%, 40%
  sm: { snapPoints: [0.35, 0.5] }, // 35%, 50%
  md: { snapPoints: [0.5, 0.75] }, // 50%, 75%
  lg: { snapPoints: [0.65, 0.85] }, // 65%, 85%
  xl: { snapPoints: [0.75, 0.95] }, // 75%, 95%
};

// Animation configs
const SMOOTH_CONFIG = { damping: 15, stiffness: 200 };
const BOUNCE_CONFIG = { damping: 10, stiffness: 300 };
const GENTLE_CONFIG = { damping: 20, stiffness: 150 };
const SHEET_CONFIG = { damping: 50, stiffness: 400 };

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface BottomSheetProps {
  /** Content */
  children?: React.ReactNode;

  /** Visibility state */
  visible?: boolean;
  isVisible?: boolean; // Legacy alias

  /** Responsive size */
  size?: ResponsiveValue<BottomSheetSize>;

  /** Visual variant */
  variant?: BottomSheetVariant;

  /** Custom snap points (0-1 as % of screen height) */
  snapPoints?: number[];

  /** Initial snap point index */
  initialSnapIndex?: number;

  /** Enable backdrop blur */
  blurBackdrop?: boolean;

  /** Close on backdrop press */
  closeOnBackdropPress?: boolean;

  /** Enable swipe to dismiss */
  enablePanDownToClose?: boolean;

  /** Show drag handle */
  showHandle?: boolean;

  /** Sheet title */
  title?: string;

  /** Sheet subtitle */
  subtitle?: string;

  /** Header content */
  header?: React.ReactNode;

  /** Footer content */
  footer?: React.ReactNode;

  /** Gradient name for gradient variant */
  gradient?: GradientName;

  /** Enable keyboard avoidance */
  keyboardAvoiding?: boolean;

  /** Keyboard offset */
  keyboardVerticalOffset?: number;

  /** Enable scrolling */
  scrollable?: boolean;

  /** Modal mode (dismisses on close vs persistent) */
  modalMode?: boolean;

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

  /** Custom render handle */
  renderHandle?: () => React.ReactNode;

  /** Custom render header */
  renderHeader?: () => React.ReactNode;

  /** Custom render footer */
  renderFooter?: () => React.ReactNode;

  /** Custom render backdrop */
  renderBackdrop?: () => React.ReactNode;

  /** Callback on close */
  onClose?: () => void;

  /** Callback on snap point change */
  onSnapPointChange?: (index: number) => void;

  /** Callback when fully opened */
  onOpen?: () => void;

  /** Content container style */
  contentContainerStyle?: ViewStyle;

  /** Test ID */
  testID?: string;
}

export interface BottomSheetRef {
  /** Scroll to specific snap point */
  scrollTo: (destination: number) => void;

  /** Snap to index */
  snapToIndex: (index: number) => void;

  /** Check if sheet is active */
  isActive: () => boolean;

  /** Close the sheet */
  close: () => void;

  /** Expand to maximum */
  expand: () => void;

  /** Collapse to minimum */
  collapse: () => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const BottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>(
  (
    {
      children,
      visible: visibleProp,
      isVisible,
      size = 'md',
      variant = 'default',
      snapPoints: customSnapPoints,
      initialSnapIndex = 0,
      blurBackdrop = false,
      closeOnBackdropPress = true,
      enablePanDownToClose = true,
      showHandle = true,
      title,
      subtitle,
      header,
      footer,
      gradient,
      keyboardAvoiding = true,
      keyboardVerticalOffset,
      scrollable = false,
      modalMode = true,
      animated = true,
      animationDuration = 300,
      haptic = false,
      loading = false,
      skeleton = false,
      error = false,
      errorMessage,
      disabled = false,
      renderHandle,
      renderHeader,
      renderFooter,
      renderBackdrop,
      onClose,
      onSnapPointChange,
      onOpen,
      contentContainerStyle,
      testID,
    },
    ref
  ) => {
    const visible = visibleProp ?? isVisible ?? false;
    const { theme } = useTheme();
    const reducedMotion = useReducedMotion();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { light: triggerLight, medium: triggerMedium, selection: triggerSelection } = useHaptic();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;
    const shouldTriggerHaptics = haptic && !screenReader;
    const insets = useSafeAreaInsets();
    const { height: screenHeight, width: screenWidth } = useWindowDimensions();

    // Resolve responsive size
    const resolvedSize = resolveResponsiveValue(size, screenWidth);
    const sizeConfig = SIZE_CONFIG[resolvedSize];

    // Use custom snap points or size-based defaults
    const snapPointsArray = customSnapPoints || sizeConfig.snapPoints;
    const snapPointsPx = useMemo(
      () => snapPointsArray.map((p) => screenHeight * (1 - p)),
      [snapPointsArray, screenHeight]
    );

    // State
    const [currentSnapIndex, setCurrentSnapIndex] = useState(initialSnapIndex);

    // Shared values
    const translateY = useSharedValue(screenHeight);
    const active = useSharedValue(false);
    const context = useSharedValue({ y: 0 });
    const backdropOpacity = useSharedValue(0);
    const shimmerTranslate = useSharedValue(-1);
    const glowOpacity = useSharedValue(0.5);
    const handleBounce = useSharedValue(0);
    const snapPointsPxSV = useSharedValue<number[]>(snapPointsPx);
    const currentSnapIndexSV = useSharedValue(initialSnapIndex);

    // ============================================================================
    // HELPERS
    // ============================================================================

    const getSnapPointPosition = useCallback(
      (index: number) => {
        if (index < 0 || index >= snapPointsArray.length) {
          return screenHeight;
        }
        return screenHeight * (1 - (snapPointsArray[index] ?? 0));
      },
      [snapPointsArray, screenHeight]
    );

    // ============================================================================
    // REF METHODS
    // ============================================================================

    const scrollTo = useCallback(
      (destination: number) => {
        'worklet';
        active.value = destination !== screenHeight;
        if (shouldAnimateVisuals) {
          translateY.value = withSpring(destination, SHEET_CONFIG);
        } else {
          translateY.value = destination;
        }
      },
      [screenHeight, active, translateY, shouldAnimateVisuals]
    );

    const snapToIndex = useCallback(
      (index: number) => {
        if (index < 0 || index >= snapPointsArray.length) return;

        const position = getSnapPointPosition(index);
        scrollTo(position);
        currentSnapIndexSV.value = index;
        setCurrentSnapIndex(index);
        onSnapPointChange?.(index);

        if (shouldTriggerHaptics) {
          triggerLight();
        }
      },
      [
        snapPointsArray,
        getSnapPointPosition,
        scrollTo,
        onSnapPointChange,
        currentSnapIndexSV,
        shouldTriggerHaptics,
        triggerLight,
      ]
    );

    const close = useCallback(() => {
      scrollTo(screenHeight);
      active.value = false;
      if (onClose) {
        setTimeout(() => onClose(), 200);
      }
      if (shouldTriggerHaptics) {
        triggerLight();
      }
    }, [scrollTo, screenHeight, active, onClose, shouldTriggerHaptics, triggerLight]);

    const expand = useCallback(() => {
      snapToIndex(snapPointsArray.length - 1);
    }, [snapToIndex, snapPointsArray]);

    const collapse = useCallback(() => {
      snapToIndex(0);
    }, [snapToIndex]);

    useImperativeHandle(
      ref,
      () => ({
        scrollTo,
        snapToIndex,
        isActive: () => active.value,
        close,
        expand,
        collapse,
      }),
      [scrollTo, snapToIndex, active, close, expand, collapse]
    );

    // ============================================================================
    // EFFECTS
    // ============================================================================

    // Handle visibility
    useEffect(() => {
      if (visible) {
        snapToIndex(initialSnapIndex);
        if (shouldTriggerHaptics) {
          triggerMedium();
        }
        onOpen?.();
      } else {
        scrollTo(screenHeight);
        active.value = false;
      }
    }, [
      visible,
      initialSnapIndex,
      snapToIndex,
      onOpen,
      scrollTo,
      screenHeight,
      active,
      shouldTriggerHaptics,
      triggerMedium,
    ]);

    // Keep snap points/current index available to gesture worklets
    useEffect(() => {
      snapPointsPxSV.value = snapPointsPx;
    }, [snapPointsPx, snapPointsPxSV]);

    useEffect(() => {
      currentSnapIndexSV.value = currentSnapIndex;
    }, [currentSnapIndex, currentSnapIndexSV]);

    // Backdrop animation
    useEffect(() => {
      if (visible && shouldAnimateVisuals) {
        backdropOpacity.value = withTiming(1, { duration: 200 });
      } else {
        backdropOpacity.value = withTiming(0, { duration: 200 });
      }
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

    // Handle bounce on open
    useEffect(() => {
      if (visible && shouldAnimateVisuals && showHandle) {
        handleBounce.value = withSequence(
          withSpring(-4, BOUNCE_CONFIG),
          withSpring(4, BOUNCE_CONFIG),
          withSpring(0, GENTLE_CONFIG)
        );
      }
    }, [visible, shouldAnimateVisuals, showHandle]);

    // ============================================================================
    // GESTURE
    // ============================================================================

    const gesture = Gesture.Pan()
      .onStart(() => {
        context.value = { y: translateY.value };
        if (shouldTriggerHaptics) {
          runOnJS(triggerSelection)();
        }
      })
      .onUpdate((event) => {
        if (disabled) return;

        // Update position with over-drag resistance
        let newY = event.translationY + context.value.y;

        // Resistance when dragging up beyond maximum
        const points = snapPointsPxSV.value;
        const maxY = points.length > 0 ? (points[points.length - 1] ?? screenHeight) : screenHeight;
        if (newY < maxY) {
          const diff = maxY - newY;
          newY = maxY - diff * 0.3; // 30% resistance
        }

        // Resistance when dragging down
        if (newY > screenHeight) {
          const diff = newY - screenHeight;
          newY = screenHeight + diff * 0.5; // 50% resistance
        }

        translateY.value = newY;
      })
      .onEnd((event) => {
        if (disabled) return;

        const points = snapPointsPxSV.value;
        const currentIndex = currentSnapIndexSV.value;
        const velocity = event.velocityY;
        const position = translateY.value;

        let snapIndex = 0;

        if (Math.abs(velocity) > 500) {
          if (velocity < 0) {
            snapIndex = Math.min(currentIndex + 1, points.length - 1);
          } else if (currentIndex === 0 && enablePanDownToClose) {
            snapIndex = -1;
          } else {
            snapIndex = Math.max(currentIndex - 1, 0);
          }
        } else {
          let nearestIndex = 0;
          let minDistance =
            points.length > 0 ? Math.abs(position - (points[0] ?? screenHeight)) : Number.MAX_VALUE;

          for (let i = 1; i < points.length; i++) {
            const distance = Math.abs(position - (points[i] ?? screenHeight));
            if (distance < minDistance) {
              minDistance = distance;
              nearestIndex = i;
            }
          }

          snapIndex = nearestIndex;

          if (position > screenHeight * 0.7 && enablePanDownToClose) {
            snapIndex = -1;
          }
        }

        if (snapIndex === -1) {
          // Close
          runOnJS(close)();
        } else {
          // Snap to point
          runOnJS(snapToIndex)(snapIndex);
        }
      });

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const rBottomSheetStyle = useAnimatedStyle(() => {
      const points = snapPointsPxSV.value;
      const maxY = points.length > 0 ? (points[points.length - 1] ?? screenHeight) : screenHeight;

      const animatedBorderRadius = interpolate(
        translateY.value,
        [maxY, screenHeight],
        [borderRadiusTokens.sm, borderRadiusTokens.sheet],
        Extrapolate.CLAMP
      );

      return {
        borderTopLeftRadius: animatedBorderRadius,
        borderTopRightRadius: animatedBorderRadius,
        transform: [{ translateY: translateY.value }],
      };
    });

    const rBackdropStyle = useAnimatedStyle(() => ({
      opacity: backdropOpacity.value,
    }));

    const shimmerAnimatedStyle = useAnimatedStyle(() => {
      const translateX = interpolate(
        shimmerTranslate.value,
        [-1, 1],
        [-screenWidth, screenWidth],
        Extrapolate.CLAMP
      );

      return {
        transform: [{ translateX }],
      };
    });

    const glowAnimatedStyle = useAnimatedStyle(() => ({
      opacity: glowOpacity.value,
    }));

    const handleAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: handleBounce.value }],
    }));

    // ============================================================================
    // STYLES
    // ============================================================================

    const containerStyle = useMemo((): ViewStyle => {
      const base: ViewStyle = {
        backgroundColor: 'transparent',
      };

      // Variant-specific styles
      if (variant === 'outlined') {
        base.borderTopWidth = 1;
        base.borderLeftWidth = 1;
        base.borderRightWidth = 1;
        base.borderColor = theme.colors.border.primary;
        base.backgroundColor = theme.colors.surface.primary;
      } else if (variant === 'minimal') {
        base.backgroundColor = 'transparent';
      } else if (variant === 'glass') {
        base.backgroundColor = 'transparent';
      } else if (variant === 'gradient' || variant === 'neon') {
        base.backgroundColor = 'transparent';
      } else {
        base.backgroundColor = theme.colors.surface.elevated;
      }

      // Shadow
      if (variant === 'glow') {
        base.shadowColor = theme.colors.interactive.primary;
        base.shadowOffset = { width: 0, height: -4 };
        base.shadowOpacity = 0.3;
        base.shadowRadius = 12;
        base.elevation = 12;
      } else if (variant === 'neon') {
        base.shadowColor = theme.colors.interactive.primary;
        base.shadowOffset = { width: 0, height: -4 };
        base.shadowOpacity = 0.6;
        base.shadowRadius = 16;
        base.elevation = 16;
      } else if (variant !== 'minimal') {
        Object.assign(base, shadows.md);
      }

      return base;
    }, [variant, theme]);

    const headerStyle = useMemo(
      (): ViewStyle => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing[4],
        paddingTop: showHandle ? spacing[2] : spacing[4],
        borderBottomWidth: variant === 'minimal' ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: theme.colors.border.secondary,
      }),
      [variant, showHandle, theme]
    );

    const footerStyle = useMemo(
      (): ViewStyle => ({
        padding: spacing[4],
        paddingBottom: spacing[4] + insets.bottom,
        borderTopWidth: variant === 'minimal' ? 0 : StyleSheet.hairlineWidth,
        borderTopColor: theme.colors.border.secondary,
      }),
      [variant, insets, theme]
    );

    // ============================================================================
    // RENDERING HELPERS
    // ============================================================================

    const renderBackdropContent = () => {
      if (renderBackdrop) {
        return renderBackdrop();
      }

      if (blurBackdrop && Platform.OS === 'ios') {
        return (
          <Reanimated.View
            entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
            exiting={shouldAnimateVisuals ? FadeOut.duration(150) : undefined}
            style={[StyleSheet.absoluteFill, rBackdropStyle]}
          >
            <TouchableWithoutFeedback
              onPress={closeOnBackdropPress ? close : undefined}
              accessible={closeOnBackdropPress}
              accessibilityLabel={closeOnBackdropPress ? 'Close sheet' : undefined}
              accessibilityRole={closeOnBackdropPress ? 'button' : undefined}
            >
              <View style={StyleSheet.absoluteFill}>
                <BlurView
                  intensity={reduceTransparency ? 0 : 40}
                  style={StyleSheet.absoluteFill}
                  tint="dark"
                />
              </View>
            </TouchableWithoutFeedback>
          </Reanimated.View>
        );
      }

      return (
        <Reanimated.View
          entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
          exiting={shouldAnimateVisuals ? FadeOut.duration(150) : undefined}
          style={[
            StyleSheet.absoluteFill,
            rBackdropStyle,
            { backgroundColor: getOverlayBackdropColor(theme.colors.background.overlay) },
          ]}
        >
          <TouchableWithoutFeedback
            onPress={closeOnBackdropPress ? close : undefined}
            accessible={closeOnBackdropPress}
            accessibilityLabel={closeOnBackdropPress ? 'Close sheet' : undefined}
            accessibilityRole={closeOnBackdropPress ? 'button' : undefined}
          >
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
        </Reanimated.View>
      );
    };

    const renderHandleContent = () => {
      if (!showHandle) return null;

      if (renderHandle) {
        return (
          <GestureDetector gesture={gesture}>
            <View style={styles.handleArea}>{renderHandle()}</View>
          </GestureDetector>
        );
      }

      return (
        <GestureDetector gesture={gesture}>
          <Reanimated.View style={[styles.handleArea, handleAnimatedStyle]}>
            <View style={[styles.handle, { backgroundColor: theme.colors.border.primary }]} />
          </Reanimated.View>
        </GestureDetector>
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

      const gradientColors = (gradient ? gradients[gradient] : gradients.primary) as unknown as [
        string,
        string,
        ...string[],
      ];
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
              {
                borderTopLeftRadius: borderRadiusTokens.sheet,
                borderTopRightRadius: borderRadiusTokens.sheet,
              },
            ]}
          />
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              glowAnimatedStyle,
              {
                margin: 2,
                borderTopLeftRadius: borderRadiusTokens.sheet - 2,
                borderTopRightRadius: borderRadiusTokens.sheet - 2,
                backgroundColor: theme.colors.surface.primary,
              },
            ]}
          />
        </>
      );
    };

    const renderHeaderContent = () => {
      if (renderHeader) {
        return renderHeader();
      }

      if (!title && !header) return null;

      return (
        <View style={headerStyle}>
          {header || (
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
          )}
        </View>
      );
    };

    const skeletonBodyStyle = useMemo(() => ({ padding: spacing[4] }), []);
    const skeletonBlockStyle = useMemo(
      () => ({
        height: 120,
        backgroundColor: withOpacity(theme.colors.text.primary, 0.1),
        borderRadius: borderRadiusTokens.md,
      }),
      [theme.colors.text.primary]
    );
    const loadingBodyStyle = useMemo(
      () => ({
        padding: spacing[8],
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      }),
      []
    );
    const errorBodyStyle = useMemo(() => ({ padding: spacing[4] }), []);
    const errorMessageStyle = useMemo(
      () => ({
        backgroundColor: withOpacity(theme.colors.semantic.error, 0.1),
        padding: spacing[3],
        borderRadius: borderRadiusTokens.md,
      }),
      [theme.colors.semantic.error]
    );

    const renderBody = () => {
      if (skeleton) {
        return (
          <View style={skeletonBodyStyle}>
            <View style={skeletonBlockStyle}>{renderShimmer()}</View>
          </View>
        );
      }

      if (loading) {
        return (
          <View style={loadingBodyStyle}>
            <Text variant="body" style={{ color: theme.colors.text.secondary }}>
              Loading...
            </Text>
          </View>
        );
      }

      if (error && errorMessage) {
        return (
          <View style={errorBodyStyle}>
            <View style={errorMessageStyle}>
              <Text variant="body" style={{ color: theme.colors.semantic.error }}>
                {errorMessage}
              </Text>
            </View>
          </View>
        );
      }

      const content = (
        <View style={[styles.content, contentContainerStyle, { paddingBottom: insets.bottom }]}>
          {children}
        </View>
      );

      if (scrollable) {
        return (
          <ScrollView
            {...overlayScrollProps}
            style={styles.scrollView}
            contentContainerStyle={[contentContainerStyle, { paddingBottom: insets.bottom }]}
            showsVerticalScrollIndicator={true}
          >
            {children}
          </ScrollView>
        );
      }

      return content;
    };

    const renderFooterContent = () => {
      if (renderFooter) {
        return renderFooter();
      }

      if (!footer) return null;

      return <View style={footerStyle}>{footer}</View>;
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    if (!visible && modalMode) return null;

    const content = (
      <View style={[styles.wrapper]} pointerEvents="box-none">
        {/* Backdrop */}
        {renderBackdropContent()}

        {/* Sheet */}
        <Reanimated.View
          style={[
            styles.bottomSheetContainer,
            containerStyle,
            { height: screenHeight },
            rBottomSheetStyle,
          ]}
          testID={testID}
          accessibilityViewIsModal={modalMode}
          accessibilityLabel={title || 'Bottom sheet'}
        >
          {variant === 'glass' ? (
            <BlurView
              intensity={reduceTransparency ? 0 : 40}
              tint={theme.isDark ? 'dark' : 'light'}
              style={[
                StyleSheet.absoluteFill,
                {
                  borderTopLeftRadius: borderRadiusTokens.sheet,
                  borderTopRightRadius: borderRadiusTokens.sheet,
                },
              ]}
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

          {/* Handle */}
          {renderHandleContent()}

          {/* Header */}
          {renderHeaderContent()}

          {/* Body */}
          {keyboardAvoiding ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={keyboardVerticalOffset ?? insets.bottom}
              style={styles.contentWrapper}
            >
              {renderBody()}
            </KeyboardAvoidingView>
          ) : (
            renderBody()
          )}

          {/* Footer */}
          {renderFooterContent()}
        </Reanimated.View>
      </View>
    );

    return content;
  }
);

BottomSheet.displayName = 'BottomSheet';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: overlayZIndex.backdrop,
    elevation: 20,
  },
  bottomSheetContainer: {
    width: '100%',
    position: 'absolute',
    top: 0,
    zIndex: overlayZIndex.modal,
    elevation: 24,
  },
  handleArea: {
    width: '100%',
    paddingVertical: spacing[3],
    alignItems: 'center',
  },
  handle: {
    width: containerSizes.sheet.handleWidth,
    height: containerSizes.sheet.handleHeight,
    borderRadius: borderRadiusTokens.xs,
  },
  contentWrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
});

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Filled variant with solid background */
export const FilledBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="filled" {...props} />
  ))
);
FilledBottomSheet.displayName = 'FilledBottomSheet';

/** Outlined variant with border */
export const OutlinedBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="outlined" {...props} />
  ))
);
OutlinedBottomSheet.displayName = 'OutlinedBottomSheet';

/** Minimal variant with no decoration */
export const MinimalBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="minimal" {...props} />
  ))
);
MinimalBottomSheet.displayName = 'MinimalBottomSheet';

/** Glass variant with blur effect */
export const GlassBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="glass" {...props} />
  ))
);
GlassBottomSheet.displayName = 'GlassBottomSheet';

/** Gradient variant with LinearGradient background */
export const GradientBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant' | 'gradient'>>((props, ref) => (
    <BottomSheet ref={ref} variant="gradient" gradient="primary" {...props} />
  ))
);
GradientBottomSheet.displayName = 'GradientBottomSheet';

/** Glow variant with colored shadow */
export const GlowBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="glow" {...props} />
  ))
);
GlowBottomSheet.displayName = 'GlowBottomSheet';

/** Neon variant with gradient border */
export const NeonBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'variant'>>((props, ref) => (
    <BottomSheet ref={ref} variant="neon" {...props} />
  ))
);
NeonBottomSheet.displayName = 'NeonBottomSheet';

/** Small bottom sheet (25%-40% height) */
export const SmallBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'size'>>((props, ref) => (
    <BottomSheet ref={ref} size="xs" {...props} />
  ))
);
SmallBottomSheet.displayName = 'SmallBottomSheet';

/** Large bottom sheet (65%-85% height) */
export const LargeBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'size'>>((props, ref) => (
    <BottomSheet ref={ref} size="lg" {...props} />
  ))
);
LargeBottomSheet.displayName = 'LargeBottomSheet';

/** Scrollable bottom sheet */
export const ScrollableBottomSheet = React.memo(
  forwardRef<BottomSheetRef, Omit<BottomSheetProps, 'scrollable'>>((props, ref) => (
    <BottomSheet ref={ref} scrollable {...props} />
  ))
);
ScrollableBottomSheet.displayName = 'ScrollableBottomSheet';

export default BottomSheet;
