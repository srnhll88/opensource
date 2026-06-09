/**
 * Design System V2 - useContainerSize Hook
 *
 * Container query pattern for responsive layouts based on
 * parent container width rather than screen width.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * const { onLayout, width, breakpoint, isAtLeast, columns } = useContainerSize();
 *
 * <View onLayout={onLayout}>
 *   <View style={{ flexDirection: isAtLeast('md') ? 'row' : 'column' }}>
 *     {Array.from({ length: columns(2, 3, 4) }).map(...)}
 *   </View>
 * </View>
 * ```
 */

import { useState, useCallback, useMemo } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  breakpoints as tokenBreakpoints,
  selectByBreakpoint,
  type Breakpoint,
  type ResponsiveValue,
} from '../tokens/breakpoints';

type ContainerBreakpoint = Breakpoint;
type ContainerBreakpoints = Record<ContainerBreakpoint, number>;
type ColumnConfig = Partial<Record<ContainerBreakpoint, number>>;

const BREAKPOINT_ORDER: readonly ContainerBreakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];

const DEFAULT_BREAKPOINTS: ContainerBreakpoints = {
  xs: 0,
  sm: 320,
  md: 480,
  lg: 640,
  xl: 960,
  xxl: tokenBreakpoints.xl,
};

interface UseContainerSizeOptions {
  breakpoints?: Partial<ContainerBreakpoints>;
  initialSize?: {
    width: number;
    height: number;
  };
}

export function useContainerSize(options?: UseContainerSizeOptions) {
  const [size, setSize] = useState(() => ({
    width: options?.initialSize?.width ?? 0,
    height: options?.initialSize?.height ?? 0,
  }));

  const breakpoints = useMemo(
    () => ({ ...DEFAULT_BREAKPOINTS, ...options?.breakpoints }),
    [options?.breakpoints]
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => {
      if (prev.width === width && prev.height === height) return prev;
      return { width, height };
    });
  }, []);

  const breakpoint = useMemo((): ContainerBreakpoint => {
    if (size.width >= breakpoints.xxl) return 'xxl';
    if (size.width >= breakpoints.xl) return 'xl';
    if (size.width >= breakpoints.lg) return 'lg';
    if (size.width >= breakpoints.md) return 'md';
    if (size.width >= breakpoints.sm) return 'sm';
    return 'xs';
  }, [size.width, breakpoints]);

  const isAtLeast = useCallback(
    (bp: ContainerBreakpoint) => {
      return BREAKPOINT_ORDER.indexOf(breakpoint) >= BREAKPOINT_ORDER.indexOf(bp);
    },
    [breakpoint]
  );

  const isAtMost = useCallback(
    (bp: ContainerBreakpoint) => {
      return BREAKPOINT_ORDER.indexOf(breakpoint) <= BREAKPOINT_ORDER.indexOf(bp);
    },
    [breakpoint]
  );

  const resolveValue = useCallback(
    <T>(value: ResponsiveValue<T>): T => selectByBreakpoint(value, size.width),
    [size.width]
  );

  const columns = useCallback(
    (smOrConfig: number | ColumnConfig, md?: number, lg?: number) => {
      if (typeof smOrConfig === 'object') {
        return resolveValue({
          xs: smOrConfig.xs ?? smOrConfig.sm ?? 1,
          sm: smOrConfig.sm ?? smOrConfig.xs ?? 1,
          md: smOrConfig.md ?? smOrConfig.sm ?? smOrConfig.xs ?? 1,
          lg: smOrConfig.lg ?? smOrConfig.md ?? smOrConfig.sm ?? smOrConfig.xs ?? 1,
          xl:
            smOrConfig.xl ?? smOrConfig.lg ?? smOrConfig.md ?? smOrConfig.sm ?? smOrConfig.xs ?? 1,
          xxl:
            smOrConfig.xxl ??
            smOrConfig.xl ??
            smOrConfig.lg ??
            smOrConfig.md ??
            smOrConfig.sm ??
            smOrConfig.xs ??
            1,
        });
      }

      return resolveValue({
        xs: smOrConfig,
        sm: smOrConfig,
        md: md ?? smOrConfig,
        lg: lg ?? md ?? smOrConfig,
        xl: lg ?? md ?? smOrConfig,
        xxl: lg ?? md ?? smOrConfig,
      });
    },
    [resolveValue]
  );

  return useMemo(
    () => ({
      onLayout,
      width: size.width,
      height: size.height,
      breakpoint,
      isAtLeast,
      isAtMost,
      columns,
      resolveValue,
      isXs: breakpoint === 'xs',
      isSm: breakpoint === 'sm',
      isMd: breakpoint === 'md',
      isLg: breakpoint === 'lg',
      isXl: breakpoint === 'xl',
      isXxl: breakpoint === 'xxl',
    }),
    [breakpoint, columns, isAtLeast, isAtMost, onLayout, resolveValue, size.height, size.width]
  );
}

export default useContainerSize;
