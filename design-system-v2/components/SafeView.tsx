/**
 * Design System V2 - SafeView Component
 *
 * Premium universal screen wrapper with advanced scroll effects.
 *
 * Features:
 * - Safe area handling (notch, status bar, home indicator)
 * - Integrated header with automatic back button detection
 * - Animated header (blur, hide, shrink on scroll)
 * - Parallax scrolling effects
 * - Custom pull-to-refresh with animation
 * - Scroll progress indicator with gradient
 * - Edge fade effect
 * - Glass/blur header variants
 * - Keyboard avoidance with smooth animation
 * - Full TypeScript types
 * - Accessibility support
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-24
 */

import { logger } from '../../shared/logger';

const log = logger.child('SafeView');

import React, { ReactNode, useMemo, useCallback, useState, memo, useEffect, useRef } from 'react';
import {
  ViewStyle,
  StatusBar,
  Platform,
  View,
  KeyboardAvoidingView,
  ScrollView,
  Pressable,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  ColorValue,
} from 'react-native';
import { SafeAreaView, SafeAreaViewProps, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Extrapolation,
  useAnimatedScrollHandler,
  runOnJS,
  Easing,
  withRepeat,
  withSequence,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { Text } from './Text';
import { IconButton } from './IconButton';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { componentTokens, durations, spacing, navigationSizes, touchTargets } from '../tokens';
import { semanticShadows, shadows } from '../tokens';
import { gradients, GradientName } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type HeaderVariant = 'default' | 'transparent' | 'elevated' | 'blur' | 'minimal' | 'glass';
export type HeaderAnimation = 'none' | 'blur' | 'hide' | 'shrink' | 'fade';
export type HeaderStyle = 'traditional' | 'inline' | 'none';
export type ScrollIndicatorPosition = 'top' | 'bottom';

/**
 * @deprecated Use `Screen` from `design-system-v2/components/screen`.
 * SafeView remains for backward compatibility only.
 */
export interface SafeViewProps extends Omit<SafeAreaViewProps, 'edges'> {
  children?: React.ReactNode;
  style?: ViewStyle;

  // Status Bar
  showStatusBar?: boolean;
  statusBarStyle?: 'light-content' | 'dark-content';
  bg?: string;
  statusBarBg?: string;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];

  // Header
  headerTitle?: string;
  headerSubtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: string;
  headerActions?: ReactNode;
  titleAlign?: 'left' | 'center';
  headerLeft?: ReactNode;
  headerVariant?: HeaderVariant;
  noHeaderShadow?: boolean;
  largeTitle?: boolean;
  headerBg?: string;
  onHeaderScroll?: (scrollY: number) => void;
  headerStyle?: HeaderStyle;

  // Header Animation
  headerAnimation?: HeaderAnimation;
  headerAnimationThreshold?: number;

  // Parallax
  parallax?: boolean;
  parallaxHeader?: ReactNode;
  parallaxHeight?: number;
  parallaxFadeOut?: boolean;

  // Scroll Indicator
  showScrollIndicator?: boolean;
  scrollIndicatorPosition?: ScrollIndicatorPosition;
  scrollIndicatorGradient?: GradientName;
  scrollIndicatorHeight?: number;

  // Edge Fade
  edgeFade?: boolean;
  edgeFadeHeight?: number;
  edgeFadeTop?: boolean;
  edgeFadeBottom?: boolean;

  // Keyboard
  keyboard?: boolean;
  keyboardOffset?: number;
  dismissKeyboardOnTap?: boolean;

  // Scroll
  scroll?: boolean;
  scrollProps?: React.ComponentProps<typeof ScrollView>;
  bounces?: boolean;
  showsScrollIndicator?: boolean;

  // Pull to Refresh
  refreshing?: boolean;
  onRefresh?: () => void;
  refreshIndicatorColor?: string;
  refreshBackgroundColor?: string;
  customRefreshIndicator?: ReactNode;

  // Loading State
  loading?: boolean;
  loadingMessage?: string;

  // Accessibility
  accessibilityAnnouncement?: string;
}

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);
const AnimatedScrollView = Reanimated.createAnimatedComponent(ScrollView);
const AnimatedBlurView = Reanimated.createAnimatedComponent(BlurView);

type SafeViewGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type SafeViewTransform = NonNullable<ViewStyle['transform']>;

function toGradientColors(colors: readonly string[]): SafeViewGradientColors {
  return colors as SafeViewGradientColors;
}

let hasWarnedSafeViewDeprecation = false;

// ============================================================================
// CONSTANTS
// ============================================================================

const HEADER_HEIGHT = navigationSizes.headerHeight;
const LARGE_TITLE_HEIGHT = 44;
const DEFAULT_PARALLAX_HEIGHT = 200;
const DEFAULT_SCROLL_INDICATOR_HEIGHT = 3;
const DEFAULT_EDGE_FADE_HEIGHT = 40;

// ============================================================================
// HEADER COMPONENT (Internal)
// ============================================================================

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack: boolean;
  onBack: () => void;
  backIcon: string;
  rightActions?: ReactNode;
  titleAlign: 'left' | 'center';
  leftContent?: ReactNode;
  variant: HeaderVariant;
  noShadow?: boolean;
  customBg?: string;
  largeTitle?: boolean;
  scrollY: Reanimated.SharedValue<number>;
  animation: HeaderAnimation;
  animationThreshold: number;
  shouldAnimateVisuals: boolean;
  reduceTransparency: boolean;
}

const Header = memo<HeaderProps>(
  ({
    title,
    subtitle,
    showBack,
    onBack,
    backIcon,
    rightActions,
    titleAlign,
    leftContent,
    variant,
    noShadow = false,
    customBg,
    largeTitle = false,
    scrollY,
    animation,
    animationThreshold,
    shouldAnimateVisuals,
    reduceTransparency,
  }) => {
    const { theme } = useTheme();

    // Background color based on variant
    const getBackgroundColor = useCallback(() => {
      if (customBg) return customBg;
      switch (variant) {
        case 'transparent':
          return 'transparent';
        case 'elevated':
          return theme.colors.surface.elevated;
        case 'blur':
        case 'glass':
          return 'transparent';
        case 'minimal':
          return 'transparent';
        default:
          return theme.colors.surface.primary;
      }
    }, [variant, customBg, theme]);

    // Shadow styles
    const getShadowStyles = useCallback((): ViewStyle => {
      if (
        noShadow ||
        variant === 'transparent' ||
        variant === 'minimal' ||
        variant === 'blur' ||
        variant === 'glass'
      ) {
        return {};
      }
      if (variant === 'elevated') {
        return semanticShadows.header;
      }
      return semanticShadows.header;
    }, [noShadow, variant]);

    // Animated header styles
    const animatedHeaderStyle = useAnimatedStyle(() => {
      if (animation === 'none' || !shouldAnimateVisuals) return {};

      switch (animation) {
        case 'hide':
          return {
            transform: [
              {
                translateY: interpolate(
                  scrollY.value,
                  [0, animationThreshold],
                  [0, -HEADER_HEIGHT],
                  Extrapolation.CLAMP
                ),
              },
            ],
            opacity: interpolate(
              scrollY.value,
              [0, animationThreshold * 0.5],
              [1, 0],
              Extrapolation.CLAMP
            ),
          };
        case 'shrink':
          return {
            transform: [
              {
                scale: interpolate(
                  scrollY.value,
                  [0, animationThreshold],
                  [1, 0.9],
                  Extrapolation.CLAMP
                ),
              },
            ],
          };
        case 'fade':
          return {
            opacity: interpolate(
              scrollY.value,
              [0, animationThreshold],
              [1, 0.7],
              Extrapolation.CLAMP
            ),
          };
        default:
          return {};
      }
    });

    // Animated blur intensity (for blur animation)
    const animatedBlurStyle = useAnimatedStyle(() => {
      if (animation !== 'blur' || !shouldAnimateVisuals) return {};

      return {
        opacity: interpolate(scrollY.value, [0, animationThreshold], [0, 1], Extrapolation.CLAMP),
      };
    });

    // Large title animated style
    const animatedLargeTitleStyle = useAnimatedStyle(() => {
      if (!largeTitle || !shouldAnimateVisuals) return {};

      const transforms: SafeViewTransform = [
        {
          translateY: interpolate(scrollY.value, [0, 60], [0, -20], Extrapolation.CLAMP),
        },
        {
          scale: interpolate(scrollY.value, [0, 60], [1, 0.85], Extrapolation.CLAMP),
        },
      ];

      return {
        opacity: interpolate(scrollY.value, [0, 40], [1, 0], Extrapolation.CLAMP),
        transform: transforms,
      };
    });

    // Regular title animated style (shows when large title hides)
    const animatedTitleStyle = useAnimatedStyle(() => {
      if (!largeTitle || !shouldAnimateVisuals) return {};

      return {
        opacity: interpolate(scrollY.value, [20, 50], [0, 1], Extrapolation.CLAMP),
      };
    });

    const containerStyle: ViewStyle = {
      backgroundColor: getBackgroundColor(),
      ...getShadowStyles(),
      zIndex: componentTokens.screen.headerLayer,
    };

    const contentStyle: ViewStyle = {
      height: HEADER_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing[4],
    };

    // Large title styles
    const largeTitleStyle: ViewStyle = {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[2],
      paddingBottom: spacing[4],
      backgroundColor: getBackgroundColor(),
    };

    // Blur/Glass overlay
    const renderBlurOverlay = () => {
      if (variant !== 'blur' && variant !== 'glass' && animation !== 'blur') return null;

      const intensity = reduceTransparency
        ? 0
        : variant === 'glass'
          ? 80
          : animation === 'blur'
            ? 60
            : 40;

      if (animation === 'blur') {
        return (
          <AnimatedView style={[StyleSheet.absoluteFill, animatedBlurStyle]}>
            <BlurView
              intensity={intensity}
              tint={theme.isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          </AnimatedView>
        );
      }

      return (
        <BlurView
          intensity={intensity}
          tint={theme.isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      );
    };

    return (
      <AnimatedView style={[containerStyle, animatedHeaderStyle]}>
        {renderBlurOverlay()}

        <View style={contentStyle}>
          {/* Left Section */}
          <View style={styles.headerLeft}>
            {leftContent ? (
              leftContent
            ) : showBack ? (
              <IconButton
                icon={backIcon}
                onPress={onBack}
                size="md"
                variant="ghost"
                accessibilityLabel="Go back"
                accessibilityRole="button"
              />
            ) : (
              <View style={styles.headerPlaceholder} />
            )}
          </View>

          {/* Center Section */}
          {!largeTitle && (
            <View
              style={[
                styles.headerCenter,
                { alignItems: titleAlign === 'left' ? 'flex-start' : 'center' },
                titleAlign === 'left' && { paddingLeft: spacing[2] },
              ]}
            >
              {title && (
                <Text
                  variant="h4"
                  weight="semibold"
                  color={theme.colors.text.primary}
                  numberOfLines={1}
                  style={{ textAlign: titleAlign }}
                >
                  {title}
                </Text>
              )}
              {subtitle && (
                <Text variant="bodySmall" color={theme.colors.text.secondary} numberOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </View>
          )}

          {/* Center Section (for large title mode - shows on scroll) */}
          {largeTitle && (
            <AnimatedView
              style={[styles.headerCenter, { alignItems: 'center' }, animatedTitleStyle]}
            >
              {title && (
                <Text
                  variant="h4"
                  weight="semibold"
                  color={theme.colors.text.primary}
                  numberOfLines={1}
                >
                  {title}
                </Text>
              )}
            </AnimatedView>
          )}

          {/* Right Section */}
          <View style={styles.headerRight}>
            {rightActions || <View style={styles.headerPlaceholder} />}
          </View>
        </View>

        {/* Large Title */}
        {largeTitle && title && (
          <AnimatedView style={[largeTitleStyle, animatedLargeTitleStyle]}>
            <Text variant="h1" weight="bold" color={theme.colors.text.primary}>
              {title}
            </Text>
            {subtitle && (
              <Text
                variant="body"
                color={theme.colors.text.secondary}
                style={{ marginTop: spacing[1] }}
              >
                {subtitle}
              </Text>
            )}
          </AnimatedView>
        )}
      </AnimatedView>
    );
  }
);

Header.displayName = 'SafeViewHeader';

// ============================================================================
// PARALLAX HEADER COMPONENT
// ============================================================================

interface ParallaxHeaderProps {
  children: ReactNode;
  height: number;
  scrollY: Reanimated.SharedValue<number>;
  fadeOut?: boolean;
  shouldAnimateVisuals: boolean;
}

const ParallaxHeader = memo<ParallaxHeaderProps>(
  ({ children, height, scrollY, fadeOut = true, shouldAnimateVisuals }) => {
    const animatedStyle = useAnimatedStyle(() => {
      const transforms: SafeViewTransform = [
        {
          translateY: interpolate(
            shouldAnimateVisuals ? scrollY.value : 0,
            [-height, 0, height],
            [-height / 2, 0, height / 3],
            Extrapolation.CLAMP
          ),
        },
        {
          scale: interpolate(
            shouldAnimateVisuals ? scrollY.value : 0,
            [-height, 0],
            [2, 1],
            Extrapolation.CLAMP
          ),
        },
      ];

      return {
        transform: transforms,
        opacity: fadeOut
          ? interpolate(
              shouldAnimateVisuals ? scrollY.value : 0,
              [0, height * 0.6],
              [1, 0],
              Extrapolation.CLAMP
            )
          : 1,
      };
    });

    return (
      <AnimatedView style={[{ height, overflow: 'hidden' }, animatedStyle]}>
        {children}
      </AnimatedView>
    );
  }
);

ParallaxHeader.displayName = 'ParallaxHeader';

// ============================================================================
// SCROLL PROGRESS INDICATOR
// ============================================================================

interface ScrollIndicatorProps {
  scrollY: Reanimated.SharedValue<number>;
  contentHeight: number;
  containerHeight: number;
  gradient?: GradientName;
  height?: number;
  position: ScrollIndicatorPosition;
}

const ScrollIndicator = memo<ScrollIndicatorProps>(
  ({
    scrollY,
    contentHeight,
    containerHeight,
    gradient = 'primary',
    height = DEFAULT_SCROLL_INDICATOR_HEIGHT,
    position,
  }) => {
    const { theme } = useTheme();
    const gradientColors = gradients[gradient] || gradients.primary;

    const animatedStyle = useAnimatedStyle(() => {
      const maxScroll = Math.max(contentHeight - containerHeight, 1);
      const progress = interpolate(scrollY.value, [0, maxScroll], [0, 100], Extrapolation.CLAMP);

      return {
        width: `${progress}%`,
      };
    });

    const containerStyle: ViewStyle = {
      height,
      backgroundColor: theme.colors.surface.secondary,
    };

    return (
      <View
        style={[
          styles.absoluteHorizontalOverlay,
          position === 'top' ? styles.overlayTop : styles.overlayBottom,
          containerStyle,
        ]}
      >
        <AnimatedView style={[{ height: '100%' }, animatedStyle]}>
          <LinearGradient
            colors={toGradientColors(gradientColors)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </AnimatedView>
      </View>
    );
  }
);

ScrollIndicator.displayName = 'ScrollIndicator';

// ============================================================================
// EDGE FADE COMPONENT
// ============================================================================

interface EdgeFadeProps {
  height: number;
  position: 'top' | 'bottom';
  scrollY: Reanimated.SharedValue<number>;
}

const EdgeFade = memo<EdgeFadeProps>(({ height, position, scrollY }) => {
  const { theme } = useTheme();

  const animatedStyle = useAnimatedStyle(() => {
    if (position === 'top') {
      return {
        opacity: interpolate(scrollY.value, [0, 50], [0, 1], Extrapolation.CLAMP),
      };
    }
    return { opacity: 1 };
  });

  const bgColor = theme.colors.background.primary;
  const colors = position === 'top' ? [bgColor, 'transparent'] : ['transparent', bgColor];

  return (
    <AnimatedView
      style={[
        {
          ...styles.absoluteHorizontalOverlay,
          height,
          ...(position === 'top' ? styles.overlayTop : styles.overlayBottom),
          zIndex: componentTokens.screen.edgeFadeLayer,
          pointerEvents: 'none',
        },
        animatedStyle,
      ]}
    >
      <LinearGradient colors={toGradientColors(colors)} style={StyleSheet.absoluteFill} />
    </AnimatedView>
  );
});

EdgeFade.displayName = 'EdgeFade';

// ============================================================================
// INLINE TITLE COMPONENT (for headerStyle='inline')
// ============================================================================

interface InlineTitleProps {
  title: string;
  subtitle?: string;
  scrollY: Reanimated.SharedValue<number>;
  shouldAnimateVisuals: boolean;
}

const InlineTitle = memo<InlineTitleProps>(({ title, subtitle, scrollY, shouldAnimateVisuals }) => {
  const { theme } = useTheme();

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      shouldAnimateVisuals ? scrollY.value : 0,
      [0, 30],
      [1, 0],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateY: interpolate(
          shouldAnimateVisuals ? scrollY.value : 0,
          [0, 60],
          [0, -10],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  return (
    <AnimatedView
      style={[
        {
          paddingHorizontal: spacing[4],
          paddingTop: spacing[4],
          paddingBottom: spacing[3],
        },
        animatedStyle,
      ]}
    >
      <Text variant="h1" weight="bold" color={theme.colors.text.primary}>
        {title}
      </Text>
      {subtitle && (
        <Text variant="body" color={theme.colors.text.secondary} style={{ marginTop: spacing[1] }}>
          {subtitle}
        </Text>
      )}
    </AnimatedView>
  );
});

InlineTitle.displayName = 'InlineTitle';

// ============================================================================
// CUSTOM REFRESH INDICATOR
// ============================================================================

interface CustomRefreshProps {
  refreshing: boolean;
  pullProgress: Reanimated.SharedValue<number>;
  color?: string;
  shouldAnimateVisuals: boolean;
}

const CustomRefreshIndicator = memo<CustomRefreshProps>(
  ({ refreshing, pullProgress, color, shouldAnimateVisuals }) => {
    const { theme } = useTheme();
    const rotation = useSharedValue(0);

    useEffect(() => {
      if (refreshing && shouldAnimateVisuals) {
        rotation.value = withRepeat(
          withTiming(360, { duration: durations.extended, easing: Easing.linear }),
          -1,
          false
        );
      } else {
        rotation.value = withTiming(0, { duration: durations.fast });
      }
    }, [refreshing, shouldAnimateVisuals, rotation]);

    const animatedStyle = useAnimatedStyle(() => {
      const transforms: SafeViewTransform = [
        {
          scale: refreshing
            ? 1
            : interpolate(pullProgress.value, [0, 80], [0.5, 1], Extrapolation.CLAMP),
        },
        { rotate: `${rotation.value}deg` },
      ];

      return {
        opacity: interpolate(pullProgress.value, [0, 50], [0, 1], Extrapolation.CLAMP),
        transform: transforms,
      };
    });

    return (
      <AnimatedView style={[styles.customRefreshContainer, animatedStyle]}>
        <ActivityIndicator
          size="small"
          color={color || theme.colors.interactive.primary}
          accessibilityRole="progressbar"
          accessibilityLabel="Refreshing"
        />
      </AnimatedView>
    );
  }
);

CustomRefreshIndicator.displayName = 'CustomRefreshIndicator';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const SafeView = memo<SafeViewProps>(
  ({
    children,
    style,
    // Status Bar
    showStatusBar = true,
    statusBarStyle,
    bg,
    statusBarBg,
    edges = ['left', 'right'],
    // Header
    headerTitle,
    headerSubtitle,
    showBack,
    onBack,
    backIcon = 'arrow-left',
    headerActions,
    titleAlign = 'center',
    headerLeft,
    headerVariant = 'default',
    noHeaderShadow = false,
    largeTitle = false,
    headerBg,
    onHeaderScroll,
    headerStyle,
    // Header Animation
    headerAnimation = 'none',
    headerAnimationThreshold = 100,
    // Parallax
    parallax = false,
    parallaxHeader,
    parallaxHeight = DEFAULT_PARALLAX_HEIGHT,
    parallaxFadeOut = true,
    // Scroll Indicator
    showScrollIndicator = false,
    scrollIndicatorPosition = 'top',
    scrollIndicatorGradient = 'primary',
    scrollIndicatorHeight = DEFAULT_SCROLL_INDICATOR_HEIGHT,
    // Edge Fade
    edgeFade = false,
    edgeFadeHeight = DEFAULT_EDGE_FADE_HEIGHT,
    edgeFadeTop = true,
    edgeFadeBottom = false,
    // Keyboard
    keyboard = false,
    keyboardOffset = 0,
    dismissKeyboardOnTap = false,
    // Scroll
    scroll = false,
    scrollProps = {},
    bounces = true,
    showsScrollIndicator: showsNativeScrollIndicator = false,
    // Pull to Refresh
    refreshing = false,
    onRefresh,
    refreshIndicatorColor,
    refreshBackgroundColor,
    customRefreshIndicator,
    // Loading
    loading = false,
    loadingMessage,
    // Accessibility
    accessibilityAnnouncement,
    ...rest
  }) => {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;

    useEffect(() => {
      if (__DEV__ && !hasWarnedSafeViewDeprecation) {
        hasWarnedSafeViewDeprecation = true;
        // eslint-disable-next-line no-console
        log.warn('[design-system-v2] SafeView is deprecated. Use Screen for all new screens.');
      }
    }, []);

    useEffect(() => {
      if (accessibilityAnnouncement) {
        announceAccessibility(accessibilityAnnouncement, { queue: true });
      }
    }, [accessibilityAnnouncement]);

    // Shared values
    const scrollY = useSharedValue(0);
    const pullProgress = useSharedValue(0);
    const [contentHeight, setContentHeight] = useState(0);
    const [containerHeight, setContainerHeight] = useState(Dimensions.get('window').height);

    // Auto-detect if we can go back
    const canGoBack = useNavigationState((navState) => navState?.routes?.length > 1);
    const shouldShowBack = showBack ?? canGoBack;

    // Handle back press
    const handleBack = useCallback(() => {
      if (onBack) {
        onBack();
      } else if (navigation.canGoBack()) {
        navigation.goBack();
      }
    }, [onBack, navigation]);

    // Scroll handler
    const handleScroll = useCallback(
      (y: number) => {
        if (onHeaderScroll) {
          onHeaderScroll(y);
        }
      },
      [onHeaderScroll]
    );

    const scrollHandler = useAnimatedScrollHandler({
      onScroll: (event) => {
        scrollY.value = event.contentOffset.y;
        if (event.contentOffset.y < 0) {
          pullProgress.value = Math.abs(event.contentOffset.y);
        } else {
          pullProgress.value = 0;
        }
        if (onHeaderScroll) {
          runOnJS(handleScroll)(event.contentOffset.y);
        }
      },
    });

    // Content size change
    const handleContentSizeChange = useCallback((w: number, h: number) => {
      setContentHeight(h);
    }, []);

    const handleLayout = useCallback((event: any) => {
      setContainerHeight(event.nativeEvent.layout.height);
    }, []);

    // Colors
    const contentBg = bg || theme.colors.background.primary;
    const headerBackground = headerBg || statusBarBg || theme.colors.surface.primary;
    const barStyle = statusBarStyle || (theme.isDark ? 'light-content' : 'dark-content');

    // Determine header rendering mode
    const effectiveHeaderStyle = headerStyle || 'traditional';

    // Determine if header component should be shown
    // - 'none': never show header
    // - 'inline': show minimal header (back button + actions only)
    // - 'traditional': show full header (default behavior)
    const hasHeader =
      effectiveHeaderStyle !== 'none' &&
      (!!headerTitle || !!headerSubtitle || !!headerActions || !!headerLeft || shouldShowBack);

    // For inline mode, force transparent header variant and don't show title in header
    const effectiveHeaderVariant =
      effectiveHeaderStyle === 'inline' ? 'transparent' : headerVariant;
    const showTitleInHeader = effectiveHeaderStyle !== 'inline';
    const showInlineTitle = effectiveHeaderStyle === 'inline' && !!headerTitle;

    // Build content with proper nesting order
    let content = children;

    // Add inline title at the top of content if enabled
    if (showInlineTitle) {
      content = (
        <>
          <InlineTitle
            title={headerTitle!}
            subtitle={headerSubtitle}
            scrollY={scrollY}
            shouldAnimateVisuals={shouldAnimateVisuals}
          />
          {children}
        </>
      );
    }

    // Add parallax header if enabled
    if (parallax && parallaxHeader) {
      content = (
        <>
          <ParallaxHeader
            height={parallaxHeight}
            scrollY={scrollY}
            fadeOut={parallaxFadeOut}
            shouldAnimateVisuals={shouldAnimateVisuals}
          >
            {parallaxHeader}
          </ParallaxHeader>
          {content}
        </>
      );
    }

    // Wrap in ScrollView if requested
    if (scroll) {
      const refreshControl = onRefresh ? (
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={refreshIndicatorColor || theme.colors.interactive.primary}
          colors={[refreshIndicatorColor || theme.colors.interactive.primary]}
          progressBackgroundColor={refreshBackgroundColor || theme.colors.surface.primary}
        />
      ) : undefined;

      content = (
        <AnimatedScrollView
          showsVerticalScrollIndicator={showsNativeScrollIndicator}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
          bounces={bounces}
          refreshControl={refreshControl}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onContentSizeChange={handleContentSizeChange}
          onLayout={handleLayout}
          {...scrollProps}
        >
          {content}
        </AnimatedScrollView>
      );
    }

    // Wrap in Pressable for keyboard dismissal
    if (keyboard && dismissKeyboardOnTap) {
      content = (
        <Pressable
          onPress={Keyboard.dismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss keyboard"
          accessible={false}
          style={styles.keyboardDismiss}
        >
          {content}
        </Pressable>
      );
    }

    // Wrap in KeyboardAvoidingView
    if (keyboard) {
      content = (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={keyboardOffset}
          style={{ flex: 1 }}
        >
          {content}
        </KeyboardAvoidingView>
      );
    }

    return (
      <View style={{ flex: 1, backgroundColor: contentBg }} accessible={false}>
        {/* Status bar area - uses content bg for inline, header bg for traditional */}
        <View
          style={{
            height: insets.top,
            backgroundColor:
              effectiveHeaderStyle === 'inline'
                ? contentBg
                : hasHeader
                  ? headerBackground
                  : contentBg,
          }}
        />
        {showStatusBar && (
          <StatusBar
            barStyle={barStyle}
            backgroundColor={
              effectiveHeaderStyle === 'inline'
                ? contentBg
                : hasHeader
                  ? headerBackground
                  : contentBg
            }
            translucent={Platform.OS === 'android'}
          />
        )}

        {/* Header */}
        {hasHeader && (
          <View
            style={
              effectiveHeaderStyle === 'inline'
                ? {
                    ...styles.inlineHeaderOverlay,
                    top: insets.top,
                    width: '100%',
                    height: HEADER_HEIGHT,
                  }
                : undefined
            }
          >
            <Header
              title={showTitleInHeader ? headerTitle : undefined}
              subtitle={showTitleInHeader ? headerSubtitle : undefined}
              showBack={shouldShowBack}
              onBack={handleBack}
              backIcon={backIcon}
              rightActions={headerActions}
              titleAlign={titleAlign}
              leftContent={headerLeft}
              variant={effectiveHeaderStyle === 'inline' ? 'transparent' : effectiveHeaderVariant}
              noShadow={true}
              customBg={effectiveHeaderStyle === 'inline' ? 'transparent' : headerBg}
              largeTitle={largeTitle}
              scrollY={scrollY}
              animation={effectiveHeaderStyle === 'inline' ? 'none' : headerAnimation}
              animationThreshold={headerAnimationThreshold}
              shouldAnimateVisuals={shouldAnimateVisuals}
              reduceTransparency={reduceTransparency}
            />
          </View>
        )}

        {/* Content */}
        <SafeAreaView
          style={[{ flex: 1, backgroundColor: contentBg }, style]}
          edges={edges}
          {...rest}
        >
          {/* Edge Fade Top */}
          {edgeFade && edgeFadeTop && scroll && (
            <EdgeFade height={edgeFadeHeight} position="top" scrollY={scrollY} />
          )}

          {content}

          {/* Edge Fade Bottom */}
          {edgeFade && edgeFadeBottom && scroll && (
            <EdgeFade height={edgeFadeHeight} position="bottom" scrollY={scrollY} />
          )}

          {/* Scroll Progress Indicator */}
          {showScrollIndicator && scroll && contentHeight > containerHeight && (
            <ScrollIndicator
              scrollY={scrollY}
              contentHeight={contentHeight}
              containerHeight={containerHeight}
              gradient={scrollIndicatorGradient}
              height={scrollIndicatorHeight}
              position={scrollIndicatorPosition}
            />
          )}

          {/* Custom Pull to Refresh Indicator */}
          {customRefreshIndicator && onRefresh && (
            <CustomRefreshIndicator
              refreshing={refreshing}
              pullProgress={pullProgress}
              color={refreshIndicatorColor}
              shouldAnimateVisuals={shouldAnimateVisuals}
            />
          )}
        </SafeAreaView>

        {/* Bottom safe area for devices with home indicator */}
        <View
          style={{
            height: insets.bottom,
            backgroundColor: contentBg,
          }}
        />

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <BlurView
              intensity={reduceTransparency ? 0 : 40}
              tint={theme.isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[styles.loadingContainer, { backgroundColor: theme.colors.surface.elevated }]}
            >
              <ActivityIndicator
                size="large"
                color={theme.colors.interactive.primary}
                accessibilityRole="progressbar"
                accessibilityLabel={loadingMessage || 'Loading'}
              />
              {loadingMessage && (
                <Text
                  variant="body"
                  color={theme.colors.text.primary}
                  style={{ marginTop: spacing[3] }}
                >
                  {loadingMessage}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>
    );
  }
);

SafeView.displayName = 'SafeView';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  headerLeft: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRight: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerPlaceholder: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
  },
  keyboardDismiss: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: componentTokens.screen.overlayLayer,
  },
  loadingContainer: {
    padding: spacing[6],
    borderRadius: componentTokens.screen.loadingContainerRadius,
    alignItems: 'center',
    ...shadows.lg,
  },
  customRefreshContainer: {
    ...StyleSheet.absoluteFillObject,
    top: componentTokens.screen.customRefreshTopOffset,
    bottom: undefined,
    alignItems: 'center',
    zIndex: componentTokens.screen.headerLayer,
  },
  inlineHeaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    bottom: undefined,
    zIndex: componentTokens.screen.headerLayer,
  },
  absoluteHorizontalOverlay: {
    ...StyleSheet.absoluteFillObject,
    top: undefined,
    bottom: undefined,
  },
  overlayTop: {
    top: 0,
  },
  overlayBottom: {
    bottom: 0,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default SafeView;
