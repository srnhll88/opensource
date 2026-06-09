/**
 * Design System V2 - DynamicHeader Component
 *
 * Responsive, scroll-aware header with multiple variants.
 *
 * Features:
 * - Responsive height based on device type and font scale
 * - Title and subtitle support
 * - Auto back button detection
 * - Left and right content slots
 * - Multiple variants (default, transparent, blur, glass)
 * - Hide on scroll animation
 * - Scroll-aware blur intensity
 *
 * @version 1.0.0
 */

import React, { memo, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import Reanimated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { Text } from '../Text';
import { IconButton } from '../IconButton';
import { componentTokens, spacing, touchTargets } from '../../tokens';
import { semanticShadows } from '../../tokens';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';
import { useScreenSafe } from './ScreenProvider';
import type { DynamicHeaderProps } from './types';

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_HEADER_HEIGHT = 56;
const DEFAULT_HIDE_THRESHOLD = 100;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// COMPONENT
// ============================================================================

export const DynamicHeader = memo<DynamicHeaderProps>(
  ({
    title,
    subtitle,
    showBack,
    onBack,
    backIcon = 'arrow-left',
    leftContent,
    rightContent,
    variant = 'default',
    titleAlign = 'center',
    bg,
    scrollY,
    hideOnScroll = false,
    hideThreshold = DEFAULT_HIDE_THRESHOLD,
    height: customHeight,
  }) => {
    const { theme } = useTheme();
    const { reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
    const navigation = useNavigation();
    const screenContext = useScreenSafe();

    // Use responsive height from context or fallback
    const headerHeight = customHeight ?? screenContext?.headerHeight ?? DEFAULT_HEADER_HEIGHT;

    // Auto-detect if we can go back
    const canGoBack = useNavigationState((navState) => navState?.routes?.length > 1);
    const shouldShowBack = showBack ?? canGoBack;

    // ============================================================================
    // HANDLERS
    // ============================================================================

    const handleBack = useCallback(() => {
      if (onBack) {
        onBack();
      } else if (navigation.canGoBack()) {
        navigation.goBack();
      }
    }, [onBack, navigation]);

    // ============================================================================
    // STYLES
    // ============================================================================

    // Background color based on variant
    const backgroundColor = useMemo(() => {
      if (bg) return bg;
      switch (variant) {
        case 'transparent':
        case 'blur':
        case 'glass':
          return 'transparent';
        default:
          return theme.colors.surface.primary;
      }
    }, [variant, bg, theme]);

    // Shadow styles
    const shadowStyles = useMemo(() => {
      if (variant === 'transparent' || variant === 'blur' || variant === 'glass') {
        return {};
      }
      return semanticShadows.header;
    }, [variant]);

    // Container style
    const containerStyle = useMemo(
      () => ({
        height: headerHeight,
        backgroundColor,
        ...shadowStyles,
        zIndex: componentTokens.screen.headerLayer,
      }),
      [headerHeight, backgroundColor, shadowStyles]
    );

    // Content style
    const contentStyle = useMemo(
      () => ({
        height: headerHeight,
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        paddingHorizontal: spacing[4],
      }),
      [headerHeight]
    );

    // ============================================================================
    // ANIMATIONS
    // ============================================================================

    // Hide on scroll animation
    const animatedContainerStyle = useAnimatedStyle(() => {
      if (!hideOnScroll || !scrollY || reduceMotion) return {};

      const translateY = interpolate(
        scrollY.value,
        [0, hideThreshold],
        [0, -headerHeight],
        Extrapolation.CLAMP
      );

      const opacity = interpolate(
        scrollY.value,
        [0, hideThreshold * 0.5],
        [1, 0],
        Extrapolation.CLAMP
      );

      return {
        transform: [{ translateY }],
        opacity,
      };
    }, [hideOnScroll, scrollY, hideThreshold, headerHeight, reduceMotion]);

    // Blur intensity animation (for blur/glass variants on scroll)
    const animatedBlurStyle = useAnimatedStyle(() => {
      if ((variant !== 'blur' && variant !== 'glass') || !scrollY || reduceMotion) {
        return { opacity: 1 };
      }

      // Increase blur as user scrolls
      const opacity = interpolate(scrollY.value, [0, 50], [0.6, 1], Extrapolation.CLAMP);

      return { opacity };
    }, [variant, scrollY, reduceMotion]);

    // ============================================================================
    // RENDER HELPERS
    // ============================================================================

    const renderBlurOverlay = () => {
      if (variant !== 'blur' && variant !== 'glass') return null;

      const intensity = variant === 'glass' ? 80 : 50;

      return (
        <AnimatedView
          style={[StyleSheet.absoluteFill, animatedBlurStyle]}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {reduceTransparency ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor:
                    variant === 'glass'
                      ? withOpacity(theme.colors.background.primary, theme.isDark ? 0.92 : 0.96)
                      : withOpacity(theme.colors.surface.primary, theme.isDark ? 0.88 : 0.94),
                },
              ]}
            />
          ) : (
            <BlurView
              intensity={intensity}
              tint={theme.isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          )}
          {variant === 'glass' && (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: withOpacity(
                    theme.isDark
                      ? theme.colors.background.overlay
                      : theme.colors.background.primary,
                    0.2
                  ),
                },
              ]}
            />
          )}
        </AnimatedView>
      );
    };

    const renderLeftSection = () => (
      <View style={styles.leftSection}>
        {leftContent ? (
          leftContent
        ) : shouldShowBack ? (
          <IconButton
            icon={backIcon}
            onPress={handleBack}
            size="md"
            variant="ghost"
            accessibilityLabel="Go back"
            accessibilityRole="button"
          />
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
    );

    const renderCenterSection = () => (
      <View
        style={[
          styles.centerSection,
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
    );

    const renderRightSection = () => (
      <View style={styles.rightSection}>{rightContent || <View style={styles.placeholder} />}</View>
    );

    // ============================================================================
    // RENDER
    // ============================================================================

    return (
      <AnimatedView style={[containerStyle, animatedContainerStyle]}>
        {renderBlurOverlay()}

        <View style={contentStyle}>
          {renderLeftSection()}
          {renderCenterSection()}
          {renderRightSection()}
        </View>
      </AnimatedView>
    );
  }
);

DynamicHeader.displayName = 'DynamicHeader';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  leftSection: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
  },
  rightSection: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  placeholder: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default DynamicHeader;
