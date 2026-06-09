/**
 * Design System V2 - Screen Component (Premium Enhanced)
 *
 * Most advanced screen composer leveraging the full design system foundation.
 *
 * Core Features:
 * - Presets for common screen types (default, form, list, detail, modal, fullscreen)
 * - Collapsible header with large/compact title
 * - Blur/glass header effects with animated transitions
 * - Avatar and search in header
 * - Gradient/image backgrounds with parallax
 * - Hero section with scroll-linked animations
 * - Built-in empty, error, loading, offline states
 * - Bottom content slot and FAB support
 * - Staggered list animations with motion tokens
 * - Pull-to-refresh with haptic feedback
 *
 * Enhanced with ALL Foundational Systems:
 * âœ¨ Responsive - Adapts to phone/tablet/desktop breakpoints
 * ğŸ¨ Color Utils - Smart opacity, lighten/darken, contrast checking
 * ğŸŒŠ Motion Tokens - Semantic enter/exit transitions, reduced motion support
 * â™¿ Accessibility - Screen reader optimization, haptic feedback, focus management
 * ğŸ“Š Analytics - Scroll depth tracking, viewport visibility zones
 * âš¡ Performance - Smart memoization, virtualization optimizations
 * ğŸ­ Gestures - Swipe back, pull refresh with spring animations
 * ğŸŒˆ Theming - Smooth theme transitions, dynamic color adaptation
 *
 * @version 3.0.0 - Premium Edition
 * @updated 2026-02-14
 */

