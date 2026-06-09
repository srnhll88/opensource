/**
 * Design System V2 - Popover Component
 *
 * Floating content menu with positioning.
 * Updated to use Reanimated and theme system.
 *
 * @version 2.1.0
 * @updated 2025-12-01
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Pressable,
  StyleSheet,
  LayoutRectangle,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import Reanimated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { Divider } from './Divider';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing } from '../tokens';
import { getOverlayBackdropColor, overlayModalProps, overlayZIndex } from './overlayBehavior';

export interface PopoverItem {
  label: string;
  icon?: IconName;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export type PopoverPosition = 'top' | 'bottom' | 'left' | 'right';

export interface PopoverProps {
  items: PopoverItem[];
  position?: PopoverPosition;
  children: React.ReactNode;
  title?: string;
  style?: ViewStyle;
}

export const Popover: React.FC<PopoverProps> = ({
  items,
  position = 'bottom',
  children,
  title,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const [visible, setVisible] = useState(false);
  const [layout, setLayout] = useState<LayoutRectangle | null>(null);
  const [popoverSize, setPopoverSize] = useState({ width: 220, height: 0 });
  const triggerRef = useRef<View>(null);

  const handleOpen = () => {
    if (!screenReader) {
      trigger('selection');
    }
    triggerRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setLayout({ x: pageX, y: pageY, width, height });
      setVisible(true);
    });
  };

  const handleItemPress = (item: PopoverItem) => {
    if (item.disabled) return;
    if (!screenReader) {
      trigger('light');
    }
    setVisible(false);
    item.onPress();
  };

  const popoverStyle = useMemo(() => {
    if (!layout) return {};

    const offset = spacing[2];
    const edgePadding = spacing[3];
    const availableWidth = screenWidth - edgePadding * 2;
    const computedWidth = Math.min(popoverSize.width, availableWidth);

    const getRawPosition = (candidate: PopoverPosition) => {
      switch (candidate) {
        case 'top':
          return {
            top: layout.y - popoverSize.height - offset,
            left: layout.x + layout.width / 2 - computedWidth / 2,
          };
        case 'bottom':
          return {
            top: layout.y + layout.height + offset,
            left: layout.x + layout.width / 2 - computedWidth / 2,
          };
        case 'left':
          return {
            top: layout.y + layout.height / 2 - popoverSize.height / 2,
            left: layout.x - computedWidth - offset,
          };
        case 'right':
          return {
            top: layout.y + layout.height / 2 - popoverSize.height / 2,
            left: layout.x + layout.width + offset,
          };
      }
    };

    const fitsWithinViewport = (candidate: PopoverPosition) => {
      const raw = getRawPosition(candidate);
      return (
        raw.top >= edgePadding &&
        raw.left >= edgePadding &&
        raw.top + popoverSize.height <= screenHeight - edgePadding &&
        raw.left + computedWidth <= screenWidth - edgePadding
      );
    };

    const fallbackOrder: Record<PopoverPosition, PopoverPosition[]> = {
      bottom: ['bottom', 'top', 'right', 'left'],
      top: ['top', 'bottom', 'right', 'left'],
      right: ['right', 'left', 'bottom', 'top'],
      left: ['left', 'right', 'bottom', 'top'],
    };

    const resolvedPosition =
      fallbackOrder[position].find((candidate) => fitsWithinViewport(candidate)) ?? position;
    const rawPosition = getRawPosition(resolvedPosition);

    return {
      top: Math.max(
        edgePadding,
        Math.min(rawPosition.top, screenHeight - popoverSize.height - edgePadding)
      ),
      left: Math.max(
        edgePadding,
        Math.min(rawPosition.left, screenWidth - computedWidth - edgePadding)
      ),
      width: computedWidth,
      opacity: popoverSize.height > 0 ? 1 : 0,
    };
  }, [layout, popoverSize.height, popoverSize.width, position, screenHeight, screenWidth]);

  return (
    <>
      <Pressable
        ref={triggerRef}
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityState={{ expanded: visible }}
        accessibilityHint="Opens a popover menu"
      >
        {children}
      </Pressable>

      <Modal
        {...overlayModalProps}
        visible={visible}
        animationType="none"
        onRequestClose={() => setVisible(false)}
      >
        <View
          style={[styles.backdrop, { zIndex: overlayZIndex.backdrop }]}
          accessibilityViewIsModal
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close popover"
            accessibilityHint="Dismiss the popover menu"
          />
          <View
            pointerEvents="none"
            style={[
              styles.backdropOverlay,
              { backgroundColor: getOverlayBackdropColor(theme.colors.background.overlay, 0.2) },
            ]}
          />

          {layout && (
            <Reanimated.View
              entering={shouldAnimateVisuals ? ZoomIn.duration(200) : undefined}
              exiting={shouldAnimateVisuals ? ZoomOut.duration(150) : undefined}
              style={[
                styles.popover,
                {
                  backgroundColor: theme.colors.surface.elevated,
                  borderRadius: theme.borderRadius.lg,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  zIndex: overlayZIndex.surface,
                  elevation: overlayZIndex.surface,
                },
                popoverStyle,
                style,
              ]}
              accessibilityRole="menu"
              accessibilityLabel={title || 'Popover menu'}
              onLayout={(event) => {
                const { width, height } = event.nativeEvent.layout;
                if (width !== popoverSize.width || height !== popoverSize.height) {
                  setPopoverSize({ width, height });
                }
              }}
            >
              {title && (
                <>
                  <View style={[styles.header, { padding: theme.spacing[3] }]}>
                    <Text variant="bodyBold" color={theme.colors.text.primary}>
                      {title}
                    </Text>
                  </View>
                  <Divider />
                </>
              )}

              {items.map((item, index) => (
                <Pressable
                  key={`${item.label}-${index}`}
                  style={[
                    styles.item,
                    {
                      paddingHorizontal: theme.spacing[3],
                      paddingVertical: theme.spacing[3],
                      minHeight: 48,
                      borderTopWidth: index > 0 && !title ? 1 : 0,
                      borderTopColor: theme.colors.border.secondary,
                    },
                    item.disabled && { opacity: 0.5 },
                  ]}
                  onPress={() => handleItemPress(item)}
                  disabled={item.disabled}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ disabled: item.disabled }}
                >
                  {item.icon && (
                    <Icon
                      name={item.icon}
                      size="sm"
                      color={
                        item.disabled
                          ? theme.colors.text.disabled
                          : item.destructive
                            ? theme.colors.semantic.error
                            : theme.colors.text.primary
                      }
                      style={styles.icon}
                    />
                  )}
                  <Text
                    variant="body"
                    color={
                      item.disabled
                        ? theme.colors.text.disabled
                        : item.destructive
                          ? theme.colors.semantic.error
                          : theme.colors.text.primary
                    }
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </Reanimated.View>
          )}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  backdropOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  popover: {
    position: 'absolute',
    minWidth: 180,
    maxWidth: 300,
  },
  header: {},
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 12,
  },
});

export default Popover;
