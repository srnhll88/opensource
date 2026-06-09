/**
 * Design System V2 - Breakpoint Tokens
 *
 * Standard breakpoints for responsive design.
 *
 * @version 2.0.0
 */

export const breakpoints = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536,
} as const;

const DEFAULT_VIEWPORT_WIDTH = 375;

export type Breakpoint = keyof typeof breakpoints;

export const deviceCategories = {
  mobile: { max: 767 },
  tablet: { min: 768, max: 1023 },
  desktop: { min: 1024 },
} as const;

export type DeviceCategory = keyof typeof deviceCategories;

export type ResponsiveValue<T> = T | Partial<Record<Breakpoint, T>>;

const orderedBreakpoints: readonly Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
const deviceFallbackOrder: Record<DeviceCategory, readonly DeviceCategory[]> = {
  mobile: ['mobile'],
  tablet: ['tablet', 'mobile', 'desktop'],
  desktop: ['desktop', 'tablet', 'mobile'],
};

function resolveViewportWidth(width?: number): number {
  if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
    return width;
  }

  return DEFAULT_VIEWPORT_WIDTH;
}

function hasBreakpointValues<T>(
  values: ResponsiveValue<T>
): values is Partial<Record<Breakpoint, T>> {
  if (typeof values !== 'object' || values === null) return false;
  return orderedBreakpoints.some((key) => Object.prototype.hasOwnProperty.call(values, key));
}

function getFirstDefinedBreakpointValue<T>(values: Partial<Record<Breakpoint, T>>): T | undefined {
  for (const key of orderedBreakpoints) {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      return values[key];
    }
  }
  return undefined;
}

function hasDeviceValues<T>(
  values: Partial<Record<DeviceCategory, T>> | T
): values is Partial<Record<DeviceCategory, T>> {
  if (typeof values !== 'object' || values === null) return false;
  const candidate = values as Partial<Record<DeviceCategory, T>>;
  return (
    Object.prototype.hasOwnProperty.call(candidate, 'mobile') ||
    Object.prototype.hasOwnProperty.call(candidate, 'tablet') ||
    Object.prototype.hasOwnProperty.call(candidate, 'desktop')
  );
}

/**
 * Gets the current breakpoint key based on window width
 */
export const getCurrentBreakpoint = (width?: number): Breakpoint => {
  const viewportWidth = resolveViewportWidth(width);
  if (viewportWidth >= breakpoints.xxl) return 'xxl';
  if (viewportWidth >= breakpoints.xl) return 'xl';
  if (viewportWidth >= breakpoints.lg) return 'lg';
  if (viewportWidth >= breakpoints.md) return 'md';
  if (viewportWidth >= breakpoints.sm) return 'sm';
  return 'xs';
};

/**
 * Gets the current device category (mobile, tablet, desktop)
 */
export const getDeviceCategory = (width?: number): DeviceCategory => {
  const viewportWidth = resolveViewportWidth(width);
  if (viewportWidth >= deviceCategories.desktop.min) return 'desktop';
  if (viewportWidth >= deviceCategories.tablet.min) return 'tablet';
  return 'mobile';
};

/**
 * Selects a value based on the current breakpoint.
 * Falls back to the nearest lower breakpoint if the current one isn't defined.
 * If the input is not an object with breakpoint keys, it returns the value directly.
 */
export const selectByBreakpoint = <T>(values: ResponsiveValue<T>, width?: number): T => {
  if (!hasBreakpointValues(values)) {
    return values as T;
  }

  const current = getCurrentBreakpoint(width);
  const currentIndex = orderedBreakpoints.indexOf(current);

  // Prefer nearest lower/equal breakpoint from the current viewport.
  for (let i = currentIndex; i >= 0; i--) {
    const key = orderedBreakpoints[i];
    if (key && Object.prototype.hasOwnProperty.call(values, key)) {
      return values[key] as T;
    }
  }

  // Fallback to first defined responsive value if only higher breakpoints exist.
  const firstDefined = getFirstDefinedBreakpointValue(values);
  if (firstDefined !== undefined) {
    return firstDefined;
  }

  // Defensive fallback when object shape is unexpected at runtime.
  return values as T;
};

/**
 * Selects a value based on the current device category.
 */
export const selectByDevice = <T>(
  values: Partial<Record<DeviceCategory, T>> | T,
  width?: number
): T | undefined => {
  if (!hasDeviceValues(values)) {
    return values as T;
  }

  const current = getDeviceCategory(width);
  for (const key of deviceFallbackOrder[current]) {
    if (values[key] !== undefined) {
      return values[key];
    }
  }

  return undefined;
};

export default {
  breakpoints,
  deviceCategories,
  getCurrentBreakpoint,
  getDeviceCategory,
  selectByBreakpoint,
  selectByDevice,
};
