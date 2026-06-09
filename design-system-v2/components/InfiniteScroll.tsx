/**
 * Design System V2 - Infinite Scroll Component
 *
 * Container component for implementing infinite scrolling with
 * automatic data loading, pagination, and performance optimization.
 *
 * Features:
 * - Load more data on scroll
 * - Customizable loading indicators
 * - Error handling with retry
 * - End of list detection
 * - Pull to refresh support
 * - Scroll to top button
 * - Bi-directional scrolling
 * - Cache management
 * - Threshold configuration
 * - Loading states
 * - Empty state
 * - WCAG 2.1 AA accessibility
 *
 * @version 3.0.0
 * @updated 2025-11-18
 */

import React, { useState, useRef, useEffect, useCallback, useMemo, memo, ReactNode } from 'react';
import {
  View,
  RefreshControl,
  FlatList,
  StyleSheet,
  ViewStyle,
  Platform,
  ActivityIndicator,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ListRenderItem,
  ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { useTheme } from '../theme';
import { useAccessibility } from '../hooks/useAccessibility';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, touchTargets } from '../tokens';

type InfiniteFlatListRef = FlatList<any>;

// Type definitions
export interface InfiniteScrollProps<T> {
  // Data
  data: T[];
  keyExtractor?: (item: T, index: number) => string;

  // Rendering
  renderItem: ListRenderItem<T> | ((item: T, index: number) => ReactNode);
  ItemSeparatorComponent?: ReactNode | (() => ReactNode);
  ListHeaderComponent?: ReactNode | (() => ReactNode);
  ListFooterComponent?: ReactNode | (() => ReactNode);
  ListEmptyComponent?: ReactNode | (() => ReactNode);

  // Loading
  loadMore: (page: number, pageSize: number) => Promise<T[]>;
  loadPrevious?: (page: number, pageSize: number) => Promise<T[]>;
  initialPage?: number;
  pageSize?: number;

  // Configuration
  threshold?: number; // Distance from bottom to trigger load (0-1)
  bidirectional?: boolean; // Load previous items when scrolling up
  horizontal?: boolean;
  inverted?: boolean;

  // States
  loading?: boolean;
  refreshing?: boolean;
  hasMore?: boolean;
  hasPrevious?: boolean;
  error?: Error | null;

  // Callbacks
  onRefresh?: () => Promise<void>;
  onLoadMore?: () => void;
  onLoadPrevious?: () => void;
  onError?: (error: Error) => void;
  onEndReached?: () => void;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollToTop?: () => void;

  // Features
  showScrollToTop?: boolean;
  scrollToTopThreshold?: number; // Pixels from top to show button
  cachePages?: boolean;
  maxCachedPages?: number;
  preloadNextPage?: boolean;

  // Loading indicators
  loadingIndicator?: ReactNode;
  loadingMoreIndicator?: ReactNode;
  refreshIndicator?: ReactNode;
  errorComponent?: ReactNode | ((error: Error, retry: () => void) => ReactNode);
  endMessage?: string | ReactNode;

  // Layout
  numColumns?: number;
  columnWrapperStyle?: ViewStyle;
  contentContainerStyle?: ViewStyle;

  // Performance
  initialNumToRender?: number;
  maxToRenderPerBatch?: number;
  updateCellsBatchingPeriod?: number;
  windowSize?: number;
  removeClippedSubviews?: boolean;

  // Styles
  style?: ViewStyle;
  loadingStyle?: ViewStyle;
  errorStyle?: ViewStyle;
  scrollToTopButtonStyle?: ViewStyle;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  loadMoreAccessibilityLabel?: string;

  // Testing
  testID?: string;
}

interface PageCache<T> {
  [page: number]: {
    data: T[];
    timestamp: number;
  };
}

type ReactNodeRenderer = (() => ReactNode) | ReactNode;

const isLegacyRenderItem = <T,>(
  renderItem: InfiniteScrollProps<T>['renderItem']
): renderItem is (item: T, index: number) => ReactNode => renderItem.length >= 2;

const renderNodeRenderer = (node: ReactNodeRenderer | undefined): ReactNode => {
  if (!node) return null;
  return typeof node === 'function' ? node() : node;
};

const DEFAULT_THRESHOLD = 0.8;
const DEFAULT_PAGE_SIZE = 20;
const DEFAULT_SCROLL_TO_TOP_THRESHOLD = 500;
const DEFAULT_MAX_CACHED_PAGES = 10;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Infinite Scroll Component
 */
