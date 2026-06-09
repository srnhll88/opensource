/**
 * Design System V2 - Table Header Component
 *
 * Table header with sorting, filtering, and column menu functionality.
 *
 * @version 3.0.0
 * @updated 2025-11-18
 */

import React, { useState, useEffect, useCallback, useRef, memo, ReactNode } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, TextStyle, Modal } from 'react-native';
import { Text } from '../Text';
import { Icon } from '../Icon';
import { Button } from '../Button';
import { Dropdown } from '../Dropdown';
import { Input } from '../Input';
import { useTheme } from '../../theme';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { touchTargets, spacing } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';

const stopModalPropagation = () => undefined;

export interface TableHeaderProps {
  title: string;
  field: string;
  width?: ViewStyle['width'];
  minWidth?: ViewStyle['minWidth'];
  maxWidth?: ViewStyle['maxWidth'];
  align?: 'left' | 'center' | 'right';

  // Sorting
  sortable?: boolean;
  sortDirection?: 'asc' | 'desc' | null;
  onSort?: (field: string, direction: 'asc' | 'desc' | null) => void;

  // Filtering
  filterable?: boolean;
  filterValue?: any;
  filterType?: 'text' | 'number' | 'date' | 'select' | 'range';
  filterOptions?: Array<{ label: string; value: any }>;
  onFilter?: (field: string, value: any) => void;
  onClearFilter?: (field: string) => void;

  // Column menu
  showMenu?: boolean;
  menuItems?: Array<{
    label: string;
    icon?: string;
    action: () => void;
    disabled?: boolean;
  }>;

  // Resizing
  resizable?: boolean;
  onResize?: (field: string, width: number) => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;

  // Custom rendering
  renderHeader?: () => ReactNode;
  renderFilter?: (value: any, onChange: (val: any) => void) => ReactNode;
  renderMenu?: () => ReactNode;

  // Appearance
  style?: ViewStyle;
  titleStyle?: TextStyle;
  sortIconStyle?: ViewStyle;
  filterIconStyle?: ViewStyle;
  menuIconStyle?: ViewStyle;

