/**
 * Gesture Utilities
 *
 * Reusable gesture thresholds and calculations for consistent behavior.
 */

import { Dimensions } from 'react-native';

const getScreenWidth = (): number => Dimensions.get('window').width;

export const swipeThresholds = {
  minDistance: 50,
  maxDuration: 300,
  minVelocity: 0.5,
  dismissThreshold: 0.35,
  actionThreshold: 0.25,
  flingVelocity: 800,
} as const;

export const tapThresholds = {
  maxMovement: 10,
  maxDuration: 250,
  longPressDelay: 500,
  doubleTapInterval: 300,
} as const;

export const pinchThresholds = {
  minScale: 0.1,
  maxScale: 5,
  defaultScale: 1,
  snapBackVelocity: 0.3,
} as const;

export const pullToRefreshThresholds = {
  triggerDistance: 80,
  maxPullDistance: 150,
  resistance: 0.5,
  snapBackDuration: 300,
} as const;

export function getSwipeDirection(
  translationX: number,
  translationY: number
): 'left' | 'right' | 'up' | 'down' | 'none' {
  const absX = Math.abs(translationX);
  const absY = Math.abs(translationY);

  if (absX < swipeThresholds.minDistance && absY < swipeThresholds.minDistance) {
    return 'none';
  }

  if (absX > absY) {
    return translationX > 0 ? 'right' : 'left';
  }

  return translationY > 0 ? 'down' : 'up';
}

export function isFling(velocity: number): boolean {
  return Math.abs(velocity) > swipeThresholds.flingVelocity;
}

export function rubberBand(offset: number, maxOffset: number, factor = 0.55): number {
  if (offset < 0) {
    return offset;
  }

  if (offset <= maxOffset) {
    return offset;
  }

  const overshoot = offset - maxOffset;
  return maxOffset + overshoot * factor * (1 - overshoot / (overshoot + maxOffset));
}

export function decayPosition(
  initialVelocity: number,
  elapsed: number,
  deceleration = 0.998
): number {
  return (initialVelocity * (1 - Math.pow(deceleration, elapsed))) / (1 - deceleration);
}

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.max(min, Math.min(max, value));
}

export function snapToPoint(value: number, points: readonly number[]): number {
  'worklet';
  if (points.length === 0) {
    return value;
  }

  let closest = points[0] ?? value;
  let minDistance = Math.abs(value - (points[0] ?? value));

  for (let i = 1; i < points.length; i += 1) {
    const point = points[i];
    if (point === undefined) {
      continue;
    }

    const distance = Math.abs(value - point);
    if (distance < minDistance) {
      minDistance = distance;
      closest = point;
    }
  }

  return closest;
}

export function snapWithVelocity(
  value: number,
  velocity: number,
  points: readonly number[]
): number {
  'worklet';
  if (points.length === 0) {
    return value;
  }

  const sorted = [...points].sort((a, b) => a - b);

  if (Math.abs(velocity) > swipeThresholds.minVelocity) {
    if (velocity > 0) {
      for (const point of sorted) {
        if (point > value) {
          return point;
        }
      }

      return sorted[sorted.length - 1] ?? value;
    }

    for (let i = sorted.length - 1; i >= 0; i -= 1) {
      const point = sorted[i];
      if (point !== undefined && point < value) {
        return point;
      }
    }

    return sorted[0] ?? value;
  }

  return snapToPoint(value, sorted);
}

export function shouldDismiss(
  translationX: number,
  velocityX: number,
  containerWidth = getScreenWidth()
): boolean {
  const distanceThreshold = containerWidth * swipeThresholds.dismissThreshold;
  return Math.abs(translationX) > distanceThreshold || isFling(velocityX);
}

export function gestureAngle(translationX: number, translationY: number): number {
  const radians = Math.atan2(translationY, translationX);
  return ((radians * 180) / Math.PI + 360) % 360;
}

export function isHorizontalGesture(
  translationX: number,
  translationY: number,
  toleranceDegrees = 30
): boolean {
  const angle = gestureAngle(translationX, translationY);
  return (
    angle <= toleranceDegrees ||
    angle >= 360 - toleranceDegrees ||
    (angle >= 180 - toleranceDegrees && angle <= 180 + toleranceDegrees)
  );
}

export function isVerticalGesture(
  translationX: number,
  translationY: number,
  toleranceDegrees = 30
): boolean {
  const angle = gestureAngle(translationX, translationY);
  return (
    (angle >= 90 - toleranceDegrees && angle <= 90 + toleranceDegrees) ||
    (angle >= 270 - toleranceDegrees && angle <= 270 + toleranceDegrees)
  );
}

export default {
  swipeThresholds,
  tapThresholds,
  pinchThresholds,
  pullToRefreshThresholds,
  getSwipeDirection,
  isFling,
  rubberBand,
  decayPosition,
  clamp,
  snapToPoint,
  snapWithVelocity,
  shouldDismiss,
  gestureAngle,
  isHorizontalGesture,
  isVerticalGesture,
};
