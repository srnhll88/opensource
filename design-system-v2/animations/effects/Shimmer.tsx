/**
 * @fileoverview Legacy effects/Shimmer compatibility wrappers.
 *
 * Canonical shimmer primitives live in `animations/Shimmer.tsx`.
 * This file intentionally preserves the older `effects` API surface.
 */

import { logger } from '../../../shared/logger';

const log = logger.child('Shimmer');

import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Shimmer as CoreShimmer, type ShimmerProps as CoreShimmerProps } from '../Shimmer';

type ShimmerDirection = 'left-to-right' | 'right-to-left' | 'top-to-bottom' | 'bottom-to-top';

export interface ShimmerProps {
  width?: number | string;
  height?: number | string;
  duration?: number;
  delay?: number;
  direction?: ShimmerDirection;
  baseColor?: string;
  highlightColor?: string;
  shimmerWidth?: number;
  borderRadius?: number;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export interface SkeletonLoaderProps {
  children: React.ReactNode;
  loading?: boolean;
  duration?: number;
  baseColor?: string;
  highlightColor?: string;
  style?: StyleProp<ViewStyle>;
}

let hasWarnedLegacyShimmer = false;

function toCoreDirection(direction: ShimmerDirection): CoreShimmerProps['direction'] {
  if (direction === 'right-to-left') return 'left';
  if (direction === 'top-to-bottom') return 'down';
  if (direction === 'bottom-to-top') return 'up';
  return 'right';
}

export const Shimmer: React.FC<ShimmerProps> = ({
  width = '100%',
  height = 20,
  duration = 1500,
  delay = 0,
  direction = 'left-to-right',
  baseColor = '#E1E9EE',
  highlightColor = '#F2F8FC',
  shimmerWidth: _shimmerWidth,
  borderRadius = 4,
  opacity = 1,
  style,
  testID,
}) => {
  useEffect(() => {
    if (__DEV__ && !hasWarnedLegacyShimmer) {
      hasWarnedLegacyShimmer = true;
      // eslint-disable-next-line no-console
      log.warn(
        '[design-system-v2] animations/effects/Shimmer is legacy. Use animations/Shimmer primitives for new code.'
      );
    }
  }, []);

  return (
    <CoreShimmer
      width={width}
      height={typeof height === 'number' ? height : 20}
      duration={duration}
      delay={delay}
      direction={toCoreDirection(direction)}
      colors={[baseColor, highlightColor, baseColor]}
      radius={borderRadius}
      intensity={opacity}
      style={style}
      testID={testID}
    />
  );
};

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  children,
  loading = true,
  style,
}) => {
  if (!loading) return <>{children}</>;
  return <View style={[styles.skeletonContainer, style]}>{children}</View>;
};

export const SkeletonItem: React.FC<ShimmerProps> = (props) => <Shimmer {...props} />;
export const ContentLoader = SkeletonLoader;

const styles = StyleSheet.create({
  skeletonContainer: {
    overflow: 'hidden',
  },
});

export default {
  Shimmer,
  SkeletonLoader,
  SkeletonItem,
  ContentLoader,
};