  // State
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export const TableHeader = memo(
  ({
    title,
    field,
    width,
    minWidth,
    maxWidth,
    align = 'left',

    sortable = false,
    sortDirection = null,
    onSort,

    filterable = false,
    filterValue,
    filterType = 'text',
    filterOptions,
    onFilter,
    onClearFilter,

    showMenu = false,
    menuItems = [],

    resizable = false,
    onResize,
    onResizeStart,
    onResizeEnd,

    renderHeader,
    renderFilter,
    renderMenu,

    style,
    titleStyle,
    sortIconStyle,
    filterIconStyle,
    menuIconStyle,

    selected,
    highlighted,
    disabled,

    accessibilityLabel,
    accessibilityHint,
    testID,
  }: TableHeaderProps) => {
    const { theme } = useTheme();
    const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();
    const { selection } = useHaptic();
    const [showFilterPopover, setShowFilterPopover] = useState(false);
    const [showColumnMenu, setShowColumnMenu] = useState(false);
    const [localFilterValue, setLocalFilterValue] = useState(filterValue);
    const [isResizing, setIsResizing] = useState(false);
    const resizeStartX = useRef(0);
    const resizeStartWidth = useRef(0);

    useEffect(() => {
      setLocalFilterValue(filterValue);
    }, [filterValue]);

    // Handle sort
    const handleSort = useCallback(() => {
      if (!sortable || disabled || !onSort) return;

      let newDirection: 'asc' | 'desc' | null;
      if (sortDirection === null) {
        newDirection = 'asc';
      } else if (sortDirection === 'asc') {
        newDirection = 'desc';
      } else {
        newDirection = null;
      }

      if (!screenReader) {
        selection();
      }
      onSort(field, newDirection);
    }, [sortable, disabled, sortDirection, field, onSort, screenReader, selection]);

    // Handle filter
    const handleFilterApply = useCallback(() => {
      if (onFilter) {
        if (!screenReader) {
          selection();
        }
        onFilter(field, localFilterValue);
      }
      setShowFilterPopover(false);
    }, [field, localFilterValue, onFilter, screenReader, selection]);

    const handleFilterClear = useCallback(() => {
      setLocalFilterValue(null);
      if (onClearFilter) {
        if (!screenReader) {
          selection();
        }
        onClearFilter(field);
      }
      setShowFilterPopover(false);
    }, [field, onClearFilter, screenReader, selection]);

    const handleOpenFilterPopover = useCallback(() => {
      if (!screenReader) {
        selection();
      }
      setShowFilterPopover(true);
    }, [screenReader, selection]);

    const handleCloseFilterPopover = useCallback(() => {
      setShowFilterPopover(false);
    }, []);

    const handleOpenColumnMenu = useCallback(() => {
      if (!screenReader) {
        selection();
      }
      setShowColumnMenu(true);
    }, [screenReader, selection]);

    const handleCloseColumnMenu = useCallback(() => {
      setShowColumnMenu(false);
    }, []);

    const handleColumnMenuItemPress = useCallback(
      (item: NonNullable<TableHeaderProps['menuItems']>[number]) => {
        if (item.disabled) {
          return;
        }
        if (!screenReader) {
          selection();
        }
        item.action();
        setShowColumnMenu(false);
      },
      [screenReader, selection]
    );

    // Handle resize
    const handleResizeStart = useCallback(
      (event: any) => {
        if (!resizable || disabled) return;

        setIsResizing(true);
        resizeStartX.current = event.nativeEvent.pageX;
        resizeStartWidth.current = typeof width === 'number' ? width : 150;

        if (onResizeStart) onResizeStart();
      },
      [resizable, disabled, width, onResizeStart]
    );

    const handleResizeMove = useCallback(
      (event: any) => {
        if (!isResizing || !onResize) return;

        const resolvedMinWidth = typeof minWidth === 'number' ? minWidth : 50;
        const resolvedMaxWidth = typeof maxWidth === 'number' ? maxWidth : 500;
        const delta = event.nativeEvent.pageX - resizeStartX.current;
        const newWidth = Math.max(
          resolvedMinWidth,
          Math.min(resolvedMaxWidth, resizeStartWidth.current + delta)
        );

        onResize(field, newWidth);
      },
      [isResizing, field, minWidth, maxWidth, onResize]
    );

    const handleResizeEnd = useCallback(() => {
      setIsResizing(false);
      if (onResizeEnd) onResizeEnd();
    }, [onResizeEnd]);

    // Render sort icon
    const renderSortIcon = () => {
      if (!sortable) return null;

      return (
        <View style={[styles.sortIcon, sortIconStyle]}>
          {sortDirection === 'asc' ? (
            <Icon name="arrow-up" size="xs" color={theme.colors.interactive.primary} />
          ) : sortDirection === 'desc' ? (
            <Icon name="arrow-down" size="xs" color={theme.colors.interactive.primary} />
          ) : (
            <Icon name="chevron-down" size="xs" color={theme.colors.text.tertiary} />
          )}
        </View>
      );
    };

    // Render filter icon
    const renderFilterIcon = () => {
      if (!filterable) return null;

      const hasFilter = filterValue !== null && filterValue !== undefined && filterValue !== '';

      return (
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Filter ${title}`}
          accessibilityHint={`Opens filter options for ${title}`}
          style={({ pressed }) => [
            styles.filterIcon,
            filterIconStyle,
            pressed && { opacity: 0.82 },
          ]}
          onPress={handleOpenFilterPopover}
        >
          <Icon
            name="filter"
            size="xs"
            color={hasFilter ? theme.colors.interactive.primary : theme.colors.text.tertiary}
          />
        </Pressable>
      );
    };

    // Render menu icon
    const renderMenuIcon = () => {
      if (!showMenu || menuItems.length === 0) return null;

      return (
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`${title} menu`}
          accessibilityHint={`Opens column actions for ${title}`}
          style={({ pressed }) => [styles.menuIcon, menuIconStyle, pressed && { opacity: 0.82 }]}
          onPress={handleOpenColumnMenu}
        >
          <Icon name="more-vertical" size="xs" color={theme.colors.text.tertiary} />
        </Pressable>
      );
    };

    // Render filter popover
    const renderFilterPopover = () => {
      if (!showFilterPopover) return null;

      return (
        <Modal
          visible={showFilterPopover}
          transparent
          animationType={reduceMotion ? 'none' : 'fade'}
          onRequestClose={handleCloseFilterPopover}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={handleCloseFilterPopover}
            accessibilityRole="button"
            accessibilityLabel="Close filter options"
          >
            <Pressable
              onPress={stopModalPropagation}
              accessibilityRole="button"
              accessibilityLabel="Filter options dialog"
            >
              <View
                style={[
                  styles.filterPopover,
                  {
                    backgroundColor: theme.colors.surface.primary,
                    ...theme.shadows.lg,
                    opacity: reduceTransparency ? 0.98 : 1,
                  },
                ]}
              >
                <Text
                  variant="bodyBold"
                  color={theme.colors.text.primary}
                  style={styles.filterTitle}
                >
                  Filter: {title}
                </Text>

                {renderFilter ? (
                  renderFilter(localFilterValue, setLocalFilterValue)
                ) : (
                  <>
                    {filterType === 'text' && (
                      <Input
                        placeholder={`Filter ${title}...`}
                        value={localFilterValue || ''}
                        onChangeText={setLocalFilterValue}
                        style={styles.filterInput}
                      />
                    )}

                    {filterType === 'number' && (
                      <View style={styles.filterNumberContainer}>
                        <Input
                          placeholder="Min"
                          value={localFilterValue?.min ?? ''}
                          onChangeText={(val) =>
                            setLocalFilterValue((prev: any) => ({
                              ...(prev && typeof prev === 'object' ? prev : {}),
                              min: val,
                            }))
                          }
                          keyboardType="numeric"
                          style={StyleSheet.flatten([
                            styles.filterInput,
                            { flex: 1, marginRight: 8 },
                          ])}
                        />
                        <Input
                          placeholder="Max"
                          value={localFilterValue?.max ?? ''}
                          onChangeText={(val) =>
                            setLocalFilterValue((prev: any) => ({
                              ...(prev && typeof prev === 'object' ? prev : {}),
                              max: val,
                            }))
                          }
                          keyboardType="numeric"
                          style={StyleSheet.flatten([styles.filterInput, { flex: 1 }])}
                        />
                      </View>
                    )}

                    {filterType === 'date' && (
                      <Input
                        placeholder="YYYY-MM-DD"
                        value={localFilterValue || ''}
                        onChangeText={setLocalFilterValue}
                        style={styles.filterInput}
                      />
                    )}

                    {filterType === 'range' && (
                      <View style={styles.filterNumberContainer}>
                        <Input
                          placeholder="From"
                          value={localFilterValue?.from ?? ''}
                          onChangeText={(val) =>
                            setLocalFilterValue((prev: any) => ({
                              ...(prev && typeof prev === 'object' ? prev : {}),
                              from: val,
                            }))
                          }
                          style={StyleSheet.flatten([
                            styles.filterInput,
                            { flex: 1, marginRight: 8 },
                          ])}
                        />
                        <Input
                          placeholder="To"
                          value={localFilterValue?.to ?? ''}
                          onChangeText={(val) =>
                            setLocalFilterValue((prev: any) => ({
                              ...(prev && typeof prev === 'object' ? prev : {}),
                              to: val,
                            }))
                          }
                          style={StyleSheet.flatten([styles.filterInput, { flex: 1 }])}
                        />
                      </View>
                    )}

                    {filterType === 'select' && filterOptions && (
                      <Dropdown
                        options={filterOptions}
                        value={localFilterValue}
                        onChange={setLocalFilterValue}
                        placeholder={`Select ${title}...`}
                        style={styles.filterDropdown}
                      />
                    )}
                  </>
                )}

                <View style={styles.filterActions}>
                  <Button
                    variant="ghost"
                    size="small"
                    onPress={handleFilterClear}
                    accessibilityRole="button"
                    accessibilityLabel={`Clear ${title} filter`}
                  >
                    Clear
                  </Button>
                  <Button
                    variant="primary"
                    size="small"
                    onPress={handleFilterApply}
                    accessibilityRole="button"
                    accessibilityLabel={`Apply ${title} filter`}
                    style={{ marginLeft: 8 }}
                  >
                    Apply
                  </Button>
                </View>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      );
    };

    // Render column menu
    const renderColumnMenu = () => {
      if (!showColumnMenu) return null;

      if (renderMenu) {
        return renderMenu();
      }

      return (
        <Modal
          visible={showColumnMenu}
          transparent
          animationType={reduceMotion ? 'none' : 'fade'}
          onRequestClose={handleCloseColumnMenu}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={handleCloseColumnMenu}
            accessibilityRole="button"
            accessibilityLabel="Close column actions"
          >
            <Pressable
              onPress={stopModalPropagation}
              accessibilityRole="button"
              accessibilityLabel="Column actions dialog"
            >
              <View
                style={[
                  styles.columnMenu,
                  {
                    backgroundColor: theme.colors.surface.primary,
                    ...theme.shadows.lg,
                    opacity: reduceTransparency ? 0.98 : 1,
                  },
                ]}
              >
                {menuItems.map((item, index) => (
                  <Pressable
                    key={`${item.label}-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ disabled: item.disabled }}
                    style={({ pressed }) => [
                      styles.menuItem,
                      item.disabled && styles.menuItemDisabled,
                      pressed &&
                        !item.disabled && {
                          backgroundColor: withOpacity(theme.colors.interactive.primary, 0.08),
                        },
                    ]}
                    onPress={() => handleColumnMenuItemPress(item)}
                    disabled={item.disabled}
                  >
                    {item.icon && (
                      <Icon
                        name={item.icon}
                        size="sm"
                        color={
                          item.disabled ? theme.colors.text.disabled : theme.colors.text.primary
                        }
                        style={{ marginRight: 12 }}
                      />
                    )}
                    <Text
                      variant="body"
                      color={item.disabled ? theme.colors.text.disabled : theme.colors.text.primary}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      );
    };

