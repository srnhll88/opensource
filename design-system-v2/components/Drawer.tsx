/**
 * Design System V2 - Drawer
 *
 * Stable side-panel overlay. It uses the shared overlay rules but avoids
 * gesture/Reanimated dependencies so opening and closing cannot freeze Android.
 */

import React, { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useTheme } from '../theme';
import { borderRadius, borderWidth, spacing } from '../tokens';
import {
  getOverlayBackdropColor,
  overlayModalProps,
  overlayScrollProps,
  overlayZIndex,
  resolveOverlayPanelWidth,
} from './overlayBehavior';

export interface DrawerProps {
  visible: boolean;
  onClose: () => void;
  position?: 'left' | 'right';
  width?: number | string;
  children: React.ReactNode;
}

export const Drawer = React.memo<DrawerProps>(
  ({ visible, onClose, position = 'left', width = '80%', children }) => {
    const { theme } = useTheme();
    const { reduceTransparency, screenReader } = useAccessibilitySnapshot();
    const { width: screenWidth } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const isLeft = position === 'left';

    const drawerWidth = useMemo(
      () =>
        resolveOverlayPanelWidth({
          width,
          screenWidth,
          insetLeft: insets.left,
          insetRight: insets.right,
        }),
      [insets.left, insets.right, screenWidth, width]
    );

    const panelStyle = useMemo<ViewStyle>(
      () => ({
        width: drawerWidth,
        left: isLeft ? 0 : undefined,
        right: isLeft ? undefined : 0,
        paddingTop: Math.max(insets.top, spacing[2]),
        paddingBottom: Math.max(insets.bottom, spacing[2]),
        paddingLeft: isLeft ? Math.max(insets.left, 0) : 0,
        paddingRight: isLeft ? 0 : Math.max(insets.right, 0),
        borderRightWidth: isLeft ? borderWidth.thin : 0,
        borderLeftWidth: isLeft ? 0 : borderWidth.thin,
        borderTopRightRadius: isLeft ? borderRadius.xl : 0,
        borderBottomRightRadius: isLeft ? borderRadius.xl : 0,
        borderTopLeftRadius: isLeft ? 0 : borderRadius.xl,
        borderBottomLeftRadius: isLeft ? 0 : borderRadius.xl,
        backgroundColor: theme.colors.surface.elevated,
        borderColor: theme.colors.border.primary,
        ...theme.shadows.lg,
      }),
      [
        drawerWidth,
        insets.bottom,
        insets.left,
        insets.right,
        insets.top,
        isLeft,
        theme.colors.border.primary,
        theme.colors.surface.elevated,
        theme.shadows.lg,
      ]
    );

    return (
      <Modal
        {...overlayModalProps}
        visible={visible}
        animationType={screenReader ? 'none' : 'fade'}
        onRequestClose={onClose}
      >
        <View
          pointerEvents={visible ? 'auto' : 'none'}
          style={[styles.root, { zIndex: overlayZIndex.modal }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close drawer"
            accessibilityHint="Dismiss the side panel"
            onPress={onClose}
            style={[
              styles.backdrop,
              {
                backgroundColor: getOverlayBackdropColor(
                  theme.colors.background.overlay,
                  reduceTransparency ? 1 : 0.86
                ),
              },
            ]}
          />

          <KeyboardAvoidingView
            pointerEvents="box-none"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoiding}
          >
            <View
              pointerEvents="auto"
              style={[styles.panel, panelStyle]}
              accessibilityViewIsModal
              accessibilityLabel="Drawer panel"
            >
              <SafeAreaView style={styles.safeArea}>
                <ScrollView
                  {...overlayScrollProps}
                  keyboardShouldPersistTaps="handled"
                  style={styles.scroll}
                  contentContainerStyle={styles.scrollContent}
                >
                  {children}
                </ScrollView>
              </SafeAreaView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    );
  }
);

Drawer.displayName = 'Drawer';

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  keyboardAvoiding: {
    ...StyleSheet.absoluteFillObject,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    elevation: 24,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});

export default Drawer;
