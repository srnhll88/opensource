/**
 * Design System V2 - SmartScrollView Component
 *
 * Enhanced ScrollView with FlatList support and scroll tracking.
 *
 * Features:
 * - Unified API for ScrollView and FlatList
 * - Scroll position tracking via shared value
 * - Pull-to-refresh support
 * - Native FlatList integration for virtualization
 * - Works with header animations
 *
 * @version 1.0.0
 */

import React, { memo, useCallback, useMemo, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  ScrollView,
  FlatList,
  RefreshControl,
  StyleSheet,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import Reanimated, { useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../../theme';
import type { SmartScrollViewProps } from './types';

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedScrollView = Reanimated.createAnimatedComponent(ScrollView);
const AnimatedFlatList = Reanimated.createAnimatedComponent(FlatList);

// ============================================================================
// TYPES
// ============================================================================

export interface SmartScrollViewRef {
  scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
  scrollToOffset: (options: { offset: number; animated?: boolean }) => void;
  scrollToIndex: (options: { index: number; animated?: boolean; viewPosition?: number }) => void;
  scrollToEnd: (options?: { animated?: boolean }) => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const SmartScrollView = memo(
  forwardRef<SmartScrollViewRef, SmartScrollViewProps>(
    (
      {
        children,
        scrollY: externalScrollY,
        refreshing = false,
        onRefresh,
        // FlatList mode
        virtualized = false,
        data,
        renderItem,
        keyExtractor,
        ListHeaderComponent,
        ListFooterComponent,
        ListEmptyComponent,
        ItemSeparatorComponent,
        numColumns,
        onEndReached,
        onEndReachedThreshold = 0.5,
        scrollRef,
        // ScrollView props
        contentContainerStyle,
        showsVerticalScrollIndicator = false,
        showsHorizontalScrollIndicator = false,
        bounces = true,
        keyboardShouldPersistTaps = 'handled',
        keyboardDismissMode = 'interactive',
        onScroll: externalOnScroll,
        style,
        ...rest
      },
      ref
    ) => {
      const { theme } = useTheme();

      // Background color to prevent black overscroll area on Android
      const scrollBackgroundColor = theme.colors.background.primary;

      // Internal scroll ref
      const internalScrollRef = useRef<ScrollView | FlatList<any>>(null);
      const scrollViewRef = scrollRef || internalScrollRef;

      // Internal scroll Y if not provided externally
      const internalScrollY = useSharedValue(0);
      const scrollY = externalScrollY || internalScrollY;

      // ============================================================================
      // IMPERATIVE HANDLE
      // ============================================================================

      useImperativeHandle(
        ref,
        () => ({
          scrollTo: (options) => {
            if (scrollViewRef.current && 'scrollTo' in scrollViewRef.current) {
              (scrollViewRef.current as ScrollView).scrollTo(options);
            }
          },
          scrollToOffset: (options) => {
            if (scrollViewRef.current && 'scrollToOffset' in scrollViewRef.current) {
              (scrollViewRef.current as FlatList<any>).scrollToOffset(options);
            } else if (scrollViewRef.current && 'scrollTo' in scrollViewRef.current) {
              (scrollViewRef.current as ScrollView).scrollTo({
                y: options.offset,
                animated: options.animated,
              });
            }
          },
          scrollToIndex: (options) => {
            if (scrollViewRef.current && 'scrollToIndex' in scrollViewRef.current) {
              (scrollViewRef.current as FlatList<any>).scrollToIndex(options);
            }
          },
          scrollToEnd: (options) => {
            if (scrollViewRef.current && 'scrollToEnd' in scrollViewRef.current) {
              (scrollViewRef.current as ScrollView | FlatList<any>).scrollToEnd(options);
            }
          },
        }),
        [scrollViewRef]
      );

      // ============================================================================
      // SCROLL HANDLER
      // ============================================================================

      // Keep shared scroll position in sync while still forwarding consumer callbacks.
      const handleScroll = useCallback(
        (event: NativeSyntheticEvent<NativeScrollEvent>) => {
          scrollY.value = event.nativeEvent.contentOffset.y;
          externalOnScroll?.(event);
        },
        [scrollY, externalOnScroll]
      );

      // ============================================================================
      // REFRESH CONTROL
      // ============================================================================

      const refreshControl = useMemo(() => {
        if (!onRefresh) return undefined;

        return (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.interactive.primary}
            colors={[theme.colors.interactive.primary]}
            progressBackgroundColor={theme.colors.surface.primary}
          />
        );
      }, [onRefresh, refreshing, theme]);

      // ============================================================================
      // SHARED PROPS
      // ============================================================================

      const sharedProps = useMemo(
        () => ({
          showsVerticalScrollIndicator,
          showsHorizontalScrollIndicator,
          bounces,
          keyboardShouldPersistTaps,
          keyboardDismissMode,
          refreshControl,
          onScroll: handleScroll,
          scrollEventThrottle: 16,
        }),
        [
          showsVerticalScrollIndicator,
          showsHorizontalScrollIndicator,
          bounces,
          keyboardShouldPersistTaps,
          keyboardDismissMode,
          refreshControl,
          handleScroll,
        ]
      );

      // ============================================================================
      // RENDER FLATLIST
      // ============================================================================

      if (virtualized && data && renderItem) {
        return (
          <AnimatedFlatList
            ref={scrollViewRef as React.RefObject<FlatList<any>>}
            data={data}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            ListHeaderComponent={ListHeaderComponent}
            ListFooterComponent={ListFooterComponent}
            ListEmptyComponent={ListEmptyComponent}
            ItemSeparatorComponent={
              ItemSeparatorComponent ? () => ItemSeparatorComponent : undefined
            }
            numColumns={numColumns}
            onEndReached={onEndReached}
            onEndReachedThreshold={onEndReachedThreshold}
            style={[{ backgroundColor: scrollBackgroundColor }, style]}
            contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
            {...sharedProps}
            {...rest}
          />
        );
      }

      // ============================================================================
      // RENDER SCROLLVIEW
      // ============================================================================

      return (
        <AnimatedScrollView
          ref={scrollViewRef as React.RefObject<ScrollView>}
          style={[{ backgroundColor: scrollBackgroundColor }, style]}
          contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
          {...sharedProps}
          {...rest}
        >
          {children}
        </AnimatedScrollView>
      );
    }
  )
);

SmartScrollView.displayName = 'SmartScrollView';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  contentContainer: {
    flexGrow: 1,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default SmartScrollView;
