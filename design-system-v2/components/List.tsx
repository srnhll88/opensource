/**
 * Design System V2 - List Component
 *
 * Premium FlatList wrapper with animations, skeleton loading, and effects.
 *
 * Features:
 * - Stagger entrance animations for list items
 * - Pull to refresh with custom indicator
 * - Skeleton loading states
 * - Empty state component integration
 * - Glass section headers
 * - Animated separators
 * - Swipe actions support
 * - Theme-aware colors
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  FlatListProps,
  ListRenderItemInfo,
  View,
  RefreshControl,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp, FadeIn, Layout } from 'react-native-reanimated';
import { Text } from './Text';
import { Divider } from './Divider';
import { EmptyState } from './EmptyState';
import { SkeletonCard } from './SkeletonCard';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { Box } from './Box';
import { spacing, borderRadius } from '../tokens';
import { fontSizeScale, fontWeights, typography } from '../tokens';

export interface ListProps<T> extends Omit<FlatListProps<T>, 'ListEmptyComponent'> {
  /** Show loading state */
  loading?: boolean;
  /** Number of skeleton items to show */
  skeletonCount?: number;
  /** Skeleton variant */
  skeletonVariant?: 'card' | 'list' | 'text';
  /** Empty state title */
  emptyTitle?: string;
  /** Empty state description */
  emptyDescription?: string;
  /** Empty state icon */
  emptyIcon?: string;
  /** Empty state action button */
  emptyAction?: {
    label: string;
    onPress: () => void;
  };
  /** Show separator between items */
  showSeparator?: boolean;
  /** Inset separator from left */
  separatorInset?: boolean;
  /** Separator inset amount */
  separatorInsetStart?: number;
  /** Animated separator */
  animatedSeparator?: boolean;
  /** Stagger entrance animation */
  stagger?: boolean;
  /** Stagger delay per item in ms */
  staggerDelay?: number;
  /** Pull to refresh handler */
  onRefresh?: () => void;
  /** Refreshing state */
  refreshing?: boolean;
  /** Glass section header style */
  glassSectionHeaders?: boolean;
  /** Section header render function */
  renderSectionHeader?: (title: string) => React.ReactNode;
  /** Animate layout changes */
  animateLayout?: boolean;
  /** Custom empty component */
  emptyComponent?: React.ReactNode;
}

// Animated wrapper for list items
const AnimatedListItem: React.FC<{
  children: React.ReactNode;
  index: number;
  stagger: boolean;
  staggerDelay: number;
  animateLayout: boolean;
}> = ({ children, index, stagger, staggerDelay, animateLayout }) => {
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  if (!stagger || !shouldAnimateVisuals) {
    return <>{children}</>;
  }

  return (
    <Animated.View layout={animateLayout ? Layout.springify() : undefined}>
      <Animated.View entering={FadeInUp.delay(index * staggerDelay).springify()}>
        {children}
      </Animated.View>
    </Animated.View>
  );
};

