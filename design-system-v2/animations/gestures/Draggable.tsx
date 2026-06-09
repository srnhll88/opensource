/**
 * @fileoverview Draggable Gesture Component
 * @module animations/gestures/Draggable
 *
 * Provides drag and drop functionality with boundary constraints, snap to grid,
 * and drop zone detection. Perfect for interactive UIs and games.
 * Uses React Native Gesture Handler v2 and Reanimated.
 *
 * @example
 * ```tsx
 * <Draggable
 *   boundaries={{ top: 0, bottom: 500, left: 0, right: 300 }}
 *   snapToGrid={true}
 *   gridSize={50}
 *   onDragEnd={(position) => log.info('Dropped at', position)}
 * >
 *   <Card />
 * </Draggable>
 *
 * <DragDropContext>
 *   <DropZone onDrop={handleDrop} accepts={['card']}>
 *     <View />
 *   </DropZone>
 * </DragDropContext>
 * ```
 */

import { logger } from '../../../shared/logger';

const log = logger.child('Draggable');

import React, { useRef, ReactNode, createContext, useContext, useCallback } from 'react';
import { View, ViewStyle, StyleProp, LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

// Types
interface Position {
  x: number;
  y: number;
}

interface Boundaries {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

interface DraggableProps {
  children: ReactNode;
  disabled?: boolean;
  boundaries?: Boundaries;
  snapToGrid?: boolean;
  gridSize?: number;
  snapPoints?: Position[];
  snapThreshold?: number;
  returnToOrigin?: boolean;
  longPress?: boolean;
  longPressDuration?: number;
  animateOnRelease?: boolean;
  onDragStart?: (position: Position) => void;
  onDrag?: (position: Position) => void;
  onDragEnd?: (position: Position) => void;
  onDrop?: (dropZoneId: string | null) => void;
  style?: StyleProp<ViewStyle>;
  dragStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

interface DropZoneProps {
  children: ReactNode;
  id: string;
  accepts?: string[];
  onDrop?: (data: any) => void;
  onHoverIn?: () => void;
  onHoverOut?: () => void;
  highlightOnHover?: boolean;
  highlightColor?: string;
  style?: StyleProp<ViewStyle>;
}

interface DragDropContextValue {
  dropZones: Map<string, DropZoneInfo>;
  registerDropZone: (id: string, info: DropZoneInfo) => void;
  unregisterDropZone: (id: string) => void;
}

interface DropZoneInfo {
  x: number;
  y: number;
  width: number;
  height: number;
  accepts?: string[];
  onDrop?: (data: any) => void;
}

// Context for drag and drop
const DragDropContext = createContext<DragDropContextValue | null>(null);

/**
 * DragDropProvider Component
 * Provides context for drag and drop operations
 */
export const DragDropProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const dropZones = useRef(new Map<string, DropZoneInfo>()).current;

  const registerDropZone = (id: string, info: DropZoneInfo) => {
    dropZones.set(id, info);
  };

  const unregisterDropZone = (id: string) => {
    dropZones.delete(id);
  };

  return (
    <DragDropContext.Provider
      value={{
        dropZones,
        registerDropZone,
        unregisterDropZone,
      }}
    >
      {children}
    </DragDropContext.Provider>
  );
};

/**
 * Draggable Component
 * Makes any element draggable with constraints
 */
export const Draggable: React.FC<DraggableProps> = ({
  children,
  disabled = false,
  boundaries,
  snapToGrid = false,
  gridSize = 20,
  snapPoints = [],
  snapThreshold = 30,
  returnToOrigin = false,
  longPress = false,
  longPressDuration = 500,
  animateOnRelease = true,
  onDragStart,
  onDrag,
  onDragEnd,
  onDrop,
  style,
  dragStyle,
  testID,
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const contextX = useSharedValue(0);
  const contextY = useSharedValue(0);
  const scale = useSharedValue(1);
  const isDragging = useSharedValue(false);
  const dragDropContext = useContext(DragDropContext);

  const detectDropZone = useCallback(
    (x: number, y: number) => {
      if (!onDrop) return;
      if (!dragDropContext) {
        onDrop(null);
        return;
      }

      let matchedZoneId: string | null = null;
      for (const [zoneId, zone] of dragDropContext.dropZones.entries()) {
        const insideZone =
          x >= zone.x && x <= zone.x + zone.width && y >= zone.y && y <= zone.y + zone.height;

        if (insideZone) {
          matchedZoneId = zoneId;
          zone.onDrop?.({ x, y });
          break;
        }
      }

      onDrop(matchedZoneId);
    },
    [dragDropContext, onDrop]
  );

  const pan = Gesture.Pan()
    .enabled(!disabled)
    .activateAfterLongPress(longPress ? longPressDuration : 0)
    .onStart(() => {
      contextX.value = translateX.value;
      contextY.value = translateY.value;
      isDragging.value = true;
      scale.value = withSpring(1.05);
      if (onDragStart) runOnJS(onDragStart)({ x: translateX.value, y: translateY.value });
    })
    .onUpdate((event) => {
      let newX = contextX.value + event.translationX;
      let newY = contextY.value + event.translationY;

      if (boundaries) {
        if (boundaries.left !== undefined) newX = Math.max(newX, boundaries.left);
        if (boundaries.right !== undefined) newX = Math.min(newX, boundaries.right);
        if (boundaries.top !== undefined) newY = Math.max(newY, boundaries.top);
        if (boundaries.bottom !== undefined) newY = Math.min(newY, boundaries.bottom);
      }

      translateX.value = newX;
      translateY.value = newY;
      if (onDrag) runOnJS(onDrag)({ x: newX, y: newY });
    })
    .onEnd(() => {
      isDragging.value = false;
      scale.value = withSpring(1);

      let finalX = translateX.value;
      let finalY = translateY.value;

      // Snap Logic
      if (snapPoints.length > 0) {
        let nearestPoint = null;
        let minDist = Infinity;
        for (const point of snapPoints) {
          const dist = Math.sqrt(Math.pow(finalX - point.x, 2) + Math.pow(finalY - point.y, 2));
          if (dist < snapThreshold && dist < minDist) {
            minDist = dist;
            nearestPoint = point;
          }
        }
        if (nearestPoint) {
          finalX = nearestPoint.x;
          finalY = nearestPoint.y;
        }
      } else if (snapToGrid) {
        finalX = Math.round(finalX / gridSize) * gridSize;
        finalY = Math.round(finalY / gridSize) * gridSize;
      }

      if (returnToOrigin) {
        finalX = 0;
        finalY = 0;
      }

      if (onDragEnd) runOnJS(onDragEnd)({ x: finalX, y: finalY });
      if (onDrop) runOnJS(detectDropZone)(finalX, finalY);

      if (animateOnRelease) {
        translateX.value = withSpring(finalX);
        translateY.value = withSpring(finalY);
      } else {
        translateX.value = finalX;
        translateY.value = finalY;
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ] as const,
    zIndex: isDragging.value ? 1000 : 0,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Reanimated.View testID={testID} style={[style, dragStyle, animatedStyle]}>
        {children}
      </Reanimated.View>
    </GestureDetector>
  );
};

/**
 * DropZone Component
 * Defines an area that can receive dropped items
 */
export const DropZone: React.FC<DropZoneProps> = ({
  children,
  id,
  accepts = [],
  onDrop,
  style,
}) => {
  const dragDropContext = useContext(DragDropContext);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { x, y, width, height } = event.nativeEvent.layout;
    if (dragDropContext) {
      dragDropContext.registerDropZone(id, {
        x,
        y,
        width,
        height,
        accepts,
        onDrop,
      });
    }
  };

  React.useEffect(() => {
    return () => {
      if (dragDropContext) {
        dragDropContext.unregisterDropZone(id);
      }
    };
  }, [dragDropContext, id]);

  return (
    <View style={style} onLayout={handleLayout}>
      {children}
    </View>
  );
};

export interface SortableListProps extends Omit<React.ComponentProps<typeof View>, 'children'> {
  children: ReactNode;
}

export const SortableList: React.FC<SortableListProps> = ({ children, ...props }) => (
  <DragDropProvider>
    <View {...props}>{children}</View>
  </DragDropProvider>
);

// Export all components
export default {
  Draggable,
  DragDropProvider,
  DropZone,
  SortableList,
};