export const InfiniteScroll = memo(
  <T extends any>({
    data: initialData,
    keyExtractor = (item, index) => String(index),

    renderItem,
    ItemSeparatorComponent,
    ListHeaderComponent,
    ListFooterComponent,
    ListEmptyComponent,

    loadMore,
    loadPrevious,
    initialPage = 1,
    pageSize = DEFAULT_PAGE_SIZE,

    threshold = DEFAULT_THRESHOLD,
    bidirectional = false,
    horizontal = false,
    inverted = false,

    loading: externalLoading = false,
    refreshing: externalRefreshing = false,
    hasMore: externalHasMore = true,
    hasPrevious: externalHasPrevious = false,
    error: externalError = null,

    onRefresh,
    onLoadMore,
    onLoadPrevious,
    onError,
    onEndReached,
    onScroll,
    onScrollToTop,

    showScrollToTop = true,
    scrollToTopThreshold = DEFAULT_SCROLL_TO_TOP_THRESHOLD,
    cachePages = true,
    maxCachedPages = DEFAULT_MAX_CACHED_PAGES,
    preloadNextPage = false,

    loadingIndicator,
    loadingMoreIndicator,
    refreshIndicator,
    errorComponent,
    endMessage = 'No more items',

    numColumns = 1,
    columnWrapperStyle,
    contentContainerStyle,

    initialNumToRender = 10,
    maxToRenderPerBatch = 10,
    updateCellsBatchingPeriod = 50,
    windowSize = 21,
    removeClippedSubviews = Platform.OS === 'android',

    style,
    loadingStyle,
    errorStyle,
    scrollToTopButtonStyle,

    accessibilityLabel = 'Infinite scroll list',
    accessibilityHint = 'Scroll to load more items',
    loadMoreAccessibilityLabel = 'Loading more items',

    testID = 'infinite-scroll',
  }: InfiniteScrollProps<T>) => {
    const { theme } = useTheme();
    const { isScreenReaderEnabled, announce } = useAccessibility();
    const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();
    const { selection } = useHaptic();
    const insets = useSafeAreaInsets();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;

    // State
    const [data, setData] = useState<T[]>(initialData);
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [isLoadingPrevious, setIsLoadingPrevious] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const [hasMore, setHasMore] = useState(externalHasMore);
    const [hasPrevious, setHasPrevious] = useState(externalHasPrevious);
    const [showScrollButton, setShowScrollButton] = useState(false);
    const [pageCache, setPageCache] = useState<PageCache<T>>({});

    // Refs
    const flatListRef = useRef<InfiniteFlatListRef>(null);
    const isLoadingRef = useRef(false);

    // Animation values
    const scrollToTopOpacity = useSharedValue(0);

    // Effect to sync external data
    useEffect(() => {
      if (initialData !== data && initialData.length > 0) {
        setData(initialData);
      }
    }, [initialData]);

    // Effect to sync external states
    useEffect(() => {
      setHasMore(externalHasMore);
      setHasPrevious(externalHasPrevious);
      setError(externalError);
    }, [externalHasMore, externalHasPrevious, externalError]);

    // Cache management
    const getCachedPage = useCallback(
      (page: number): T[] | null => {
        if (!cachePages) return null;

        const cached = pageCache[page];
        if (cached) {
          const now = Date.now();
          if (now - cached.timestamp < CACHE_DURATION) {
            return cached.data;
          }
          // Remove expired cache
          const newCache = { ...pageCache };
          delete newCache[page];
          setPageCache(newCache);
        }
        return null;
      },
      [cachePages, pageCache]
    );

    const setCachedPage = useCallback(
      (page: number, items: T[]) => {
        if (!cachePages) return;

        const newCache = { ...pageCache };
        newCache[page] = {
          data: items,
          timestamp: Date.now(),
        };

        // Limit cache size
        const pages = Object.keys(newCache)
          .map(Number)
          .sort((a, b) => a - b);
        if (pages.length > maxCachedPages) {
          const pagesToRemove = pages.slice(0, pages.length - maxCachedPages);
          pagesToRemove.forEach((p) => delete newCache[p]);
        }

        setPageCache(newCache);
      },
      [cachePages, pageCache, maxCachedPages]
    );

    // Load more data
    const handleLoadMore = useCallback(async () => {
      if (isLoadingRef.current || !hasMore || isLoadingMore) return;

      isLoadingRef.current = true;
      setIsLoadingMore(true);
      setError(null);

      try {
        // Check cache first
        const cached = getCachedPage(currentPage + 1);
        let newItems: T[];

        if (cached) {
          newItems = cached;
        } else {
          newItems = await loadMore(currentPage + 1, pageSize);
          setCachedPage(currentPage + 1, newItems);
        }

        if (newItems.length === 0) {
          setHasMore(false);
          if (onEndReached) onEndReached();

          if (isScreenReaderEnabled) {
            announce('End of list reached');
          }
        } else {
          setData((prev) => [...prev, ...newItems]);
          setCurrentPage((prev) => prev + 1);

          if (onLoadMore) onLoadMore();

          if (isScreenReaderEnabled) {
            announce(`Loaded ${newItems.length} more items`);
          }

          // Preload next page if enabled
          if (preloadNextPage && newItems.length === pageSize) {
            setTimeout(() => {
              loadMore(currentPage + 2, pageSize)
                .then((items) => setCachedPage(currentPage + 2, items))
                .catch(() => {}); // Silently fail preload
            }, 1000);
          }
        }
      } catch (err) {
        const error = err as Error;
        setError(error);
        if (onError) onError(error);

        if (isScreenReaderEnabled) {
          announce('Failed to load more items');
        }
      } finally {
        setIsLoadingMore(false);
        isLoadingRef.current = false;
      }
    }, [
      hasMore,
      isLoadingMore,
      currentPage,
      pageSize,
      loadMore,
      getCachedPage,
      setCachedPage,
      preloadNextPage,
      onLoadMore,
      onEndReached,
      onError,
      isScreenReaderEnabled,
      announce,
    ]);

    // Load previous data (for bidirectional scrolling)
    const handleLoadPrevious = useCallback(async () => {
      if (!bidirectional || !loadPrevious || !hasPrevious || isLoadingPrevious) return;

      setIsLoadingPrevious(true);
      setError(null);

      try {
        const previousPage = Math.max(1, currentPage - data.length / pageSize);
        const newItems = await loadPrevious(previousPage - 1, pageSize);

        if (newItems.length === 0) {
          setHasPrevious(false);
        } else {
          setData((prev) => [...newItems, ...prev]);

          if (onLoadPrevious) onLoadPrevious();

          if (isScreenReaderEnabled) {
            announce(`Loaded ${newItems.length} previous items`);
          }
        }
      } catch (err) {
        const error = err as Error;
        setError(error);
        if (onError) onError(error);
      } finally {
        setIsLoadingPrevious(false);
      }
    }, [
      bidirectional,
      loadPrevious,
      hasPrevious,
      isLoadingPrevious,
      currentPage,
      data.length,
      pageSize,
      onLoadPrevious,
      onError,
      isScreenReaderEnabled,
      announce,
    ]);

    // Refresh data
    const handleRefresh = useCallback(async () => {
      setIsRefreshing(true);
      setError(null);
      setPageCache({});

      try {
        if (onRefresh) {
          await onRefresh();
        } else {
          const newItems = await loadMore(initialPage, pageSize);
          setData(newItems);
          setCurrentPage(initialPage);
          setHasMore(newItems.length === pageSize);
          setCachedPage(initialPage, newItems);
        }

        if (isScreenReaderEnabled) {
          announce('List refreshed');
        }
      } catch (err) {
        const error = err as Error;
        setError(error);
        if (onError) onError(error);
      } finally {
        setIsRefreshing(false);
      }
    }, [
      onRefresh,
      loadMore,
      initialPage,
      pageSize,
      setCachedPage,
      onError,
      isScreenReaderEnabled,
      announce,
    ]);

    // Retry after error
    const handleRetry = useCallback(() => {
      setError(null);
      handleLoadMore();
    }, [handleLoadMore]);

    // Scroll to top
    const handleScrollToTop = useCallback(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: shouldAnimateVisuals });

      if (!screenReader) {
        selection();
      }

      if (onScrollToTop) onScrollToTop();

      if (isScreenReaderEnabled) {
        announce('Scrolled to top');
      }
    }, [
      announce,
      isScreenReaderEnabled,
      onScrollToTop,
      screenReader,
      selection,
      shouldAnimateVisuals,
    ]);

    // Handle scroll
    const handleScroll = useCallback(
      (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const scrollPosition = horizontal
          ? event.nativeEvent.contentOffset.x
          : event.nativeEvent.contentOffset.y;
        const containerSize = horizontal
          ? event.nativeEvent.layoutMeasurement.width
          : event.nativeEvent.layoutMeasurement.height;

        if (showScrollToTop) {
          const shouldShow = scrollPosition > scrollToTopThreshold;
          if (shouldShow !== showScrollButton) {
            setShowScrollButton(shouldShow);
          }
          scrollToTopOpacity.value = withTiming(shouldShow ? 1 : 0, {
            duration: shouldAnimateVisuals ? 200 : 0,
          });
        }

        if (
          bidirectional &&
          hasPrevious &&
          scrollPosition < containerSize * Math.max(0.1, threshold * 0.25)
        ) {
          void handleLoadPrevious();
        }

        onScroll?.(event);
      },
      [
        bidirectional,
        handleLoadPrevious,
        hasPrevious,
        horizontal,
        onScroll,
        scrollToTopOpacity,
        scrollToTopThreshold,
        showScrollButton,
        showScrollToTop,
        shouldAnimateVisuals,
        threshold,
      ]
    );

    // Render loading indicator
    const renderLoadingIndicator = () => {
      if (loadingIndicator) return loadingIndicator;

      return (
        <View style={[styles.loadingContainer, loadingStyle]}>
          <ActivityIndicator
            size="large"
            color={theme.colors.interactive.primary}
            accessibilityRole="progressbar"
            accessibilityLabel={loadMoreAccessibilityLabel}
          />
          <Text
            variant="body"
            color={theme.colors.text.secondary}
            style={styles.loadingText}
            accessibilityLabel={loadMoreAccessibilityLabel}
          >
            Loading...
          </Text>
        </View>
      );
    };

    // Render loading more indicator
    const renderLoadingMore = () => {
      if (!isLoadingMore) return null;

      if (loadingMoreIndicator) return loadingMoreIndicator;

      return (
        <View style={[styles.loadingMoreContainer, loadingStyle]}>
          <ActivityIndicator
            size="small"
            color={theme.colors.interactive.primary}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading more items"
          />
          <Text
            variant="bodySmall"
            color={theme.colors.text.secondary}
            style={{ marginLeft: theme.spacing[2] }}
          >
            Loading more...
          </Text>
        </View>
      );
    };

    // Render error component
    const renderError = () => {
      if (!error) return null;

      if (errorComponent) {
        return typeof errorComponent === 'function'
          ? errorComponent(error, handleRetry)
          : errorComponent;
      }

      return (
        <View style={[styles.errorContainer, errorStyle]}>
          <Icon name="alert-circle" size="lg" color={theme.colors.semantic.error} />
          <Text variant="body" color={theme.colors.text.primary} style={styles.errorText}>
            {error.message || 'An error occurred'}
          </Text>
          <Button
            variant="secondary"
            size="small"
            onPress={handleRetry}
            accessibilityRole="button"
            leftIcon="refresh-cw"
            style={styles.retryButton}
          >
            Retry
          </Button>
        </View>
      );
    };

    // Render end message
    const renderEndMessage = () => {
      if (hasMore || data.length === 0) return null;

      if (typeof endMessage === 'string') {
        return (
          <View style={styles.endMessageContainer}>
            <Text variant="body" color={theme.colors.text.secondary}>
              {endMessage}
            </Text>
          </View>
        );
      }

      return endMessage;
    };

    // Render footer
    const renderFooter = () => {
      return (
        <>
          {renderLoadingMore()}
          {renderError()}
          {renderEndMessage()}
          {ListFooterComponent &&
            (typeof ListFooterComponent === 'function'
              ? ListFooterComponent()
              : ListFooterComponent)}
        </>
      );
    };

    // Render empty component
    const renderEmpty = () => {
      if (isLoading || isRefreshing) return null;

      if (ListEmptyComponent) {
        return typeof ListEmptyComponent === 'function' ? ListEmptyComponent() : ListEmptyComponent;
      }

      return (
        <EmptyState
          icon="inbox"
          title="No items"
          description="There are no items to display"
          style={{ paddingVertical: theme.spacing[8] }}
        />
      );
    };

    // Render scroll to top button
    const renderScrollToTopButton = () => {
      if (!showScrollToTop) return null;

      const animatedStyle = useAnimatedStyle(() => ({
        opacity: scrollToTopOpacity.value,
        transform: [
          {
            scale: interpolate(scrollToTopOpacity.value, [0, 1], [0.8, 1], Extrapolate.CLAMP),
          },
        ],
      }));

      return (
        <Animated.View
          style={[
            styles.scrollToTopButton,
            {
              backgroundColor: theme.colors.interactive.primary,
              ...theme.shadows.lg,
              bottom: insets.bottom + spacing[5],
              right: spacing[5],
              opacity: reduceTransparency ? 0.98 : 1,
            },
            scrollToTopButtonStyle,
            animatedStyle,
          ]}
          pointerEvents={showScrollButton ? 'auto' : 'none'}
        >
          <Pressable
            onPress={handleScrollToTop}
            style={({ pressed }) => ({
              width: touchTargets.minimum,
              height: touchTargets.minimum,
              borderRadius: touchTargets.minimum / 2,
              justifyContent: 'center',
              alignItems: 'center',
              opacity: pressed ? 0.82 : 1,
            })}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Scroll to top"
            accessibilityHint="Returns to the beginning of the list"
            testID={`${testID}-scroll-to-top`}
          >
            <Icon name="arrow-up" size="md" color={theme.colors.primary.contrast} />
          </Pressable>
        </Animated.View>
      );
    };

    // Initial loading
    if ((isLoading || externalLoading) && data.length === 0) {
      return <View style={[styles.container, style]}>{renderLoadingIndicator()}</View>;
    }

    // Render list
    const renderItemWrapper: ListRenderItem<T> = (info: ListRenderItemInfo<T>) => {
      if (isLegacyRenderItem(renderItem)) {
        return <>{renderItem(info.item, info.index)}</>;
      }
      return renderItem(info);
    };

    const renderHeader = useCallback(
      () => <>{renderNodeRenderer(ListHeaderComponent)}</>,
      [ListHeaderComponent]
    );
    const renderItemSeparator = useCallback(
      () => <>{renderNodeRenderer(ItemSeparatorComponent)}</>,
      [ItemSeparatorComponent]
    );
    const refreshControlProps = useMemo(() => {
      if (
        !refreshIndicator ||
        Array.isArray(refreshIndicator) ||
        React.isValidElement(refreshIndicator)
      ) {
        return undefined;
      }
      if (typeof refreshIndicator === 'object') {
        return refreshIndicator as Partial<React.ComponentProps<typeof RefreshControl>>;
      }
      return undefined;
    }, [refreshIndicator]);

    return (
      <View
        style={[styles.container, style]}
        accessible={true}
        accessibilityRole="list"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        testID={testID}
      >
        <FlatList
          ref={flatListRef}
          data={data}
          keyExtractor={keyExtractor}
          renderItem={renderItemWrapper}
          ListHeaderComponent={ListHeaderComponent ? renderHeader : undefined}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          ItemSeparatorComponent={ItemSeparatorComponent ? renderItemSeparator : undefined}
          horizontal={horizontal}
          inverted={inverted}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? columnWrapperStyle : undefined}
          contentContainerStyle={[
            contentContainerStyle,
            data.length === 0 && styles.emptyContent,
            { paddingBottom: insets.bottom + spacing[6] },
          ]}
          onScroll={handleScroll}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={threshold}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing || externalRefreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.interactive.primary}
              colors={[theme.colors.interactive.primary]}
              progressBackgroundColor={theme.colors.surface.primary}
              {...refreshControlProps}
            />
          }
          initialNumToRender={initialNumToRender}
          maxToRenderPerBatch={maxToRenderPerBatch}
          updateCellsBatchingPeriod={updateCellsBatchingPeriod}
          windowSize={windowSize}
          removeClippedSubviews={removeClippedSubviews}
          showsHorizontalScrollIndicator={horizontal}
          showsVerticalScrollIndicator={!horizontal}
        />

        {renderScrollToTopButton()}
      </View>
    );
  }
);

InfiniteScroll.displayName = 'InfiniteScroll';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
  },
  loadingMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 12,
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 100,
  },
  endMessageContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  scrollToTopButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default InfiniteScroll;