export function List<T>({
  loading = false,
  skeletonCount = 5,
  skeletonVariant = 'list',
  data,
  emptyTitle = 'No items found',
  emptyDescription,
  emptyIcon = 'inbox',
  emptyAction,
  showSeparator = true,
  separatorInset = false,
  separatorInsetStart,
  animatedSeparator = false,
  stagger = true,
  staggerDelay = 50,
  onRefresh,
  refreshing = false,
  glassSectionHeaders = false,
  renderSectionHeader,
  animateLayout = false,
  emptyComponent,
  contentContainerStyle,
  renderItem,
  ...props
}: ListProps<T>) {
  const { theme } = useTheme();
  const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  // Separator style
  const separatorStyle = useMemo(
    (): ViewStyle => ({
      marginLeft: separatorInset ? (separatorInsetStart ?? spacing[4]) : 0,
    }),
    [separatorInset, separatorInsetStart]
  );

  // Render separator
  const renderSeparator = useCallback(() => {
    if (!showSeparator) return null;

    return (
      <Divider
        style={separatorStyle}
        animation={animatedSeparator ? 'fade' : 'none'}
        animationDelay={50}
      />
    );
  }, [showSeparator, separatorStyle, animatedSeparator]);

  // Render loading skeleton
  const renderLoading = () => (
    <Box p={4}>
      {Array.from({ length: skeletonCount }).map((_, index) => (
        <Animated.View
          key={`skeleton-${index}`}
          entering={shouldAnimateVisuals ? FadeIn.delay(index * 100) : undefined}
          style={{ marginBottom: spacing[3] }}
        >
          <SkeletonCard variant={skeletonVariant} />
        </Animated.View>
      ))}
    </Box>
  );

  // Render empty state
  const renderEmpty = () => {
    if (loading) return null;

    if (emptyComponent) {
      return <>{emptyComponent}</>;
    }

    return (
      <Animated.View entering={shouldAnimateVisuals ? FadeIn.delay(200) : undefined}>
        <EmptyState
          icon={emptyIcon as any}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </Animated.View>
    );
  };

  // Render glass section header
  const renderGlassSectionHeader = useCallback(
    (title: string) => {
      if (renderSectionHeader) {
        return renderSectionHeader(title);
      }

      const headerStyle: ViewStyle = {
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
      };

      const textStyle: TextStyle = {
        fontSize: fontSizeScale.xs,
        fontWeight: fontWeights.semibold as TextStyle['fontWeight'],
        color: theme.colors.text.secondary,
        letterSpacing: typography.letterSpacing.wide,
        textTransform: 'uppercase',
      };

      if (glassSectionHeaders) {
        return (
          <BlurView
            intensity={reduceTransparency ? 0 : isDark ? 40 : 80}
            tint={isDark ? 'dark' : 'light'}
            style={headerStyle}
          >
            <Text style={textStyle}>{title}</Text>
          </BlurView>
        );
      }

      return (
        <View style={[headerStyle, { backgroundColor: theme.colors.background.secondary }]}>
          <Text style={textStyle}>{title}</Text>
        </View>
      );
    },
    [glassSectionHeaders, isDark, theme, renderSectionHeader]
  );

  // Wrap render item with stagger animation
  const wrappedRenderItem = useCallback(
    (info: ListRenderItemInfo<T>) => {
      if (!renderItem) return null;

      const rendered = renderItem(info);

      return (
        <AnimatedListItem
          index={info.index}
          stagger={stagger}
          staggerDelay={staggerDelay}
          animateLayout={animateLayout}
        >
          {rendered}
        </AnimatedListItem>
      );
    },
    [renderItem, stagger, staggerDelay, animateLayout]
  );

  // Refresh control
  const refreshControl = useMemo(() => {
    if (!onRefresh) return undefined;

    return (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={theme.colors.interactive.primary}
        colors={[theme.colors.interactive.primary]}
        progressBackgroundColor={theme.colors.surface.primary}
        progressViewOffset={spacing[2]}
      />
    );
  }, [onRefresh, refreshing, theme]);

  // Content container style
  const finalContentContainerStyle = useMemo(
    () => [
      {
        flexGrow: 1,
        backgroundColor: theme.colors.background.primary,
        paddingBottom: Math.max(insets.bottom, spacing[4]),
      },
      contentContainerStyle,
    ],
    [theme, contentContainerStyle, insets.bottom]
  );

  // Show loading state
  if (loading && (!data || data.length === 0)) {
    return renderLoading();
  }

  return (
    <FlatList
      data={data}
      renderItem={wrappedRenderItem}
      ItemSeparatorComponent={renderSeparator}
      ListEmptyComponent={renderEmpty}
      refreshControl={refreshControl}
      contentContainerStyle={finalContentContainerStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...props}
    />
  );
}

// Preset components

/** Animated list with stagger entrance */
export function AnimatedList<T>(props: ListProps<T>) {
  return <List {...props} stagger staggerDelay={75} animatedSeparator />;
}

/** List with glass section headers */
export function GlassList<T>(props: ListProps<T>) {
  return <List {...props} glassSectionHeaders />;
}

/** List with card skeleton loading */
export function CardList<T>(props: ListProps<T>) {
  return <List {...props} skeletonVariant="card" />;
}

export default List;
