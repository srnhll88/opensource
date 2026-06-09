/**
 * Design System V2 - SortableList Component
 *
 * Gesture-driven drag-to-reorder list with spring animations.
 *
 * Features:
 * - Long-press to activate drag
 * - Smooth spring animations for reordering
 * - Haptic feedback on drag start/end
 * - Auto-scroll when dragging near edges
 * - Custom drag handle support
 * - Theme-aware styling
 * - Full accessibility support
 *
 * @version 1.0.0
 * @updated 2026-02-14
 */

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { GestureDetector, Gesture, GestureHandlerRootView } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  useAnimatedReaction,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { Icon } from './Icon';
import { EmptyState } from './EmptyState';

// ============================================================================
// TYPES
// ============================================================================

export interface SortableListProps<T> {
  /** Data array to render */
  data: T[];
  /** Unique key extractor */
  keyExtractor: (item: T, index: number) => string;
  /** Render each item */
  renderItem: (info: { item: T; index: number; isDragging: boolean }) => React.ReactNode;
  /** Called when items are reordered */
  onReorder: (data: T[]) => void;
  /** Item height (required for accurate positioning) */
  itemHeight: number;
  /** Show built-in drag handle */
  showDragHandle?: boolean;
  /** Custom drag handle component */
  dragHandle?: React.ReactNode;
  /** Style for the container */
  style?: ViewStyle;
  /** Style for each item wrapper */
  itemStyle?: ViewStyle;
  /** Whether sorting is enabled */
  enabled?: boolean;
  /** Activation delay in ms for long press */
  activationDelay?: number;
  /** Separator between items */
  ItemSeparatorComponent?: React.ComponentType;
  /** Header component */
  ListHeaderComponent?: React.ComponentType | React.ReactElement;
  /** Footer component */
  ListFooterComponent?: React.ComponentType | React.ReactElement;
  /** Empty state component */
  ListEmptyComponent?: React.ComponentType | React.ReactElement;
}

// ============================================================================
// SORTABLE ITEM
// ============================================================================

interface SortableItemProps {
  children: React.ReactNode;
  index: number;
  itemHeight: number;
  activeIndex: Reanimated.SharedValue<number>;
  currentPositions: Reanimated.SharedValue<number[]>;
  showDragHandle: boolean;
  dragHandle?: React.ReactNode;
  itemStyle?: ViewStyle;
  enabled: boolean;
  activationDelay: number;
  onDragStart: (index: number) => void;
  onDragEnd: () => void;
  onDragMove: (index: number, translationY: number) => void;
}

type ListNode = React.ComponentType<any> | React.ReactElement;

const renderListNode = (node?: ListNode) => {
  if (!node) return null;
  return React.isValidElement(node) ? node : React.createElement(node as React.ComponentType<any>);
};

const SortableItem: React.FC<SortableItemProps> = React.memo(
  ({
    children,
    index,
    itemHeight,
    activeIndex,
    currentPositions,
    showDragHandle,
    dragHandle,
    itemStyle,
    enabled,
    activationDelay,
    onDragStart,
    onDragEnd,
    onDragMove,
  }) => {
    const { theme } = useTheme();
    const { reduceMotion, screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;
    const isActive = useSharedValue(false);
    const translateY = useSharedValue(0);
    const zIndex = useSharedValue(0);
    const scale = useSharedValue(1);

    // React to position changes from other items being displaced
    useAnimatedReaction(
      () => currentPositions.value[index] ?? index,
      (currentPos, previousPos) => {
        if (previousPos !== null && currentPos !== previousPos && !isActive.value) {
          translateY.value = withSpring((currentPos - index) * itemHeight, {
            damping: 20,
            stiffness: 200,
          });
        }
      },
      [index, itemHeight]
    );

    const longPressGesture = Gesture.LongPress()
      .minDuration(activationDelay)
      .enabled(enabled)
      .onStart(() => {
        isActive.value = true;
        zIndex.value = 100;
        scale.value = withSpring(shouldAnimateVisuals ? 1.03 : 1, { damping: 15 });
        runOnJS(onDragStart)(index);
      });

    const panGesture = Gesture.Pan()
      .enabled(enabled)
      .manualActivation(true)
      .onTouchesMove((_, state) => {
        if (isActive.value) {
          state.activate();
        } else {
          state.fail();
        }
      })
      .onUpdate((event) => {
        if (!isActive.value) return;
        translateY.value = event.translationY;
        runOnJS(onDragMove)(index, event.translationY);
      })
      .onEnd(() => {
        if (!isActive.value) return;
        isActive.value = false;
        const targetPos = currentPositions.value[index] ?? index;
        translateY.value = withSpring((targetPos - index) * itemHeight, {
          damping: 20,
          stiffness: 200,
        });
        scale.value = withSpring(1, { damping: 15 });
        zIndex.value = 0;
        runOnJS(onDragEnd)();
      })
      .onFinalize(() => {
        if (isActive.value) {
          isActive.value = false;
          scale.value = withSpring(1, { damping: 15 });
          zIndex.value = 0;
          runOnJS(onDragEnd)();
        }
      });

    const composedGesture = Gesture.Simultaneous(longPressGesture, panGesture);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }, { scale: scale.value }] as NonNullable<
        ViewStyle['transform']
      >,
      zIndex: zIndex.value,
      elevation: isActive.value ? 8 : 0,
      shadowOpacity: isActive.value ? 0.15 : 0,
      shadowRadius: isActive.value ? 12 : 0,
      shadowOffset: { width: 0, height: isActive.value ? 4 : 0 },
      shadowColor: theme.colors.text.primary,
      backgroundColor: isActive.value ? theme.colors.surface.elevated : 'transparent',
      borderRadius: isActive.value ? borderRadius.md : 0,
    }));

    const handleElement = showDragHandle
      ? dragHandle || (
          <View style={styles.dragHandle} accessible={false}>
            <Icon name="menu" size={20} color={theme.colors.text.tertiary} />
          </View>
        )
      : null;

    return (
      <GestureDetector gesture={composedGesture}>
        <Reanimated.View
          style={[styles.itemContainer, { height: itemHeight }, itemStyle, animatedStyle]}
          accessibilityRole="button"
          accessibilityLabel="Drag to reorder"
          accessibilityHint="Long press then drag to reorder this item"
          accessibilityState={{ disabled: !enabled }}
        >
          {handleElement}
          <View style={{ flex: 1 }}>{children}</View>
        </Reanimated.View>
      </GestureDetector>
    );
  }
);

