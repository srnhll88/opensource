/**
 * Design System V2 - ContextMenu Component
 *
 * Native-feel long-press context menu with haptic feedback.
 * Renders a popover menu anchored to the pressed element.
 *
 * Features:
 * - Long press trigger with haptic feedback
 * - Animated scale-in from press point
 * - Backdrop dismiss
 * - Icon + label + destructive styling
 * - Keyboard shortcut hints
 * - Divider groups
 * - Theme-aware colors
 * - Full accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  ViewStyle,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Reanimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface ContextMenuItem {
  /** Unique key */
  key: string;
  /** Display label */
  label: string;
  /** Feather icon name */
  icon?: FeatherIconName;
  /** Destructive action (red text) */
  destructive?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Keyboard shortcut hint */
  shortcut?: string;
  /** Handler */
  onPress: () => void;
}

export interface ContextMenuGroup {
  /** Group items */
  items: ContextMenuItem[];
}

export interface ContextMenuProps {
  /** The element that triggers the context menu on long press */
  children: React.ReactNode;
  /** Menu items or groups (separated by dividers) */
  items: (ContextMenuItem | ContextMenuGroup)[];
  /** Disable the context menu */
  disabled?: boolean;
  /** Long press duration in ms (default 500) */
  longPressDuration?: number;
  /** Custom style for the trigger wrapper */
  style?: ViewStyle;
}

// ============================================================================
// HELPERS
// ============================================================================

function isGroup(item: ContextMenuItem | ContextMenuGroup): item is ContextMenuGroup {
  return 'items' in item;
}

function flattenItems(items: (ContextMenuItem | ContextMenuGroup)[]): ContextMenuItem[][] {
  const groups: ContextMenuItem[][] = [];
  let currentGroup: ContextMenuItem[] = [];

  for (const item of items) {
    if (isGroup(item)) {
      if (currentGroup.length > 0) {
        groups.push(currentGroup);
        currentGroup = [];
      }
      groups.push(item.items);
    } else {
      currentGroup.push(item);
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ContextMenu: React.FC<ContextMenuProps> = ({
  children,
  items,
  disabled = false,
  longPressDuration = 500,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic } = useHaptic();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  const [visible, setVisible] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [menuSize, setMenuSize] = useState({ width: 220, height: 0 });
  const triggerRef = useRef<View>(null);

  const groups = useMemo(() => flattenItems(items), [items]);

  const handleLongPress = useCallback(() => {
    if (disabled) return;

    if (!screenReader) {
      triggerHaptic('medium');
    }

    // Measure trigger position
    if (triggerRef.current) {
      (triggerRef.current as any).measureInWindow(
        (x: number, y: number, width: number, height: number) => {
          const edgePadding = spacing[3];
          const preferredWidth = Math.min(280, screenWidth - edgePadding * 2);
          const estimatedHeight = Math.max(menuSize.height || 220, 180);
          const fitsBelow = y + height + estimatedHeight <= screenHeight - edgePadding;
          const fitsRight = x + preferredWidth <= screenWidth - edgePadding;

          const menuX = fitsRight
            ? x
            : Math.max(edgePadding, screenWidth - preferredWidth - edgePadding);
          const menuY = fitsBelow
            ? y + height + spacing[1]
            : Math.max(edgePadding, y - estimatedHeight - spacing[1]);

          setMenuPosition({
            x: Math.max(edgePadding, menuX),
            y: Math.max(edgePadding, menuY),
          });
          setVisible(true);
        }
      );
    }
  }, [disabled, triggerHaptic, screenWidth, screenHeight, screenReader, menuSize.height]);

  const handleClose = useCallback(() => {
    setVisible(false);
  }, []);

  const handleItemPress = useCallback(
    (item: ContextMenuItem) => {
      if (item.disabled) return;
      if (!screenReader) {
        triggerHaptic('light');
      }
      setVisible(false);
      // Delay onPress to allow menu close animation
      setTimeout(item.onPress, 150);
    },
    [triggerHaptic, screenReader]
  );

  // ============================================================================
  // STYLES
  // ============================================================================

  const menuStyle = useMemo(
    (): ViewStyle => ({
      position: 'absolute',
      left: menuPosition.x,
      top: menuPosition.y,
      minWidth: 200,
      maxWidth: Math.min(320, screenWidth - spacing[6]),
      backgroundColor: theme.colors.surface.elevated,
      borderRadius: borderRadius.lg,
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 20,
        },
        android: {
          elevation: 12,
        },
      }),
      overflow: 'hidden',
      opacity: menuSize.height > 0 ? 1 : 0,
    }),
    [menuPosition, theme.colors.surface.elevated, screenWidth, menuSize.height]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <>
      <Pressable
        ref={triggerRef}
        onLongPress={handleLongPress}
        delayLongPress={longPressDuration}
        disabled={disabled}
        style={style}
        accessible
        accessibilityRole="button"
        accessibilityHint="Long press for more options"
      >
        {children}
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={handleClose}
        statusBarTranslucent
      >
        <View style={styles.backdrop} accessibilityViewIsModal>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss menu"
            accessibilityHint="Close the context menu"
          />
          <Reanimated.View
            entering={shouldAnimateVisuals ? FadeIn.duration(150) : undefined}
            exiting={shouldAnimateVisuals ? FadeOut.duration(120) : undefined}
            style={menuStyle}
            accessibilityRole="menu"
            accessibilityLabel="Context menu"
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              if (width !== menuSize.width || height !== menuSize.height) {
                setMenuSize({ width, height });
              }
            }}
          >
            {groups.map((group, groupIndex) => (
              <View key={groupIndex}>
                {groupIndex > 0 && (
                  <View
                    style={[styles.divider, { backgroundColor: theme.colors.border.secondary }]}
                  />
                )}
                {group.map((item) => (
                  <Pressable
                    key={item.key}
                    onPress={() => handleItemPress(item)}
                    disabled={item.disabled}
                    accessibilityRole="menuitem"
                    accessibilityLabel={item.label}
                    accessibilityHint={item.shortcut ? `Shortcut ${item.shortcut}` : undefined}
                    accessibilityState={{ disabled: item.disabled }}
                    style={({ pressed }) => [
                      styles.menuItem,
                      { minHeight: spacing[12] },
                      pressed && { backgroundColor: theme.colors.surface.secondary },
                      item.disabled && styles.menuItemDisabled,
                    ]}
                    accessible
                  >
                    {item.icon && (
                      <Icon
                        name={item.icon}
                        size={18}
                        color={
                          item.disabled
                            ? theme.colors.text.disabled
                            : item.destructive
                              ? theme.colors.semantic.error
                              : theme.colors.text.primary
                        }
                      />
                    )}
                    <Text
                      style={styles.menuLabel}
                      color={
                        item.disabled
                          ? theme.colors.text.disabled
                          : item.destructive
                            ? theme.colors.semantic.error
                            : theme.colors.text.primary
                      }
                      size={15}
                    >
                      {item.label}
                    </Text>
                    {item.shortcut && (
                      <Text size={12} color={theme.colors.text.tertiary} style={styles.shortcut}>
                        {item.shortcut}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>
            ))}
          </Reanimated.View>
        </View>
      </Modal>
    </>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing[2],
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    gap: spacing[3],
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
  menuLabel: {
    flex: 1,
  },
  shortcut: {
    marginLeft: spacing[4],
  },
});

export default ContextMenu;