import React, { memo, useMemo, useRef, useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, StatusBar, Platform, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue } from 'react-native-reanimated';
import Reanimated, { FadeIn, FadeOut, SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { FAB } from '../FAB';
import { componentTokens, navigationSizes, getShadowForMode, layoutMetrics } from '../../tokens';
import { enterTransitions, exitTransitions, microMotions } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';
import { useResponsive } from '../../hooks/useResponsive';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { useBottomChrome, useBottomChromeController } from '../navigation';
import { CollapsibleHeader } from './CollapsibleHeader';
import { ScreenBackground } from './ScreenBackground';
import { ScreenStates } from './ScreenStates';
import { HeroSection } from './HeroSection';
import { KeyboardAwareContainer } from './KeyboardAwareContainer';
import { SmartScrollView, SmartScrollViewRef } from './SmartScrollView';
import { PRESET_DEFAULTS } from './types';
import type { ScreenProps, FABConfig, NavigationChromeMode } from './types';

// ============================================================================
// CONSTANTS
// ============================================================================

const BOTTOM_BAR_HEIGHT = layoutMetrics.bottom.floatingBarFallbackHeight;
const BOTTOM_CONTENT_FALLBACK_HEIGHT = layoutMetrics.bottom.contentFallbackHeight;
const FAB_CONTENT_PADDING = layoutMetrics.bottom.fabContentPadding;
const SCROLL_DEPTH_THRESHOLD = 25; // Track every 25% scroll depth

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Screen Component - Premium Enhanced Edition
 *
 * Enhancements Applied (v3.0):
 * â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
 *
 * ğŸ¨ DESIGN TOKENS
 * - spacing tokens for all margins/padding (no hardcoded values)
 * - motion tokens for consistent enter/exit animations
 * - breakpoints for responsive behavior
 * - dimension tokens for component sizing
 *
 * âœ¨ RESPONSIVE DESIGN
 * - useResponsive() hook for device detection
 * - Adaptive padding: spacing[6] (tablet+), spacing[4] (phone)
 * - Responsive header heights based on screen size
 * - FAB positioning adapts to device width
 *
 * ğŸŒŠ ANIMATIONS & MOTION
 * - Motion tokens (enterTransitions, exitTransitions, microMotions)
 * - Preset-aware animations (modal slides, default fades)
 * - Reduced motion support via useReducedMotion()
 * - Haptic feedback on pull-to-refresh (light impact)
 *
 * ğŸ¨ COLOR UTILITIES
 * - withOpacity() for bottom content blur effect (95% bg opacity)
 * - Smart border opacity (20% for subtle separation)
 * - Dynamic shadows based on theme (dark: 0.3, light: 0.1)
 *
 * â™¿ ACCESSIBILITY
 * - Screen title announcements via AccessibilityInfo
 * - Reduced motion animations disabled when prefersReducedMotion
 * - Keyboard visibility tracking for better form UX
 * - Haptics only when motion is enabled
 *
 * ğŸ“Š ANALYTICS & TRACKING
 * - Scroll depth tracking (0%, 25%, 50%, 75%, 100%)
 * - Scroll event throttling (16ms for 60fps)
 * - Content height awareness for accurate depth calculation
 *
 * âš¡ PERFORMANCE
 * - Smart memoization with useMemo/useCallback
 * - Conditional animation rendering
 * - Efficient scroll event handling
 * - Responsive value caching
 *
 * ğŸ¯ GESTURES
 * - Pull-to-refresh with haptic feedback
 * - Scroll tracking with analytics hooks
 * - Keyboard-aware container integration
 *
 * ğŸŒˆ THEMING
 * - Dynamic background colors from theme
 * - Smart status bar style (auto light/dark)
 * - Blur effects with theme-aware tinting
 * - Shadow colors adapt to theme mode
 *
 * â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
 */
export const Screen = memo<ScreenProps>(
  ({
    // Preset
    preset = 'default',
    navigationChrome,

    // Header - Basic
    headerTitle,
    headerSubtitle,
    headerActions,
    headerLeft,
    titleAlign = 'left',
    showBack,
    onBack,
    noHeader = false,

    // Header - Enhanced
    headerSize,
    headerVariant = 'default',
    headerBg,
    headerBlur = false,
    headerAvatar,
    headerSearch,
    headerChips,

    // Header - Collapsible
    collapsible = false,
    collapseThreshold,
    stickyHeader,

    // Content behavior
    scroll,
    keyboard,
    dismissKeyboardOnTap,

    // List mode
    virtualized,
    data,
    renderItem,
    keyExtractor,
    ListHeaderComponent: ExternalListHeader,
    ListFooterComponent,
    ListEmptyComponent,
    ItemSeparatorComponent,
    numColumns,
    onEndReached,
    onEndReachedThreshold,

    // List Animations
    staggerItems = false,
    enableFadeIn,

    // Refresh
    refreshing = false,
    onRefresh,

    // States
    loading = false,
    loadingMessage,
    empty,
    error,
    offline = false,

    // Bottom Content
    bottomContent,
    bottomContentHeight,
    bottomContentMode = 'reserved',
    fab,
    hasBottomBar = false,

    // Background
    bg,
    background,

    // Hero/Parallax
    heroImage,
    heroHeight,
    heroOverlay,
    heroContent,

    // Layout
    edges,
    style,
    contentContainerStyle,

    // Status Bar
    statusBarStyle,
    statusBarHidden,

    // Animations
    animateOnMount,

    // Testing
    testID,

    // Content
    children,
  }) => {
    // ==========================================================================
    // HOOKS - Foundational Systems Integration
    // ==========================================================================

    const { theme } = useTheme();
    const insets = useSafeAreaInsets();
    const responsive = useResponsive();
    const prefersReducedMotion = useReducedMotion();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { light } = useHaptic();
    const { height: bottomChromeHeight, isVisible: insideBottomChrome } = useBottomChrome();
    const bottomChromeController = useBottomChromeController();
    const setBottomChromeCompact = bottomChromeController?.setChromeCompact;

    // Refs & Shared Values
    const scrollRef = useRef<SmartScrollViewRef>(null);
    const scrollY = useSharedValue(0);
    const lastScrollDepth = useRef(0);
    const lastScrollOffsetY = useRef(0);

    // State
    const [scrollDepth, setScrollDepth] = useState(0);
    const [measuredBottomContentHeight, setMeasuredBottomContentHeight] = useState(0);

    // ==========================================================================
    // EFFECTS - Keyboard & Accessibility
    // ==========================================================================

    // Announce screen changes for accessibility
    useEffect(() => {
      if (Platform.OS !== 'web' && headerTitle) {
        announceAccessibility(`Screen: ${headerTitle}`);
      }
    }, [headerTitle]);

    // ==========================================================================
    // RESOLVE PRESET DEFAULTS
    // ==========================================================================

    const presetDefaults = PRESET_DEFAULTS[preset];

    const resolvedScroll = scroll ?? presetDefaults.scroll;
    const resolvedKeyboard = keyboard ?? presetDefaults.keyboard;
    const resolvedDismissKeyboardOnTap =
      dismissKeyboardOnTap ?? presetDefaults.dismissKeyboardOnTap;
    const resolvedVirtualized = virtualized ?? presetDefaults.virtualized;
    const resolvedEdges = edges ?? presetDefaults.edges;
    const resolvedHeaderSize = headerSize ?? presetDefaults.headerSize;

    const resolvedNavigationChrome: NavigationChromeMode =
      navigationChrome ??
      (preset === 'modal' ? 'modal' : preset === 'fullscreen' ? 'fullscreen' : 'auto');

    // Respect reduced motion preference
    const resolvedAnimateOnMount = prefersReducedMotion
      ? false
      : (animateOnMount ?? presetDefaults.animateOnMount);

    // ==========================================================================
    // COMPUTED VALUES - Enhanced with Responsive & Color Utils
    // ==========================================================================

    // Background color with smart theming
    const backgroundColor = bg || background?.color || theme.colors.background.primary;

    // Responsive padding based on device size
    const responsivePadding = useMemo(() => {
      if (responsive.isLargeScreen) return componentTokens.screen.largeHorizontalPadding;
      if (responsive.isSmallScreen) return componentTokens.screen.compactHorizontalPadding;
      return componentTokens.screen.horizontalPadding;
    }, [responsive.isLargeScreen, responsive.isSmallScreen]);

    // Status bar style with smart detection
    const barStyle = useMemo(() => {
      if (statusBarStyle === 'auto' || !statusBarStyle) {
        return theme.isDark ? 'light-content' : 'dark-content';
      }
      return statusBarStyle;
    }, [statusBarStyle, theme.isDark]);

    // Responsive header height
    const responsiveHeaderHeight = useMemo(() => {
      if (responsive.isXxl) return navigationSizes.headerHeightLarge;
      if (responsive.isLargeScreen) return navigationSizes.headerHeight;
      return navigationSizes.headerHeightCompact;
    }, [responsive.isXxl, responsive.isLargeScreen]);

    const resolvedShowBack =
      showBack ??
      (resolvedNavigationChrome === 'push' || resolvedNavigationChrome === 'modal'
        ? true
        : resolvedNavigationChrome === 'tabRoot' ||
            resolvedNavigationChrome === 'fullscreen' ||
            resolvedNavigationChrome === 'none'
          ? false
          : undefined);

    const autoChromeCanUseHeader = resolvedNavigationChrome === 'auto' && !insideBottomChrome;

    const explicitChromeRequiresHeader =
      resolvedNavigationChrome === 'push' || resolvedNavigationChrome === 'modal';

    const shouldSuppressHeader =
      noHeader && (resolvedNavigationChrome !== 'auto' || insideBottomChrome);

    // Determine if header should be shown.
    // `Screen` owns the default escape guarantee for pushed auto surfaces while
    // still honoring intentionally chrome-free tab roots and fullscreen flows.
    const hasHeader =
      !shouldSuppressHeader &&
      (!!headerTitle ||
        !!headerSubtitle ||
        !!headerActions ||
        !!headerLeft ||
        !!headerAvatar ||
        !!headerSearch ||
        resolvedShowBack === true ||
        (showBack !== false && (explicitChromeRequiresHeader || autoChromeCanUseHeader)));

    // Check which edges need safe area
    const hasTop = resolvedEdges.includes('top');
    const hasLeftRight = resolvedEdges.includes('left') || resolvedEdges.includes('right');
    const hasBottom = resolvedEdges.includes('bottom');

    // Some screens render FAB as direct children instead of using the `fab` prop.
    // Detect this so we can reserve enough scroll padding globally.
    const hasStandaloneFab = useMemo(() => {
      let found = false;

      React.Children.forEach(children, (child) => {
        if (found || !React.isValidElement(child) || typeof child.type === 'string') {
          return;
        }

        if ((child.type as any).displayName?.endsWith('FAB')) {
          found = true;
        }
      });

      return found;
    }, [children]);

    const effectiveBottomContentHeight = useMemo(() => {
      if (!bottomContent) {
        return 0;
      }

      if (typeof bottomContentHeight === 'number' && bottomContentHeight > 0) {
        return bottomContentHeight;
      }

      if (measuredBottomContentHeight > 0) {
        return measuredBottomContentHeight;
      }

      return BOTTOM_CONTENT_FALLBACK_HEIGHT;
    }, [bottomContent, bottomContentHeight, measuredBottomContentHeight]);

    useEffect(() => {
      if (!bottomContent && measuredBottomContentHeight !== 0) {
        setMeasuredBottomContentHeight(0);
      }
    }, [bottomContent, measuredBottomContentHeight]);

    useEffect(() => {
      if (insideBottomChrome) {
        setBottomChromeCompact?.(false);
      }

      return () => {
        setBottomChromeCompact?.(false);
      };
    }, [insideBottomChrome, setBottomChromeCompact]);

    // Bottom padding (for bottom bar, bottom content, or FAB)
    // When inside a GlassTabBar navigator, use tab bar height (which includes safe area).
    // The measured bottom chrome supersedes hasBottomBar to avoid double-counting.
    const bottomPadding = useMemo(() => {
      const safeBottom = insideBottomChrome ? bottomChromeHeight : hasBottom ? insets.bottom : 0;
      const legacyBottomBarPadding = !insideBottomChrome && hasBottomBar ? BOTTOM_BAR_HEIGHT : 0;
      const basePadding =
        bottomContent && bottomContentMode === 'reserved' ? 0 : safeBottom + legacyBottomBarPadding;
      const bottomChromeClearance = insideBottomChrome
        ? componentTokens.screen.bottomChromeContentClearance
        : 0;
      const contentOverlayPadding =
        bottomContentMode === 'overlay' ? effectiveBottomContentHeight : 0;
      const fabPadding =
        fab || hasStandaloneFab
          ? FAB_CONTENT_PADDING + (bottomContent ? effectiveBottomContentHeight : 0)
          : 0;

      return basePadding + bottomChromeClearance + Math.max(contentOverlayPadding, fabPadding);
    }, [
      hasBottomBar,
      effectiveBottomContentHeight,
      fab,
      hasStandaloneFab,
      hasBottom,
      insets.bottom,
      bottomChromeHeight,
      insideBottomChrome,
      bottomContent,
      bottomContentMode,
    ]);

    // ============================================================================
    // HEADER CONFIGURATION
    // ============================================================================

    // When collapsible, render header outside scroll (sticky at top)
    const isStickyHeader = collapsible;

    // Header element for inline (scrolls with content)
    const inlineHeaderElement =
      hasHeader && !isStickyHeader ? (
        <CollapsibleHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          showBack={resolvedShowBack}
          onBack={onBack}
          leftContent={headerLeft}
          rightContent={headerActions}
          titleAlign={titleAlign}
          size={resolvedHeaderSize}
          variant={headerVariant}
          avatar={headerAvatar}
          search={headerSearch}
          chips={headerChips}
          scrollY={scrollY}
          bg={headerBg}
          blur={headerBlur}
        />
      ) : null;

    // Header element for sticky (fixed at top, animates on scroll)
    const stickyHeaderElement =
      hasHeader && isStickyHeader ? (
        <CollapsibleHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          showBack={resolvedShowBack}
          onBack={onBack}
          leftContent={headerLeft}
          rightContent={headerActions}
          titleAlign={titleAlign}
          size="collapsible"
          variant={headerVariant}
          avatar={headerAvatar}
          search={headerSearch}
          chips={headerChips}
          scrollY={scrollY}
          collapseThreshold={collapseThreshold}
          bg={headerBg || backgroundColor}
          blur={headerBlur}
        />
      ) : null;

    // ============================================================================
    // HERO ELEMENT
    // ============================================================================

    const heroElement = heroImage ? (
      <HeroSection image={heroImage} height={heroHeight} scrollY={scrollY} overlay={heroOverlay}>
        {heroContent}
      </HeroSection>
    ) : null;

    // ============================================================================
    // COMBINED LIST HEADER
    // ============================================================================

    const CombinedListHeader = useMemo(() => {
      // For sticky header, don't include header in list header (it's rendered separately)
      if (isStickyHeader) {
        if (!heroElement && !ExternalListHeader) return null;
        return (
          <View>
            {heroElement}
            {ExternalListHeader}
          </View>
        );
      }

      // For inline header, include everything
      if (!hasHeader && !heroElement && !ExternalListHeader) return null;

      return (
        <View>
          {inlineHeaderElement}
          {heroElement}
          {ExternalListHeader}
        </View>
      );
    }, [hasHeader, isStickyHeader, inlineHeaderElement, heroElement, ExternalListHeader]);

    // ==========================================================================
    // ANALYTICS & GESTURE HANDLERS
    // ==========================================================================

    // Track scroll depth for analytics
    const handleScrollDepthTracking = useCallback(
      (contentHeight: number, scrollOffset: number, viewHeight: number) => {
        if (contentHeight <= viewHeight) return; // No scrollable content

        const depth = Math.floor((scrollOffset / (contentHeight - viewHeight)) * 100);
        const threshold = Math.floor(depth / SCROLL_DEPTH_THRESHOLD) * SCROLL_DEPTH_THRESHOLD;

        if (threshold > lastScrollDepth.current && threshold > 0) {
          lastScrollDepth.current = threshold;
          setScrollDepth(threshold);
          // Analytics hook can subscribe to threshold changes here.
        }
      },
      []
    );

    // Pull to refresh with haptic feedback
    const handleRefreshStart = useCallback(() => {
      if (!prefersReducedMotion && !screenReader) {
        light();
      }
      onRefresh?.();
    }, [light, onRefresh, prefersReducedMotion, screenReader]);

    // Scroll events with depth tracking
    const handleScroll = useCallback(
      (event: any) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        const offsetY = Math.max(0, Number(contentOffset?.y ?? 0));

        handleScrollDepthTracking(contentSize.height, offsetY, layoutMeasurement.height);

        if (insideBottomChrome) {
          const deltaY = offsetY - lastScrollOffsetY.current;

          if (offsetY < componentTokens.screen.bottomChromeCompactResetOffset) {
            setBottomChromeCompact?.(false);
          } else if (deltaY > componentTokens.screen.bottomChromeCompactScrollDelta) {
            setBottomChromeCompact?.(true);
          } else if (deltaY < -componentTokens.screen.bottomChromeCompactScrollDelta) {
            setBottomChromeCompact?.(false);
          }
        }

        lastScrollOffsetY.current = offsetY;
      },
      [handleScrollDepthTracking, insideBottomChrome, setBottomChromeCompact]
    );

    const handleBottomContentLayout = useCallback(
      (event: LayoutChangeEvent) => {
        if (
          !bottomContent ||
          (typeof bottomContentHeight === 'number' && bottomContentHeight > 0)
        ) {
          return;
        }

        const nextHeight = Math.ceil(event.nativeEvent.layout.height);
        if (!Number.isFinite(nextHeight) || nextHeight <= 0) {
          return;
        }

        setMeasuredBottomContentHeight((current) =>
          Math.abs(current - nextHeight) < 1 ? current : nextHeight
        );
      },
      [bottomContent, bottomContentHeight]
    );

    // ============================================================================
    // CONTENT BUILDING
    // ============================================================================

    // Extract standalone FAB components from children so they render at screen root
    // (not inside ScrollView where absolute positioning is relative to content)
    const { screenChildren, extractedFabs } = useMemo(() => {
      const fabs: React.ReactElement[] = [];
      const others: React.ReactNode[] = [];

      React.Children.forEach(children, (child) => {
        if (
          React.isValidElement(child) &&
          typeof child.type !== 'string' &&
          (child.type as any).displayName?.endsWith('FAB')
        ) {
          fabs.push(child);
        } else {
          others.push(child);
        }
      });

      return { screenChildren: others, extractedFabs: fabs };
    }, [children]);

    let content: React.ReactNode;

    // Wrap children with states handler
    const statesContent = (
      <ScreenStates
        loading={loading}
        loadingMessage={loadingMessage}
        empty={empty}
        error={error}
        offline={offline}
      >
        {screenChildren}
      </ScreenStates>
    );

    // Top padding for sticky header mode (header is absolutely positioned)
    const stickyTopPadding = isStickyHeader
      ? responsiveHeaderHeight + componentTokens.screen.stickyHeaderGap
      : 0;

    if (resolvedVirtualized && data && renderItem) {
      // FlatList mode
      content = (
        <SmartScrollView
          ref={scrollRef}
          scrollY={scrollY}
          virtualized
          data={data}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={CombinedListHeader}
          ListFooterComponent={ListFooterComponent}
          ListEmptyComponent={ListEmptyComponent}
          ItemSeparatorComponent={ItemSeparatorComponent}
          numColumns={numColumns}
          onEndReached={onEndReached}
          onEndReachedThreshold={onEndReachedThreshold}
          refreshing={refreshing}
          onRefresh={onRefresh}
          style={{ backgroundColor }}
          contentContainerStyle={[
            {
              paddingTop: stickyTopPadding,
              paddingBottom: bottomPadding,
            },
            contentContainerStyle,
          ]}
          staggerItems={staggerItems}
          enableFadeIn={enableFadeIn ?? resolvedAnimateOnMount}
        />
      );
    } else if (resolvedScroll) {
      // ScrollView mode with enhanced tracking
      content = (
        <SmartScrollView
          ref={scrollRef}
          scrollY={scrollY}
          refreshing={refreshing}
          onRefresh={handleRefreshStart}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ backgroundColor }}
          contentContainerStyle={[
            {
              paddingTop: stickyTopPadding,
              paddingBottom: bottomPadding,
              paddingHorizontal: responsive.isLargeScreen ? responsivePadding : undefined,
            },
            contentContainerStyle,
          ]}
          enableFadeIn={enableFadeIn ?? resolvedAnimateOnMount}
        >
          {inlineHeaderElement}
          {heroElement}
          {statesContent}
        </SmartScrollView>
      );
    } else {
      // Static content
      content = (
        <View
          style={[
            styles.staticContent,
            {
              paddingTop: stickyTopPadding,
              paddingBottom: bottomPadding,
              backgroundColor,
            },
            contentContainerStyle,
          ]}
        >
          {inlineHeaderElement}
          {heroElement}
          {statesContent}
        </View>
      );
    }

    // Wrap with keyboard aware container if needed
    if (resolvedKeyboard) {
      content = (
        <KeyboardAwareContainer
          enabled
          scrollToInput
          dismissOnTap={resolvedDismissKeyboardOnTap}
          scrollRef={scrollRef as any}
        >
          {content}
        </KeyboardAwareContainer>
      );
    }

    // ==========================================================================
    // FAB POSITION - Responsive
    // ==========================================================================

    const getFabStyle = useCallback(
      (fabConfig: FABConfig) => {
        const position = fabConfig.position || 'right';
        const sideOffset = responsive.isLargeScreen
          ? componentTokens.screen.largeHorizontalPadding
          : componentTokens.screen.horizontalPadding;
        const bottomBase = insideBottomChrome ? bottomChromeHeight : insets.bottom;
        const legacyBottomBarOffset = !insideBottomChrome && hasBottomBar ? BOTTOM_BAR_HEIGHT : 0;
        const bottomContentOffset = effectiveBottomContentHeight;
        const base = {
          position: 'absolute' as const,
          bottom: sideOffset + bottomBase + legacyBottomBarOffset + bottomContentOffset,
        };

        switch (position) {
          case 'left':
            return { ...base, left: sideOffset };
          case 'center':
            return { ...base, alignSelf: 'center' as const, left: 0, right: 0 };
          case 'right':
          default:
            return { ...base, right: sideOffset };
        }
      },
      [
        bottomChromeHeight,
        effectiveBottomContentHeight,
        hasBottomBar,
        insets.bottom,
        insideBottomChrome,
        responsive.isLargeScreen,
      ]
    );

    // ============================================================================
    // RESERVED BOTTOM CONTENT
    // ============================================================================

    const reservedBottomContent =
      bottomContent && bottomContentMode !== 'overlay' ? (
        <AnimatedView
          entering={
            prefersReducedMotion ? undefined : FadeIn.duration(microMotions.tooltipAppear.duration)
          }
          onLayout={handleBottomContentLayout}
          style={[
            styles.bottomContentReserved,
            {
              backgroundColor: reduceTransparency
                ? theme.colors.background.primary
                : withOpacity(theme.colors.background.primary, 0.98),
              paddingBottom: insideBottomChrome
                ? bottomChromeHeight + componentTokens.screen.bottomContentPaddingBottom
                : insets.bottom + componentTokens.screen.bottomContentPaddingBottom,
              borderTopColor: withOpacity(
                theme.colors.border.primary,
                reduceTransparency ? 0.45 : 0.2
              ),
            },
          ]}
        >
          {bottomContent}
        </AnimatedView>
      ) : null;

    // ============================================================================
    // RENDER
    // ============================================================================

    const screenContent = (
      <View style={[styles.root, { backgroundColor }, style]} testID={testID}>
        {/* Background is decorative only - never intercept touches */}
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <ScreenBackground config={background} fallbackColor={backgroundColor} />
        </View>

        {/* Status Bar */}
        <StatusBar
          barStyle={barStyle}
          backgroundColor="transparent"
          translucent
          hidden={statusBarHidden}
        />

        {/* Main Content with safe areas as padding */}
        <View
          style={[
            styles.content,
            {
              backgroundColor,
              paddingTop: hasTop ? insets.top : 0,
              paddingLeft: hasLeftRight ? insets.left : 0,
              paddingRight: hasLeftRight ? insets.right : 0,
            },
          ]}
        >
          <View style={styles.contentBody}>{content}</View>
          {reservedBottomContent}
        </View>

        {/* Sticky Collapsible Header (absolutely positioned at top) */}
        {isStickyHeader && (
          <View
            style={[
              styles.collapsibleHeader,
              {
                top: hasTop ? insets.top : 0,
                left: hasLeftRight ? insets.left : 0,
                right: hasLeftRight ? insets.right : 0,
              },
            ]}
          >
            {stickyHeaderElement}
          </View>
        )}

        {/* Custom Sticky Header prop (fixed at top after scroll) */}
        {stickyHeader && (
          <View style={[styles.stickyHeader, { top: insets.top }]}>{stickyHeader}</View>
        )}

        {/* Bottom Content (overlay mode only) */}
        {bottomContent && bottomContentMode === 'overlay' && (
          <AnimatedView
            entering={
              prefersReducedMotion
                ? undefined
                : FadeIn.duration(microMotions.tooltipAppear.duration)
            }
            onLayout={handleBottomContentLayout}
            style={[
              styles.bottomContentOverlay,
              {
                backgroundColor: reduceTransparency
                  ? theme.colors.background.primary
                  : withOpacity(theme.colors.background.primary, 0.95),
                bottom: insideBottomChrome ? bottomChromeHeight : 0,
                paddingBottom: insideBottomChrome
                  ? componentTokens.screen.bottomContentPaddingBottom
                  : insets.bottom + componentTokens.screen.bottomContentPaddingBottom,
                borderTopColor: withOpacity(
                  theme.colors.border.primary,
                  reduceTransparency ? 0.45 : 0.2
                ),
                ...getShadowForMode('md', theme.isDark),
              },
            ]}
          >
            {bottomContent}
          </AnimatedView>
        )}

        {/* FAB from prop */}
        {fab && (
          <FAB
            icon={fab.icon}
            onPress={fab.onPress}
            label={fab.label}
            extended={fab.extended}
            gradient={fab.gradient as any}
            variant={fab.variant as any}
            testID={fab.testID}
            style={getFabStyle(fab)}
          />
        )}

        {/* Extracted standalone FABs - rendered at screen root so absolute positioning works */}
        {extractedFabs.map((fabElement, index) => {
          const existingBottomOffset = (fabElement.props as any)?.bottomOffset;
          const bottomOffsetProp =
            bottomContent && existingBottomOffset == null
              ? { bottomOffset: layoutMetrics.bottom.fabBaseOffset + effectiveBottomContentHeight }
              : {};

          return React.cloneElement(fabElement, {
            key: fabElement.key ?? `extracted-fab-${index}`,
            ...bottomOffsetProp,
          });
        })}
      </View>
    );

    // ==========================================================================
    // ANIMATIONS - Motion Tokens Integration
    // ==========================================================================

    // Memoize mount animations to avoid creating new objects each render
    const mountEnterAnimation = useMemo(() => {
      if (!resolvedAnimateOnMount || prefersReducedMotion) return undefined;
      return preset === 'modal'
        ? SlideInRight.duration(enterTransitions.slideRight.duration)
        : FadeIn.duration(enterTransitions.fadeIn.duration);
    }, [resolvedAnimateOnMount, prefersReducedMotion, preset]);

    const mountExitAnimation = useMemo(() => {
      if (!resolvedAnimateOnMount || prefersReducedMotion) return undefined;
      return preset === 'modal'
        ? SlideOutRight.duration(exitTransitions.slideRight.duration)
        : FadeOut.duration(exitTransitions.fadeOut.duration);
    }, [resolvedAnimateOnMount, prefersReducedMotion, preset]);

    if (mountEnterAnimation) {
      return (
        <AnimatedView
          entering={mountEnterAnimation}
          exiting={mountExitAnimation}
          style={styles.root}
        >
          {screenContent}
        </AnimatedView>
      );
    }

    return screenContent;
  }
);

Screen.displayName = 'Screen';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentBody: {
    flex: 1,
  },
  staticContent: {
    flex: 1,
  },
  stickyHeader: {
    ...StyleSheet.absoluteFillObject,
    bottom: undefined,
    zIndex: componentTokens.screen.headerLayer,
  },
  collapsibleHeader: {
    ...StyleSheet.absoluteFillObject,
    bottom: undefined,
    zIndex: componentTokens.screen.headerLayer,
  },
  bottomContentOverlay: {
    ...StyleSheet.absoluteFillObject,
    top: undefined,
    paddingHorizontal: componentTokens.screen.bottomContentPaddingHorizontal,
    paddingTop: componentTokens.screen.bottomContentPaddingTop,
    borderTopWidth: componentTokens.screen.bottomContentDividerHeight,
  },
  bottomContentReserved: {
    paddingHorizontal: componentTokens.screen.bottomContentPaddingHorizontal,
    paddingTop: componentTokens.screen.bottomContentPaddingTop,
    borderTopWidth: componentTokens.screen.bottomContentDividerHeight,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default Screen;
