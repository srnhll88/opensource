/**
 * Design System V2 - CollapsibleHeader Component
 *
 * Enhanced header with collapsible large title, blur effects, and avatar support.
 *
 * Features:
 * - Large title that collapses to compact on scroll
 * - Blur/glass effect background
 * - Avatar slot for profile picture
 * - Search bar integration
 * - Filter chips support
 *
 * @version 1.0.0
 */

import React, { memo, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import Reanimated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../theme';
import { Text } from '../Text';
import { IconButton } from '../IconButton';
import { Avatar } from '../Avatar';
import { SearchBar } from '../SearchBar';
import { spacing, touchTargets } from '../../tokens';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';
import type { HeaderSize, HeaderVariant, HeaderAvatarConfig, HeaderSearchConfig } from './types';

// ============================================================================
// TYPES
// ============================================================================

interface CollapsibleHeaderProps {
  // Basic
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: string;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  titleAlign?: 'left' | 'center';

  // Enhanced
  size?: HeaderSize;
  variant?: HeaderVariant;
  avatar?: HeaderAvatarConfig;
  search?: HeaderSearchConfig;
  chips?: React.ReactNode;

  // Animation
  scrollY?: SharedValue<number>;
  collapseThreshold?: number;

  // Styling
  bg?: string;
  blur?: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const COMPACT_HEIGHT = touchTargets.minimum;
const COLLAPSE_THRESHOLD = 50;

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// COMPONENT
// ============================================================================

export const CollapsibleHeader = memo<CollapsibleHeaderProps>(
  ({
    title,
    subtitle,
    showBack,
    onBack,
    backIcon = 'chevron-left',
    leftContent,
    rightContent,
    titleAlign = 'left',
    size = 'compact',
    variant = 'default',
    avatar,
    search,
    chips,
    scrollY,
    collapseThreshold = COLLAPSE_THRESHOLD,
    bg,
    blur = false,
  }) => {
    const { theme } = useTheme();
    const { reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
    const navigation = useNavigation();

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

    // Background color
    const backgroundColor = bg || theme.colors.background.primary;
    const isBlur = blur || variant === 'blur' || variant === 'glass';
    const isTransparent = variant === 'transparent';
    const isLarge = size === 'large' || size === 'collapsible';

    // ============================================================================
    // ANIMATED STYLES
    // ============================================================================

    const largeTitleStyle = useAnimatedStyle(() => {
      if (!scrollY || size === 'compact' || reduceMotion) {
        return { opacity: 1, transform: [{ translateY: 0 }] };
      }

      const opacity = interpolate(
        scrollY.value,
        [0, collapseThreshold],
        [1, 0],
        Extrapolation.CLAMP
      );

      const translateY = interpolate(
        scrollY.value,
        [0, collapseThreshold],
        [0, -10],
        Extrapolation.CLAMP
      );

      return {
        opacity,
        transform: [{ translateY }],
      };
    }, [scrollY, collapseThreshold, size, reduceMotion]);

    const compactTitleStyle = useAnimatedStyle(() => {
      if (!scrollY || size === 'compact' || reduceMotion) {
        return { opacity: 1 };
      }

      const opacity = interpolate(
        scrollY.value,
        [collapseThreshold * 0.5, collapseThreshold],
        [0, 1],
        Extrapolation.CLAMP
      );

      return { opacity };
    }, [scrollY, collapseThreshold, size, reduceMotion]);

    const blurStyle = useAnimatedStyle(() => {
      if (!scrollY || !isBlur || reduceMotion) {
        return { opacity: 1 };
      }

      const intensity = interpolate(
        scrollY.value,
        [0, collapseThreshold],
        [0, 80],
        Extrapolation.CLAMP
      );

      return { opacity: intensity / 80 };
    }, [scrollY, collapseThreshold, isBlur, reduceMotion]);

    // ============================================================================
    // RENDER BACKGROUND
    // ============================================================================

    const renderBackground = () => {
      if (isBlur) {
        return (
          <AnimatedView
            style={[StyleSheet.absoluteFill, blurStyle]}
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
                        : withOpacity(backgroundColor, theme.isDark ? 0.9 : 0.94),
                  },
                ]}
              />
            ) : (
              <BlurView
                intensity={80}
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
                      theme.colors.background.primary,
                      theme.isDark ? 0.7 : 0.62
                    ),
                  },
                ]}
              />
            )}
          </AnimatedView>
        );
      }

      if (!isTransparent) {
        return <View style={[StyleSheet.absoluteFill, { backgroundColor }]} accessible={false} />;
      }

      return null;
    };

    return (
      <View style={styles.container}>
        {renderBackground()}

        <View style={styles.compactRow}>
          <View style={styles.leftSection}>
            {leftContent ? (
              leftContent
            ) : avatar ? (
              <Pressable
                onPress={avatar.onPress}
                accessibilityRole="button"
                accessibilityLabel={avatar.name ? `${avatar.name} profile` : 'Profile'}
              >
                <Avatar
                  source={avatar.source}
                  name={avatar.name}
                  size="sm"
                  accessibilityLabel={avatar.name ? `${avatar.name} avatar` : 'Profile avatar'}
                />
              </Pressable>
            ) : shouldShowBack ? (
              <IconButton
                icon={backIcon}
                onPress={handleBack}
                size="md"
                variant="ghost"
                accessibilityLabel="Go back"
              />
            ) : null}
          </View>

          <AnimatedView
            style={[
              styles.centerSection,
              titleAlign === 'left' && styles.centerSectionLeft,
              isLarge && compactTitleStyle,
            ]}
          >
            {title && (
              <Text
                variant="body"
                weight="semibold"
                color={theme.colors.text.primary}
                numberOfLines={1}
              >
                {title}
              </Text>
            )}
          </AnimatedView>

          <View style={styles.rightSection}>{rightContent}</View>
        </View>

        {isLarge && title && (
          <AnimatedView
            style={[
              styles.largeTitleSection,
              titleAlign === 'center' && styles.largeTitleSectionCenter,
              largeTitleStyle,
            ]}
          >
            <Text variant="h2" weight="bold" color={theme.colors.text.primary}>
              {title}
            </Text>
            {subtitle && (
              <Text variant="bodySmall" color={theme.colors.text.secondary} style={styles.subtitle}>
                {subtitle}
              </Text>
            )}
          </AnimatedView>
        )}

        {search && (
          <View style={styles.searchSection}>
            <SearchBar
              placeholder={search.placeholder || 'Search...'}
              value={search.value}
              onChangeText={search.onChangeText}
              onSubmitEditing={search.onSubmit}
              autoFocus={search.autoFocus}
            />
          </View>
        )}

        {chips && <View style={styles.chipsSection}>{chips}</View>}
      </View>
    );
  }
);

CollapsibleHeader.displayName = 'CollapsibleHeader';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[2],
    minHeight: COMPACT_HEIGHT,
  },
  leftSection: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
  },
  centerSectionLeft: {
    alignItems: 'flex-start',
  },
  rightSection: {
    minWidth: touchTargets.minimum,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  largeTitleSection: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
  },
  largeTitleSectionCenter: {
    alignItems: 'center',
  },
  subtitle: {
    marginTop: spacing[1],
  },
  searchSection: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
  },
  chipsSection: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default CollapsibleHeader;