SortableItem.displayName = 'SortableItem';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function SortableList<T>({
  data,
  keyExtractor,
  renderItem,
  onReorder,
  itemHeight,
  showDragHandle = true,
  dragHandle,
  style,
  itemStyle,
  enabled = true,
  activationDelay = 200,
  ItemSeparatorComponent,
  ListHeaderComponent,
  ListFooterComponent,
  ListEmptyComponent,
}: SortableListProps<T>) {
  const { trigger: triggerHaptic } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  // Track current positions (logical position of each original index)
  const currentPositions = useSharedValue<number[]>(data.map((_, i) => i));

  const activeIndex = useSharedValue(-1);

  // Reset positions when data changes
  React.useEffect(() => {
    currentPositions.value = data.map((_, i) => i);
  }, [data.length]);

  const handleDragStart = useCallback(
    (index: number) => {
      activeIndex.value = index;
      setDraggingIndex(index);
      if (!screenReader) {
        triggerHaptic('medium');
      }
    },
    [screenReader, triggerHaptic, activeIndex]
  );

  const handleDragMove = useCallback(
    (originalIndex: number, translationY: number) => {
      const currentPos = currentPositions.value[originalIndex];
      if (currentPos === undefined) {
        return;
      }
      const newPos = Math.round(
        Math.min(Math.max(originalIndex + translationY / itemHeight, 0), data.length - 1)
      );

      if (newPos !== currentPos) {
        const newPositions = [...currentPositions.value];

        // Shift other items
        for (let i = 0; i < newPositions.length; i++) {
          if (i === originalIndex) {
            newPositions[i] = newPos;
          } else {
            const pos = currentPositions.value[i];
            if (pos === undefined) {
              continue;
            }
            if (currentPos < newPos) {
              // Moving down: shift items between old and new pos up
              if (pos > currentPos && pos <= newPos) {
                newPositions[i] = pos - 1;
              }
            } else {
              // Moving up: shift items between new and old pos down
              if (pos >= newPos && pos < currentPos) {
                newPositions[i] = pos + 1;
              }
            }
          }
        }

        currentPositions.value = newPositions;
      }
    },
    [currentPositions, itemHeight, data.length]
  );

  const handleDragEnd = useCallback(() => {
    activeIndex.value = -1;
    setDraggingIndex(null);
    if (!screenReader) {
      triggerHaptic('light');
    }

    // Apply the reorder
    const positions = currentPositions.value;
    const reordered = new Array<T | undefined>(data.length);
    for (let i = 0; i < data.length; i++) {
      const targetIndex = positions[i];
      const item = data[i];
      if (targetIndex === undefined || item === undefined) {
        continue;
      }
      reordered[targetIndex] = item;
    }

    // Reset positions to sequential
    currentPositions.value = data.map((_, i) => i);
    const safeReordered = reordered.every((item): item is T => item !== undefined)
      ? reordered
      : [...data];
    onReorder(safeReordered);
  }, [activeIndex, currentPositions, data, onReorder, screenReader, triggerHaptic]);

  return (
    <GestureHandlerRootView
      style={[styles.container, style]}
      accessibilityRole="list"
      accessibilityLabel="Sortable list"
    >
      {renderListNode(ListHeaderComponent)}

      {data.length === 0 &&
        (renderListNode(ListEmptyComponent) || (
          <EmptyState
            icon="list"
            title="No items"
            description="There are no items to reorder yet."
          />
        ))}

      {data.map((item, index) => (
        <React.Fragment key={keyExtractor(item, index)}>
          <SortableItem
            index={index}
            itemHeight={itemHeight}
            activeIndex={activeIndex}
            currentPositions={currentPositions}
            showDragHandle={showDragHandle}
            dragHandle={dragHandle}
            itemStyle={itemStyle}
            enabled={enabled}
            activationDelay={activationDelay}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragMove={handleDragMove}
          >
            {renderItem({ item, index, isDragging: draggingIndex === index })}
          </SortableItem>
          {ItemSeparatorComponent &&
            index < data.length - 1 &&
            renderListNode(ItemSeparatorComponent)}
        </React.Fragment>
      ))}

      {renderListNode(ListFooterComponent)}
    </GestureHandlerRootView>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dragHandle: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    paddingHorizontal: spacing[3],
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SortableList;
