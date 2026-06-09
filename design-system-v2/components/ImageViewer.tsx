/**
 * Design System V2 - ImageViewer Component
 *
 * Pinch-to-zoom lightbox gallery for photos.
 *
 * Features:
 * - Pinch to zoom with Reanimated
 * - Double-tap to zoom in/out
 * - Pan to move when zoomed
 * - Swipe to dismiss
 * - Gallery mode with horizontal paging
 * - Header with close button
 * - Share/download actions
 * - Dark backdrop
 * - Smooth spring animations
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Image,
  Modal,
  Pressable,
  FlatList,
  useWindowDimensions,
  ViewStyle,
  ActivityIndicator,
  StatusBar,
  Platform,
  ListRenderItemInfo,
  ImageStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spacing, borderRadius, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

type ViewerTransform = NonNullable<ViewStyle['transform']>;

// ============================================================================
// TYPES
// ============================================================================

export interface ImageSource {
  /** Image URI */
  uri: string;
  /** Optional caption */
  caption?: string;
  /** Image dimensions (for optimal layout) */
  width?: number;
  height?: number;
}

export interface ImageViewerProps {
  /** Array of images */
  images: ImageSource[];
  /** Whether the viewer is visible */
  visible: boolean;
  /** Initial image index */
  initialIndex?: number;
  /** Called when viewer is closed */
  onClose: () => void;
  /** Called when share is pressed */
  onShare?: (image: ImageSource, index: number) => void;
  /** Show page indicator */
  showPagination?: boolean;
  /** Header background color */
  headerBackground?: string;
}

// ============================================================================
// ZOOMABLE IMAGE SUB-COMPONENT
// ============================================================================

interface ZoomableImageProps {
  source: ImageSource;
  screenWidth: number;
  screenHeight: number;
  onDismiss: () => void;
}

