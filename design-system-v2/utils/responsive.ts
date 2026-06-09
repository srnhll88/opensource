/**
 * Design System V2 - Responsive Prop Utilities
 *
 * Canonical responsive resolution aligned with token breakpoints.
 */

import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  breakpoints,
  getCurrentBreakpoint,
  getDeviceCategory,
  selectByBreakpoint,
  selectByDevice,
  type Breakpoint,
  type DeviceCategory,
} from '../tokens/breakpoints';

export type DeviceType = DeviceCategory;
export type LegacyDeviceType = 'phone' | 'tablet';
export type ResponsiveValue<T> =
  | T
  | Partial<Record<Breakpoint, T>>
  | Partial<Record<DeviceType, T>>
  | Partial<Record<LegacyDeviceType, T>>;

function isResponsiveRecord<T>(value: ResponsiveValue<T>): value is Record<string, T> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeDeviceMap<T>(
  value: Partial<Record<DeviceType | LegacyDeviceType, T>>
): Partial<Record<DeviceType, T>> {
  return {
    mobile: value.mobile ?? value.phone,
    tablet: value.tablet,
    desktop: value.desktop,
  };
}

export function resolveResponsiveValue<T>(value: ResponsiveValue<T>, width?: number): T {
  if (!isResponsiveRecord(value)) {
    return value as T;
  }

  const hasDeviceValues =
    'mobile' in value || 'tablet' in value || 'desktop' in value || 'phone' in value;

  if (hasDeviceValues) {
    const resolvedByDevice = selectByDevice(normalizeDeviceMap(value), width);
    if (resolvedByDevice !== undefined) {
      return resolvedByDevice;
    }
  }

  return selectByBreakpoint(value as Partial<Record<Breakpoint, T>>, width);
}

export function useResponsiveValue<T>(value: ResponsiveValue<T>): T {
  const { width } = useWindowDimensions();

  return useMemo(() => resolveResponsiveValue(value, width), [value, width]);
}

export const getResponsiveBreakpoint = (width?: number): Breakpoint => getCurrentBreakpoint(width);
export const getResponsiveDeviceType = (width?: number): DeviceType => getDeviceCategory(width);

export { breakpoints };
export type { Breakpoint };