    if (renderHeader) {
      return (
        <View
          style={[
            styles.header,
            {
              width,
              minWidth,
              maxWidth,
              backgroundColor: highlighted
                ? theme.colors.surface.secondary
                : selected
                  ? `${theme.colors.interactive.primary}10`
                  : 'transparent',
            },
            style,
          ]}
        >
          {renderHeader()}
        </View>
      );
    }

    return (
      <View
        style={[
          styles.header,
          {
            width,
            minWidth,
            maxWidth,
            backgroundColor: highlighted
              ? theme.colors.surface.secondary
              : selected
                ? `${theme.colors.interactive.primary}10`
                : 'transparent',
          },
          style,
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.headerContent,
            {
              justifyContent:
                align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
            },
            pressed && sortable && !disabled && { opacity: 0.82 },
          ]}
          onPress={handleSort}
          disabled={!sortable || disabled}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || `${title} column header`}
          accessibilityHint={
            accessibilityHint || (sortable ? `Tap to sort by ${title}` : undefined)
          }
          accessibilityState={{
            selected,
            disabled,
          }}
          testID={testID}
        >
          <Text
            variant="bodySmall"
            weight="semibold"
            color={disabled ? theme.colors.text.disabled : theme.colors.text.primary}
            style={[
              {
                textAlign: align,
              },
              titleStyle,
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>

          {renderSortIcon()}
        </Pressable>

        <View style={styles.headerActions}>
          {renderFilterIcon()}
          {renderMenuIcon()}
        </View>

        {resizable && (
          <View
            style={[
              styles.resizeHandle,
              {
                backgroundColor: isResizing
                  ? theme.colors.interactive.primary
                  : theme.colors.border.primary,
              },
            ]}
            onStartShouldSetResponder={() => true}
            onResponderGrant={handleResizeStart}
            onResponderMove={handleResizeMove}
            onResponderRelease={handleResizeEnd}
          />
        )}

        {renderFilterPopover()}
        {renderColumnMenu()}
      </View>
    );
  }
);

TableHeader.displayName = 'TableHeader';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    minHeight: touchTargets.minimum,
    position: 'relative',
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTargets.minimum,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortIcon: {
    marginLeft: 4,
  },
  filterIcon: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[1],
  },
  menuIcon: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[1],
  },
  resizeHandle: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: withOpacity('#000000', 0.32),
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  filterPopover: {
    borderRadius: 12,
    padding: spacing[4],
    minWidth: 280,
    maxWidth: 400,
  },
  filterTitle: {
    marginBottom: spacing[3],
  },
  filterInput: {
    marginBottom: spacing[2],
  },
  filterNumberContainer: {
    flexDirection: 'row',
    marginBottom: spacing[2],
  },
  filterDropdown: {
    marginBottom: spacing[2],
  },
  filterActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing[3],
  },
  columnMenu: {
    borderRadius: 8,
    padding: spacing[2],
    minWidth: 200,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTargets.minimum,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: 4,
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
});

export default TableHeader;