const ZoomableImage: React.FC<ZoomableImageProps> = React.memo(
  ({ source, screenWidth, screenHeight, onDismiss }) => {
    const { theme } = useTheme();
    const scale = useSharedValue(1);
    const savedScale = useSharedValue(1);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const savedTranslateX = useSharedValue(0);
    const savedTranslateY = useSharedValue(0);
    const [loading, setLoading] = useState(true);
    const imageStyle = useMemo<ImageStyle>(
      () => ({
        width: screenWidth,
        height: screenHeight * 0.75,
      }),
      [screenHeight, screenWidth]
    );
    const imageSource = useMemo(
      () => ({
        uri: source.uri,
        width: screenWidth,
        height: screenHeight * 0.75,
      }),
      [screenHeight, screenWidth, source.uri]
    );
    const imageAccessibilityLabel = source.caption || 'Gallery image';

    const handleLoadEnd = useCallback(() => {
      setLoading(false);
    }, []);

    const pinch = Gesture.Pinch()
      .onUpdate((event) => {
        scale.value = savedScale.value * event.scale;
      })
      .onEnd(() => {
        if (scale.value < 1) {
          scale.value = withSpring(1, { damping: 15 });
          savedScale.value = 1;
          translateX.value = withSpring(0);
          translateY.value = withSpring(0);
          savedTranslateX.value = 0;
          savedTranslateY.value = 0;
        } else if (scale.value > 4) {
          scale.value = withSpring(4);
          savedScale.value = 4;
        } else {
          savedScale.value = scale.value;
        }
      });

    const pan = Gesture.Pan()
      .minPointers(1)
      .maxPointers(2)
      .onUpdate((event) => {
        if (scale.value > 1) {
          translateX.value = savedTranslateX.value + event.translationX;
          translateY.value = savedTranslateY.value + event.translationY;
        } else {
          // Vertical swipe to dismiss when not zoomed
          translateY.value = event.translationY;
        }
      })
      .onEnd((event) => {
        if (scale.value <= 1) {
          // Swipe to dismiss
          if (Math.abs(translateY.value) > 100 || Math.abs(event.velocityY) > 800) {
            runOnJS(onDismiss)();
          } else {
            translateY.value = withSpring(0);
          }
          translateX.value = withSpring(0);
        } else {
          savedTranslateX.value = translateX.value;
          savedTranslateY.value = translateY.value;
        }
      });

    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .onEnd(() => {
        if (scale.value > 1) {
          // Reset zoom
          scale.value = withSpring(1, { damping: 15 });
          savedScale.value = 1;
          translateX.value = withSpring(0);
          translateY.value = withSpring(0);
          savedTranslateX.value = 0;
          savedTranslateY.value = 0;
        } else {
          // Zoom in
          scale.value = withSpring(2.5, { damping: 15 });
          savedScale.value = 2.5;
        }
      });

    const composed = Gesture.Simultaneous(pinch, pan, doubleTap);

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ] as ViewerTransform,
    }));

    return (
      <GestureDetector gesture={composed}>
        <Reanimated.View
          style={[styles.imageContainer, { width: screenWidth, height: screenHeight }]}
        >
          <Reanimated.View style={animatedStyle}>
            <Image
              source={imageSource}
              style={imageStyle}
              resizeMode="contain"
              onLoadEnd={handleLoadEnd}
              accessibilityRole="image"
              accessibilityLabel={imageAccessibilityLabel}
            />
          </Reanimated.View>
          {loading && (
            <View style={styles.loader}>
              <ActivityIndicator
                size="large"
                color={theme.colors.text.inverse}
                accessibilityRole="progressbar"
                accessibilityLabel="Loading gallery image"
              />
            </View>
          )}
        </Reanimated.View>
      </GestureDetector>
    );
  }
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const ImageViewer: React.FC<ImageViewerProps> = ({
  images,
  visible,
  initialIndex = 0,
  onClose,
  onShare,
  showPagination = true,
  headerBackground,
}) => {
  const { theme } = useTheme();
  const { light: triggerLight } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const reducedMotion = useReducedMotion();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const shouldTriggerHaptics = !screenReader;

  useEffect(() => {
    if (visible) {
      const safeIndex = Math.max(0, Math.min(initialIndex, Math.max(images.length - 1, 0)));
      setCurrentIndex(safeIndex);
    }
  }, [visible, initialIndex, images.length]);

  const handleViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index ?? 0);
    }
  }, []);

  const viewabilityConfig = useMemo(
    () => ({
      itemVisiblePercentThreshold: 50,
    }),
    []
  );

  const currentImage = images[currentIndex];
  const safeCurrentImage = currentImage ?? images[0];

  const handleClosePress = useCallback(() => {
    if (shouldTriggerHaptics) {
      triggerLight();
    }
    onClose();
  }, [onClose, shouldTriggerHaptics, triggerLight]);

  const handleSharePress = useCallback(() => {
    if (shouldTriggerHaptics) {
      triggerLight();
    }
    if (safeCurrentImage) {
      onShare?.(safeCurrentImage, currentIndex);
    }
  }, [currentIndex, onShare, safeCurrentImage, shouldTriggerHaptics, triggerLight]);

  const keyExtractor = useCallback(
    (item: ImageSource, index: number) => `${item.uri}-${index}`,
    []
  );

  const renderImageItem = useCallback(
    ({ item }: ListRenderItemInfo<ImageSource>) => (
      <ZoomableImage
        source={item}
        screenWidth={screenWidth}
        screenHeight={screenHeight}
        onDismiss={onClose}
      />
    ),
    [onClose, screenHeight, screenWidth]
  );

  if (!visible) return null;

  const overlayBackground = headerBackground || withOpacity(theme.colors.background.overlay, 0.82);
  const captionBackground = withOpacity(theme.colors.background.overlay, 0.9);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <StatusBar barStyle="light-content" />
      <View
        style={[
          styles.container,
          { backgroundColor: withOpacity(theme.colors.background.overlay, 0.98) },
        ]}
        accessibilityViewIsModal
        accessible
        accessibilityLabel="Image viewer"
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + spacing[2],
              backgroundColor: overlayBackground,
            },
          ]}
        >
          <Pressable
            onPress={handleClosePress}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={({ pressed }) => [
              styles.headerButton,
              {
                backgroundColor: pressed
                  ? withOpacity(theme.colors.text.inverse, 0.18)
                  : withOpacity(theme.colors.background.overlay, 0.32),
              },
            ]}
            hitSlop={8}
            accessible
          >
            <Icon name="x" size={24} color={theme.colors.text.inverse} />
          </Pressable>

          {showPagination && images.length > 1 && (
            <Text size={15} color={theme.colors.text.inverse} weight="medium">
              {currentIndex + 1} / {images.length}
            </Text>
          )}

          {onShare ? (
            <Pressable
              onPress={handleSharePress}
              accessibilityRole="button"
              accessibilityLabel="Share"
              style={({ pressed }) => [
                styles.headerButton,
                {
                  backgroundColor: pressed
                    ? withOpacity(theme.colors.text.inverse, 0.18)
                    : withOpacity(theme.colors.background.overlay, 0.32),
                },
              ]}
              hitSlop={8}
              accessible
            >
              <Icon name="share" size={22} color={theme.colors.text.inverse} />
            </Pressable>
          ) : (
            <View style={styles.headerButton} />
          )}
        </View>

        {/* Gallery */}
        {images.length === 1 && images[0] ? (
          <ZoomableImage
            source={images[0]}
            screenWidth={screenWidth}
            screenHeight={screenHeight}
            onDismiss={onClose}
          />
        ) : (
          <FlatList
            data={images}
            keyExtractor={keyExtractor}
            renderItem={renderImageItem}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={initialIndex}
            removeClippedSubviews={Platform.OS === 'android'}
            getItemLayout={(_, index) => ({
              length: screenWidth,
              offset: screenWidth * index,
              index,
            })}
            onViewableItemsChanged={handleViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
          />
        )}

        {/* Caption */}
        {currentImage?.caption && (
          <View
            style={[
              styles.caption,
              {
                paddingBottom: insets.bottom + spacing[3],
                backgroundColor: captionBackground,
              },
            ]}
          >
            <Text size={14} color={theme.colors.text.inverse} align="center">
              {currentImage.caption}
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
    zIndex: 10,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  headerButton: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[3],
  },
});

export default ImageViewer;
