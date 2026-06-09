/**
 * Design System V2 - Custom Theme Creation Utilities
 */

import type { Theme, ThemeName } from '../theme/themes';
import { themes } from '../theme/themes';
import { resolveColorRoles } from '../tokens/colorRoles';
import { darken, lighten } from './colorUtils';
import { clampNumber, mixHexColors, normalizeHexColor } from './colorPrimitives';

type Primitive = string | number | boolean | null | undefined;

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends readonly unknown[]
    ? T[P]
    : T[P] extends object
      ? DeepPartial<T[P]>
      : T[P];
};

export interface CustomThemeConfig {
  name: string;
  baseTheme: ThemeName;
  overrides: DeepPartial<Theme>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepMerge<T extends object>(target: T, source: DeepPartial<T>): T {
  const result: Record<string, unknown> = { ...(target as Record<string, unknown>) };

  for (const key of Object.keys(source) as Array<keyof T>) {
    const sourceValue = source[key];
    const targetValue = target[key];

    if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
      result[key as string] = deepMerge(
        targetValue,
        sourceValue as DeepPartial<typeof targetValue>
      ) as unknown;
    } else if (sourceValue !== undefined) {
      result[key as string] = sourceValue as Primitive | Record<string, unknown>;
    }
  }

  return result as T;
}

function interpolateValue<T>(from: T, to: T, factor: number): T {
  const amount = clampNumber(factor, 0, 1);

  if (typeof from === 'number' && typeof to === 'number') {
    return (from + (to - from) * amount) as T;
  }

  if (typeof from === 'string' && typeof to === 'string') {
    const fromHex = normalizeHexColor(from);
    const toHex = normalizeHexColor(to);

    if (fromHex && toHex) {
      return mixHexColors(fromHex, toHex, amount) as T;
    }

    return (amount < 0.5 ? from : to) as T;
  }

  if (Array.isArray(from) && Array.isArray(to)) {
    const maxLength = Math.max(from.length, to.length);
    const result = Array.from({ length: maxLength }, (_, index) =>
      interpolateValue(from[index], to[index], amount)
    );
    return result as T;
  }

  if (isPlainObject(from) && isPlainObject(to)) {
    const keys = new Set([...Object.keys(from), ...Object.keys(to)]);
    const result: Record<string, unknown> = {};

    for (const key of keys) {
      if (key in from && key in to) {
        result[key] = interpolateValue(
          (from as Record<string, unknown>)[key],
          (to as Record<string, unknown>)[key],
          amount
        );
      } else {
        result[key] =
          amount < 0.5
            ? (from as Record<string, unknown>)[key]
            : (to as Record<string, unknown>)[key];
      }
    }

    return result as T;
  }

  return (amount < 0.5 ? from : to) as T;
}

function refreshThemeColorRoles(theme: Theme): Theme {
  return {
    ...theme,
    colors: {
      ...theme.colors,
      roles: resolveColorRoles(theme.colors),
    },
  };
}

export function createCustomTheme(config: CustomThemeConfig): Theme {
  const base = themes[config.baseTheme];

  if (!base) {
    throw new Error(`Base theme "${config.baseTheme}" not found`);
  }

  return refreshThemeColorRoles(
    deepMerge(base, {
      displayName: config.name,
      ...config.overrides,
    })
  );
}

export function createThemeFromColors(
  baseTheme: ThemeName,
  primaryColor: string,
  options?: { accentColor?: string; surfaceColor?: string }
): Theme {
  const base = themes[baseTheme];

  if (!base) {
    throw new Error(`Base theme "${baseTheme}" not found`);
  }

  const accentColor = options?.accentColor ?? primaryColor;
  const surfaceColor =
    options?.surfaceColor ??
    (base.isDark ? darken(primaryColor, 0.72) : lighten(primaryColor, 0.44));

  return refreshThemeColorRoles(
    deepMerge(base, {
      displayName: `${base.displayName} Custom`,
      colors: {
        primary: {
          main: primaryColor,
          light: lighten(primaryColor, base.isDark ? 0.12 : 0.24),
          dark: darken(primaryColor, base.isDark ? 0.18 : 0.24),
        },
        interactive: {
          primary: primaryColor,
        },
        accent: {
          cyan: accentColor,
          violet: accentColor,
        },
        surface: {
          primary: surfaceColor,
        },
      },
    })
  );
}

export function interpolateThemes(themeA: Theme, themeB: Theme, factor: number): Theme {
  return interpolateValue(themeA, themeB, factor);
}
