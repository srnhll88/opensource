/**
 * @fileoverview Swipeable Gesture Component
 * @module animations/gestures/Swipeable
 *
 * Provides swipe gesture recognition with directional callbacks and snap-back animations.
 * Supports threshold configuration and multiple swipe directions.
 * Uses React Native Gesture Handler v2 and Reanimated.
 *
 * @example
 * ```tsx
 * <Swipeable
 *   onSwipeLeft={() => log.info('Swiped left')}
 *   onSwipeRight={() => log.info('Swiped right')}
 *   threshold={50}
 * >
 *   <Card />
 * </Swipeable>
 * ```
 */

import { logger } from '../../../shared/logger';

const log = logger.child('Swipeable');

import React, { ReactNode } from 'react';
import { View, ViewStyle, StyleProp, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';

// Types
type SwipeDirection = 'left' | 'right' | 'up' | 'down';

interface SwipeableProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onSwipeStart?: (direction: SwipeDirection) => void;
  onSwipeEnd?: (direction: SwipeDirection) => void;
  threshold?: number;
  overshootLeft?: boolean;
  overshootRight?: boolean;
  overshootUp?: boolean;
  overshootDown?: boolean;
  friction?: number;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface SwipeableListProps {
  children: ReactNode;
  leftActions?: ReactNode;
  rightActions?: ReactNode;
  onDelete?: () => void;
  onArchive?: () => void;
  actionWidth?: number;
  threshold?: number;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}

/**
 * Swipeable Component
 * Basic swipeable wrapper with directional callbacks
 */
export const Swipeable: React.FC<SwipeableProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onSwipeStart,
  onSwipeEnd,
  threshold = 100,
  overshootLeft = false,
  overshootRight = false,
  overshootUp = false,
  overshootDown = false,
  friction = 2,
  containerStyle,
  style,
  testID,
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const contextX = useSharedValue(0);
  const contextY = useSharedValue(0);

  const pan = Gesture.Pan()
    .onStart(() => {
      contextX.value = translateX.value;
      contextY.value = translateY.value;
    })
    .onUpdate((event) => {
      let dx = event.translationX;
      let dy = event.translationY;

      // Check Direction roughly
      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal
        if (!onSwipeLeft && dx < 0 && !overshootLeft) dx /= friction;
        if (!onSwipeRight && dx > 0 && !overshootRight) dx /= friction;
        translateX.value = contextX.value + dx;
      } else {
        // Vertical
        if (!onSwipeUp && dy < 0 && !overshootUp) dy /= friction;
        if (!onSwipeDown && dy > 0 && !overshootDown) dy /= friction;
        translateY.value = contextY.value + dy;
      }
    })
    .onEnd((event) => {
      const dx = event.translationX;
      const dy = event.translationY;
      let swipeDirection: SwipeDirection | null = null;

      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal
        if (dx > threshold && onSwipeRight) {
          swipeDirection = 'right';
          runOnJS(onSwipeRight)();
        } else if (dx < -threshold && onSwipeLeft) {
          swipeDirection = 'left';
          runOnJS(onSwipeLeft)();
        }
      } else {
        // Vertical
        if (dy > threshold && onSwipeDown) {
          swipeDirection = 'down';
          runOnJS(onSwipeDown)();
        } else if (dy < -threshold && onSwipeUp) {
          swipeDirection = 'up';
          runOnJS(onSwipeUp)();
        }
      }

      if (swipeDirection) {
        if (onSwipeStart) runOnJS(onSwipeStart)(swipeDirection);
        if (onSwipeEnd) runOnJS(onSwipeEnd)(swipeDirection);
      }

      // Reset
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }] as const,
  }));

  return (
    <View style={containerStyle} testID={testID}>
      <GestureDetector gesture={pan}>
        <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>
      </GestureDetector>
    </View>
  );
};

/**
 * SwipeableList Component
 * List item with swipe actions (simplified implementation)
 */
export const SwipeableList: React.FC<SwipeableListProps> = ({
  children,
  leftActions,
  rightActions,
  onDelete,
  onArchive,
  actionWidth = 80,
  threshold = 40,
  containerStyle,
  style,
}) => {
  const translateX = useSharedValue(0);
  const contextX = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10]) // Only activate horizontal
    .onStart(() => {
      contextX.value = translateX.value;
    })
    .onUpdate((event) => {
      translateX.value = contextX.value + event.translationX;
    })
    .onEnd(() => {
      if (translateX.value > threshold && leftActions) {
        // Open left
        translateX.value = withSpring(actionWidth);
      } else if (translateX.value < -threshold && rightActions) {
        // Open right
        translateX.value = withSpring(-actionWidth);
      } else {
        // Close
        translateX.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const leftActionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, actionWidth], [0, 1], Extrapolate.CLAMP),
    transform: [
      {
        translateX: interpolate(
          translateX.value,
          [0, actionWidth],
          [-actionWidth, 0],
          Extrapolate.CLAMP
        ),
      },
    ],
  }));

  const rightActionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-actionWidth, 0], [1, 0], Extrapolate.CLAMP),
    transform: [
      {
        translateX: interpolate(
          translateX.value,
          [-actionWidth, 0],
          [0, actionWidth],
          Extrapolate.CLAMP
        ),
      },
    ],
  }));

  const renderDefaultLeftActions = () => (
    <View style={[styles.actionsContainer, styles.leftActions, { width: actionWidth }]}>
      <Reanimated.View style={[StyleSheet.absoluteFill, leftActionStyle]}>
        <TouchableOpacity style={[styles.actionButton, styles.archiveButton]} onPress={onArchive}>
          <Text style={styles.actionText}>Archive</Text>
        </TouchableOpacity>
      </Reanimated.View>
    </View>
  );

  const renderDefaultRightActions = () => (
    <View style={[styles.actionsContainer, styles.rightActions, { width: actionWidth }]}>
      <Reanimated.View style={[StyleSheet.absoluteFill, rightActionStyle]}>
        <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={onDelete}>
          <Text style={styles.actionText}>Delete</Text>
        </TouchableOpacity>
      </Reanimated.View>
    </View>
  );

  return (
    <View style={[styles.swipeableListContainer, containerStyle]}>
      {(leftActions || onArchive) && (leftActions || renderDefaultLeftActions())}
      {(rightActions || onDelete) && (rightActions || renderDefaultRightActions())}

      <GestureDetector gesture={pan}>
        <Reanimated.View style={[styles.listItem, style, animatedStyle]}>
          {children}
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
};

export const SwipeableCard: React.FC<SwipeableProps> = (props) => <Swipeable {...props} />;

const styles = StyleSheet.create({
  swipeableListContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  listItem: {
    backgroundColor: 'white',
    zIndex: 1,
  },
  actionsContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  leftActions: {
    left: 0,
  },
  rightActions: {
    right: 0,
  },
  actionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  archiveButton: {
    backgroundColor: '#4CAF50',
  },
  deleteButton: {
    backgroundColor: '#F44336',
  },
  actionText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

// Export all components
export default {
  Swipeable,
  SwipeableList,
  SwipeableCard,
};
