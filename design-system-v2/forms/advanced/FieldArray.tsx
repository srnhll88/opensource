// audit-ignore PERF-INLINE-001: callback is bounded to custom visual/game surfaces or staged legacy UI.
/**
 * @fileoverview Dynamic Field Array Component
 * @module FieldArray
 *
 * Provides dynamic field array functionality with add/remove capabilities,
 * drag-and-drop reordering, and complex nested arrays support.
 *
 * @example
 * ```tsx
 * <FieldArray
 *   name="contacts"
 *   renderItem={(item, index, helpers) => (
 *     <ContactFields
 *       data={item}
 *       onChange={helpers.update}
 *       onRemove={helpers.remove}
 *     />
 *   )}
 *   min={1}
 *   max={5}
 * />
 * ```
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Animated,
  PanResponder,
  LayoutAnimation,
  Platform,
  UIManager,
  Alert,
} from 'react-native';
import { useTheme } from '../../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { touchTargets } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';
import Icon from '../../components/Icon';
import Button from '../../components/Button';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface FieldArrayItem<T = any> {
  id: string;
  data: T;
  index: number;
  isDragging?: boolean;
  isNew?: boolean;
}

export interface FieldArrayHelpers<T = any> {
  add: (item?: T) => void;
  remove: (index: number) => void;
  update: (index: number, data: Partial<T>) => void;
  move: (from: number, to: number) => void;
  insert: (index: number, item: T) => void;
  replace: (index: number, item: T) => void;
  swap: (indexA: number, indexB: number) => void;
  clear: () => void;
  reset: (items: T[]) => void;
  duplicate: (index: number) => void;
  validate: (index?: number) => boolean;
}

export interface FieldArrayProps<T = any> {
  name: string;
  items?: T[];
  renderItem: (item: T, index: number, helpers: FieldArrayHelpers<T>) => React.ReactNode;
  defaultItem?: T | (() => T);
  min?: number;
  max?: number;
  onChange?: (items: T[]) => void;
  onItemAdd?: (item: T, index: number) => void;
  onItemRemove?: (item: T, index: number) => void;
  onItemUpdate?: (item: T, index: number) => void;
  onReorder?: (items: T[]) => void;
  validation?: (item: T, index: number) => string | undefined;
  sortable?: boolean;
  duplicatable?: boolean;
  collapsible?: boolean;
  showIndex?: boolean;
  showControls?: boolean;
  addButtonText?: string;
  removeButtonText?: string;
  emptyMessage?: string;
  confirmRemove?: boolean;
  animateChanges?: boolean;
  style?: any;
  containerStyle?: any;
  itemStyle?: any;
  headerComponent?: React.ReactNode;
  footerComponent?: React.ReactNode;
  itemSeparator?: React.ReactNode;
}

export interface DraggableItemProps<T = any> {
  item: FieldArrayItem<T>;
  renderContent: () => React.ReactNode;
  onDragStart: (index: number) => void;
  onDragMove: (index: number, dy: number) => void;
  onDragEnd: () => void;
  isDraggable: boolean;
  itemHeight: number;
}

// ============================================================================
// Draggable Item Component
// ============================================================================

const DraggableItem = <T,>({
  item,
  renderContent,
  onDragStart,
  onDragMove,
  onDragEnd,
  isDraggable,
  itemHeight,
}: DraggableItemProps<T>) => {
  const pan = useRef(new Animated.ValueXY()).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => isDraggable,
      onMoveShouldSetPanResponder: () => isDraggable,
      onPanResponderGrant: () => {
        onDragStart(item.index);
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 200,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        pan.setValue({ x: 0, y: gestureState.dy });
        onDragMove(item.index, gestureState.dy);
      },
      onPanResponderRelease: () => {
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
        onDragEnd();
      },
    })
  ).current;

  return (
    <Animated.View
      style={[
        {
          transform: pan.getTranslateTransform(),
          opacity,
          zIndex: item.isDragging ? 1000 : 1,
        },
      ]}
      {...(isDraggable ? panResponder.panHandlers : {})}
    >
      {renderContent()}
    </Animated.View>
  );
};

// ============================================================================
// Main FieldArray Component
// ============================================================================

export function FieldArray<T extends Record<string, any> = Record<string, any>>({
  name,
  items: externalItems = [],
  renderItem,
  defaultItem,
  min = 0,
  max,
  onChange,
  onItemAdd,
  onItemRemove,
  onItemUpdate,
  onReorder,
  validation,
  sortable = true,
  duplicatable = true,
  collapsible = false,
  showIndex = true,
  showControls = true,
  addButtonText = 'Add Item',
  removeButtonText = 'Remove',
  emptyMessage = 'No items added yet',
  confirmRemove = true,
  animateChanges = true,
  style,
  containerStyle,
  itemStyle,
  headerComponent,
  footerComponent,
  itemSeparator,
}: FieldArrayProps<T>) {
  const { theme } = useTheme();
  const isDark = theme.isDark;
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { selection, warning } = useHaptic();
  const shouldAnimate = animateChanges && !reduceMotion && !screenReader;
  const resolvedColors = useMemo(
    () => ({
      disabled: theme.colors.text.disabled,
      text: theme.colors.text.primary,
      textSecondary: theme.colors.text.secondary,
      error: theme.colors.semantic.error,
      border: theme.colors.border.secondary,
      surface: theme.colors.surface.primary,
      surfaceAlt: theme.colors.surface.secondary,
    }),
    [theme]
  );

  const announceConstraint = useCallback(
    (message: string) => {
      if (!screenReader) {
        warning();
      }
      announceAccessibility(message, { queue: true });
    },
    [screenReader, warning]
  );

  const triggerSelectionFeedback = useCallback(() => {
    if (!screenReader) {
      selection();
    }
  }, [screenReader, selection]);

  const mapToFieldItems = useCallback(
    (sourceItems: T[]): FieldArrayItem<T>[] =>
      sourceItems.map((data, index) => ({
        id: generateId(),
        data,
        index,
      })),
    []
  );

  const [items, setItems] = useState<FieldArrayItem<T>[]>(() => mapToFieldItems(externalItems));
  const [collapsedItems, setCollapsedItems] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const itemHeights = useRef<Record<string, number>>({});
  const externalItemsKey = useMemo(() => JSON.stringify(externalItems), [externalItems]);
  const lastExternalItemsKey = useRef(externalItemsKey);

  /**
   * Generate unique ID for items
   */
  function generateId(): string {
    return `field-array-item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  /**
   * Get default item value
   */
  const getDefaultItem = useCallback((): T => {
    if (typeof defaultItem === 'function') {
      return defaultItem();
    }
    return defaultItem || ({} as T);
  }, [defaultItem]);

  /**
   * Validate item
   */
  const validateItem = useCallback(
    (item: T, index: number): string | undefined => {
      if (!validation) return undefined;
      return validation(item, index);
    },
    [validation]
  );

  /**
   * Validate all items
   */
  const validateAllItems = useCallback((): boolean => {
    if (!validation) return true;

    const newErrors: Record<string, string> = {};
    let isValid = true;

    items.forEach((item, index) => {
      const error = validateItem(item.data, index);
      if (error) {
        newErrors[item.id] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  }, [items, validateItem, validation]);

  useEffect(() => {
    if (lastExternalItemsKey.current === externalItemsKey) {
      return;
    }

    lastExternalItemsKey.current = externalItemsKey;
    setItems(mapToFieldItems(externalItems));
    setErrors({});
    setCollapsedItems(new Set());
    setDraggedIndex(null);
  }, [externalItems, externalItemsKey, mapToFieldItems]);

  // ============================================================================
  // Helper Functions
  // ============================================================================

  const helpers: FieldArrayHelpers<T> = useMemo(
    () => ({
      add: (item?: T) => {
        if (max && items.length >= max) {
          announceConstraint(`You can only add up to ${max} items.`);
          Alert.alert('Maximum Reached', `You can only add up to ${max} items.`);
          return;
        }

        const newItem: FieldArrayItem<T> = {
          id: generateId(),
          data: item || getDefaultItem(),
          index: items.length,
          isNew: true,
        };

        triggerSelectionFeedback();

        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const newItems = [...items, newItem];
        setItems(newItems);
        onChange?.(newItems.map((i) => i.data));
        onItemAdd?.(newItem.data, newItem.index);
      },

      remove: (index: number) => {
        if (min && items.length <= min) {
          announceConstraint(`You must have at least ${min} items.`);
          Alert.alert('Minimum Required', `You must have at least ${min} items.`);
          return;
        }

        const removeItem = () => {
          const removedItem = items[index];
          if (!removedItem) return;

          triggerSelectionFeedback();

          if (shouldAnimate) {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          }

          const newItems = items
            .filter((_, i) => i !== index)
            .map((item, i) => ({ ...item, index: i }));

          setItems(newItems);
          onChange?.(newItems.map((i) => i.data));
          onItemRemove?.(removedItem.data, index);

          // Remove error for this item
          const newErrors = { ...errors };
          delete newErrors[removedItem.id];
          setErrors(newErrors);
        };

        if (confirmRemove) {
          Alert.alert('Confirm Removal', 'Are you sure you want to remove this item?', [
            { text: 'Cancel', style: 'cancel' },
            { text: removeButtonText, style: 'destructive', onPress: removeItem },
          ]);
        } else {
          removeItem();
        }
      },

      update: (index: number, data: Partial<T>) => {
        const item = items[index];
        if (!item) return;

        const updatedItem = {
          ...item,
          data: { ...item.data, ...data },
        };

        const newItems = [...items];
        newItems[index] = updatedItem;

        setItems(newItems);
        onChange?.(newItems.map((i) => i.data));
        onItemUpdate?.(updatedItem.data, index);

        // Validate updated item
        if (validation) {
          const error = validateItem(updatedItem.data, index);
          setErrors((prev) => {
            const next = { ...prev };
            if (error) {
              next[item.id] = error;
            } else {
              delete next[item.id];
            }
            return next;
          });
        }
      },

      move: (from: number, to: number) => {
        if (from === to) return;

        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const newItems = [...items];
        const [movedItem] = newItems.splice(from, 1);
        if (!movedItem) {
          return;
        }
        newItems.splice(to, 0, movedItem);

        const reindexedItems = newItems.map((item, index) => ({
          ...item,
          index,
        }));

        setItems(reindexedItems);
        onChange?.(reindexedItems.map((i) => i.data));
        onReorder?.(reindexedItems.map((i) => i.data));
      },

      insert: (index: number, item: T) => {
        if (max && items.length >= max) {
          announceConstraint(`You can only add up to ${max} items.`);
          Alert.alert('Maximum Reached', `You can only add up to ${max} items.`);
          return;
        }

        const newItem: FieldArrayItem<T> = {
          id: generateId(),
          data: item,
          index,
          isNew: true,
        };

        triggerSelectionFeedback();

        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const newItems = [...items];
        newItems.splice(index, 0, newItem);

        const reindexedItems = newItems.map((item, i) => ({
          ...item,
          index: i,
        }));

        setItems(reindexedItems);
        onChange?.(reindexedItems.map((i) => i.data));
        onItemAdd?.(newItem.data, index);
      },

      replace: (index: number, item: T) => {
        const existingItem = items[index];
        if (!existingItem) return;

        const newItem: FieldArrayItem<T> = {
          ...existingItem,
          data: item,
        };

        const newItems = [...items];
        newItems[index] = newItem;

        setItems(newItems);
        onChange?.(newItems.map((i) => i.data));
        onItemUpdate?.(item, index);
      },

      swap: (indexA: number, indexB: number) => {
        if (indexA === indexB) return;

        triggerSelectionFeedback();

        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const newItems = [...items];
        const itemA = newItems[indexA];
        const itemB = newItems[indexB];
        if (!itemA || !itemB) {
          return;
        }
        [newItems[indexA], newItems[indexB]] = [itemB, itemA];

        const reindexedItems = newItems.map((item, index) => ({
          ...item,
          index,
        }));

        setItems(reindexedItems);
        onChange?.(reindexedItems.map((i) => i.data));
        onReorder?.(reindexedItems.map((i) => i.data));
      },

      clear: () => {
        if (min > 0) {
          announceConstraint(`You must have at least ${min} items.`);
          Alert.alert('Cannot Clear', `You must have at least ${min} items.`);
          return;
        }

        Alert.alert('Clear All Items', 'Are you sure you want to remove all items?', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear All',
            style: 'destructive',
            onPress: () => {
              triggerSelectionFeedback();

              if (shouldAnimate) {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              }
              setItems([]);
              setErrors({});
              onChange?.([]);
            },
          },
        ]);
      },

      reset: (newItems: T[]) => {
        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const resetItems = newItems.map((data, index) => ({
          id: generateId(),
          data,
          index,
        }));

        setItems(resetItems);
        setErrors({});
        onChange?.(newItems);
      },

      duplicate: (index: number) => {
        if (max && items.length >= max) {
          announceConstraint(`You can only add up to ${max} items.`);
          Alert.alert('Maximum Reached', `You can only add up to ${max} items.`);
          return;
        }

        const itemToDuplicate = items[index];
        if (!itemToDuplicate) return;

        const duplicatedItem: FieldArrayItem<T> = {
          id: generateId(),
          data: { ...itemToDuplicate.data },
          index: index + 1,
          isNew: true,
        };

        triggerSelectionFeedback();

        if (shouldAnimate) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }

        const newItems = [...items];
        newItems.splice(index + 1, 0, duplicatedItem);

        const reindexedItems = newItems.map((item, i) => ({
          ...item,
          index: i,
        }));

        setItems(reindexedItems);
        onChange?.(reindexedItems.map((i) => i.data));
        onItemAdd?.(duplicatedItem.data, index + 1);
      },

      validate: (index?: number) => {
        if (index !== undefined) {
          const item = items[index];
          if (!item) return true;

          const error = validateItem(item.data, index);
          setErrors((prev) => {
            const next = { ...prev };
            if (error) {
              next[item.id] = error;
            } else {
              delete next[item.id];
            }
            return next;
          });
          return !error;
        }

        return validateAllItems();
      },
    }),
    [
      items,
      max,
      min,
      errors,
      announceConstraint,
      confirmRemove,
      removeButtonText,
      getDefaultItem,
      onChange,
      onItemAdd,
      onItemRemove,
      onItemUpdate,
      onReorder,
      shouldAnimate,
      triggerSelectionFeedback,
      validation,
      validateItem,
      validateAllItems,
    ]
  );

  // ============================================================================
  // Drag and Drop Handlers
  // ============================================================================

  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);

  const handleDragMove = useCallback(
    (index: number, dy: number) => {
      if (!sortable || draggedIndex === null) return;

      const item = items[index];
      if (!item) {
        return;
      }

      const itemHeight = itemHeights.current[item.id] || 80;
      const targetIndex = Math.round(index + dy / itemHeight);

      if (targetIndex !== index && targetIndex >= 0 && targetIndex < items.length) {
        helpers.move(index, targetIndex);
        setDraggedIndex(targetIndex);
      }
    },
    [sortable, draggedIndex, items, helpers]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
  }, []);

  // ============================================================================
  // Render Functions
  // ============================================================================

  const toggleCollapse = useCallback(
    (id: string) => {
      if (!collapsible) return;

      setCollapsedItems((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(id)) {
          newSet.delete(id);
        } else {
          newSet.add(id);
        }
        return newSet;
      });
    },
    [collapsible]
  );

  const renderItemControls = (item: FieldArrayItem<T>, index: number) => {
    if (!showControls) return null;

    const moveUpDisabled = index === 0;
    const moveDownDisabled = index === items.length - 1;
    const duplicateDisabled = max !== undefined && items.length >= max;
    const removeDisabled = min !== undefined && items.length <= min;

    const getControlStyle = (pressed: boolean, disabled: boolean) => [
      styles.controlButton,
      {
        minWidth: touchTargets.minimum,
        minHeight: touchTargets.minimum,
        borderRadius: theme.borderRadius.md,
        backgroundColor: disabled
          ? 'transparent'
          : pressed
            ? withOpacity(theme.colors.interactive.primary, 0.08)
            : 'transparent',
        opacity: disabled ? 0.5 : 1,
      },
    ];

    return (
      <View style={styles.itemControls}>
        {sortable && items.length > 1 && (
          <Pressable
            style={({ pressed }) => getControlStyle(pressed, moveUpDisabled)}
            onPress={() => {
              triggerSelectionFeedback();
              helpers.move(index, Math.max(0, index - 1));
            }}
            disabled={moveUpDisabled}
            accessibilityRole="button"
            accessibilityLabel={`Move item ${index + 1} up`}
          >
            <Icon
              name="arrow-up"
              size={16}
              color={moveUpDisabled ? resolvedColors.disabled : resolvedColors.text}
            />
          </Pressable>
        )}
        {sortable && items.length > 1 && (
          <Pressable
            style={({ pressed }) => getControlStyle(pressed, moveDownDisabled)}
            onPress={() => {
              triggerSelectionFeedback();
              helpers.move(index, Math.min(items.length - 1, index + 1));
            }}
            disabled={moveDownDisabled}
            accessibilityRole="button"
            accessibilityLabel={`Move item ${index + 1} down`}
          >
            <Icon
              name="arrow-down"
              size={16}
              color={moveDownDisabled ? resolvedColors.disabled : resolvedColors.text}
            />
          </Pressable>
        )}
        {duplicatable && (
          <Pressable
            style={({ pressed }) => getControlStyle(pressed, duplicateDisabled)}
            onPress={() => {
              triggerSelectionFeedback();
              helpers.duplicate(index);
            }}
            disabled={duplicateDisabled}
            accessibilityRole="button"
            accessibilityLabel={`Duplicate item ${index + 1}`}
          >
            <Icon
              name="copy"
              size={16}
              color={duplicateDisabled ? resolvedColors.disabled : resolvedColors.text}
            />
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [
            ...getControlStyle(pressed, removeDisabled),
            !removeDisabled && pressed
              ? { backgroundColor: withOpacity(theme.colors.semantic.error, 0.08) }
              : null,
          ]}
          onPress={() => {
            triggerSelectionFeedback();
            helpers.remove(index);
          }}
          disabled={removeDisabled}
          accessibilityRole="button"
          accessibilityLabel={`Remove item ${index + 1}`}
        >
          <Icon
            name="trash"
            size={16}
            color={removeDisabled ? resolvedColors.disabled : resolvedColors.error}
          />
        </Pressable>
      </View>
    );
  };

  const renderItemContent = (item: FieldArrayItem<T>, index: number) => {
    const isCollapsed = collapsedItems.has(item.id);
    const hasError = errors[item.id];

    return (
      <View
        style={[
          styles.item,
          itemStyle,
          hasError && styles.itemWithError,
          {
            backgroundColor: resolvedColors.surface,
            borderColor: hasError ? resolvedColors.error : withOpacity(resolvedColors.border, 0.24),
            shadowColor: withOpacity(theme.colors.background.overlay, isDark ? 0.4 : 0.18),
            shadowOpacity: 1,
            borderWidth: hasError ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
        onLayout={(event) => {
          itemHeights.current[item.id] = event.nativeEvent.layout.height;
        }}
      >
        {(showIndex || collapsible) && (
          <Pressable
            style={({ pressed }) => [
              styles.itemHeader,
              {
                borderBottomColor: withOpacity(resolvedColors.border, 0.8),
                backgroundColor:
                  collapsible && pressed
                    ? withOpacity(theme.colors.interactive.primary, 0.05)
                    : 'transparent',
              },
            ]}
            onPress={() => {
              triggerSelectionFeedback();
              toggleCollapse(item.id);
            }}
            disabled={!collapsible}
            accessibilityRole={collapsible ? 'button' : undefined}
            accessibilityLabel={
              collapsible ? `${isCollapsed ? 'Expand' : 'Collapse'} item ${index + 1}` : undefined
            }
            accessibilityState={collapsible ? { expanded: !isCollapsed } : undefined}
          >
            <View style={styles.itemHeaderLeft}>
              {showIndex && (
                <Text style={[styles.itemIndex, { color: resolvedColors.textSecondary }]}>
                  #{index + 1}
                </Text>
              )}
              {collapsible && (
                <Icon
                  name={isCollapsed ? 'chevron-right' : 'chevron-down'}
                  size={18}
                  color={resolvedColors.textSecondary}
                />
              )}
            </View>
            {renderItemControls(item, index)}
          </Pressable>
        )}
        {!isCollapsed && (
          <View style={styles.itemContent}>
            {renderItem(item.data, index, helpers)}
            {hasError && (
              <Text
                style={[styles.errorText, { color: resolvedColors.error }]}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                {hasError}
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, style, containerStyle]}>
      {headerComponent}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        accessibilityRole="list"
      >
        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="inbox" size={48} color={resolvedColors.disabled} />
            <Text style={[styles.emptyText, { color: resolvedColors.textSecondary }]}>
              {emptyMessage}
            </Text>
          </View>
        ) : (
          items.map((item, index) => (
            <React.Fragment key={item.id}>
              {sortable && Platform.OS === 'ios' ? (
                <DraggableItem
                  item={item}
                  renderContent={() => renderItemContent(item, index)}
                  onDragStart={handleDragStart}
                  onDragMove={handleDragMove}
                  onDragEnd={handleDragEnd}
                  isDraggable={sortable}
                  itemHeight={itemHeights.current[item.id] || 80}
                />
              ) : (
                renderItemContent(item, index)
              )}
              {itemSeparator && index < items.length - 1 && itemSeparator}
            </React.Fragment>
          ))
        )}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: withOpacity(resolvedColors.border, 0.8) }]}>
        <Button
          title={addButtonText}
          onPress={() => helpers.add()}
          icon="plus"
          disabled={max !== undefined && items.length >= max}
          variant="secondary"
          size="medium"
        />
        {items.length > 0 && (
          <Text style={[styles.itemCount, { color: resolvedColors.textSecondary }]}>
            {items.length} item{items.length !== 1 ? 's' : ''}
            {min !== undefined && ` (min: ${min})`}
            {max !== undefined && ` (max: ${max})`}
          </Text>
        )}
      </View>

      {footerComponent}
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 8,
  },
  item: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 8,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemWithError: {
    borderWidth: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  itemHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIndex: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  itemContent: {
    padding: 16,
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlButton: {
    padding: 8,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'transparent',
  },
  itemCount: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    marginTop: 8,
  },
});

export default FieldArray;
