/**
 * @fileoverview Pinchable Gesture Component
 * @module animations/gestures/Pinchable
 *
 * Provides pinch-to-zoom functionality with min/max scale limits,
 * double-tap to zoom, and smooth reset animations.
 * Uses React Native Gesture Handler v2 and Reanimated.
 *
 * @example
 * ```tsx
 * <Pinchable
 *   minScale={0.5}
 *   maxScale={3}
 *   doubleTapScale={2}
 * >
 *   <Image source={imageSource} />
 * </Pinchable>
 * ```
 */

import React, { ReactNode } from 'react';
import {
  View,
  ViewStyle,
  ImageStyle,
  StyleProp,
  Dimensions,
  Image,
  ImageSourcePropType,
  StyleSheet,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Types
interface PinchableProps {
  children: ReactNode;
  minScale?: number;
  maxScale?: number;
  initialScale?: number;
  doubleTapScale?: number;
  enableDoubleTap?: boolean;
  enablePan?: boolean;
  enableRotation?: boolean;
  panBoundaries?: boolean;
  onScaleChange?: (scale: number) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface ZoomableImageProps {
  source: ImageSourcePropType;
  minScale?: number;
  maxScale?: number;
  doubleTapScale?: number;
  enablePan?: boolean;
  enableRotation?: boolean;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Pinchable Component
 * Makes content pinchable with zoom capabilities
 */
export const Pinchable: React.FC<PinchableProps> = ({
  children,
  minScale = 0.5,
  maxScale = 3,
  initialScale = 1,
  doubleTapScale = 2,
  enableDoubleTap = true,
  enablePan = true,
  enableRotation = false,
  panBoundaries = true,
  onScaleChange,
  style,
  testID,
}) => {
  const scale = useSharedValue(initialScale);
  const savedScale = useSharedValue(initialScale);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslationX = useSharedValue(0);
  const savedTranslationY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const savedRotation = useSharedValue(0);

  const clamp = (value: number, min: number, max: number) => {
    'worklet';
    return Math.min(max, Math.max(min, value));
  };

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      savedScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.min(Math.max(savedScale.value * e.scale, minScale), maxScale);
      if (onScaleChange) runOnJS(onScaleChange)(scale.value);
    })
    .onEnd(() => {
      if (scale.value < minScale) {
        scale.value = withSpring(minScale);
      } else if (scale.value > maxScale) {
        scale.value = withSpring(maxScale);
      }
    });

  const panGesture = Gesture.Pan()
    .enabled(enablePan)
    .averageTouches(true) // important for smooth panning while pinching
    .onStart(() => {
      savedTranslationX.value = translateX.value;
      savedTranslationY.value = translateY.value;
    })
    .onUpdate((e) => {
      const nextX = savedTranslationX.value + e.translationX;
      const nextY = savedTranslationY.value + e.translationY;

      if (!panBoundaries) {
        translateX.value = nextX;
        translateY.value = nextY;
        return;
      }

      const boundaryScale = Math.max(scale.value, 1);
      const maxOffsetX = ((boundaryScale - 1) * screenWidth) / 2;
      const maxOffsetY = ((boundaryScale - 1) * screenHeight) / 2;

      translateX.value = clamp(nextX, -maxOffsetX, maxOffsetX);
      translateY.value = clamp(nextY, -maxOffsetY, maxOffsetY);
    })
    .onEnd(() => {
      // Optional: Add decay or boundary check here
    });

  const rotationGesture = Gesture.Rotation()
    .enabled(enableRotation)
    .onStart(() => {
      savedRotation.value = rotation.value;
    })
    .onUpdate((e) => {
      rotation.value = savedRotation.value + e.rotation;
    });

  const doubleTapGesture = Gesture.Tap()
    .enabled(enableDoubleTap)
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value > 1) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      } else {
        scale.value = withSpring(doubleTapScale);
      }
    });

  // Compose gestures
  // Race double tap against others? Or standard composition.
  // Usually Pinch/Pan/Rotation happen simultaneously.
  const composed = Gesture.Simultaneous(pinchGesture, panGesture, rotationGesture);
  const finalGesture = enableDoubleTap ? Gesture.Exclusive(doubleTapGesture, composed) : composed;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotation.value}rad` },
    ] as const,
  }));

  return (
    <GestureDetector gesture={finalGesture}>
      <Reanimated.View testID={testID} style={[style, animatedStyle]}>
        {children}
      </Reanimated.View>
    </GestureDetector>
  );
};

/**
 * ZoomableImage Component
 * Image with built-in zoom capabilities
 */
export const ZoomableImage: React.FC<ZoomableImageProps> = ({
  source,
  minScale = 1,
  maxScale = 5,
  doubleTapScale = 2.5,
  enablePan = true,
  enableRotation = false,
  resizeMode = 'contain',
  style,
  containerStyle,
}) => {
  return (
    <View style={[styles.imageContainer, containerStyle]}>
      <Pinchable
        minScale={minScale}
        maxScale={maxScale}
        doubleTapScale={doubleTapScale}
        enablePan={enablePan}
        enableRotation={enableRotation}
        style={{ flex: 1 }}
      >
        <Image source={source} style={[styles.image, style]} resizeMode={resizeMode} />
      </Pinchable>
    </View>
  );
};

export const ZoomView: React.FC<PinchableProps> = (props) => <Pinchable {...props} />;

const styles = StyleSheet.create({
  imageContainer: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: 'black',
  },
  image: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});

export default {
  Pinchable,
  ZoomableImage,
  ZoomView,
};
