/**
 * Runtime typography helpers.
 *
 * Static typography tokens stay deterministic; viewport and accessibility
 * state is resolved here, where React Native runtime data is safe to read.
 */

import { useCallback, useMemo } from 'react';
import { useWindowDimensions, type TextProps as RNTextProps } from 'react-native';
import { resolveResponsiveValue, type ResponsiveValue } from '../utils/responsive';
import { useAccessibilitySnapshot } from './accessibilityShared';

const DEFAULT_MAX_FONT_SCALE = 2;

export interface TypographyRuntimeOptions {
  dynamicType?: boolean;
  maxFontScale?: number;
}

export interface TypographyRuntime {
  width: number;
  fontScale: number;
  allowFontScaling: boolean;
  maxFontSizeMultiplier: number;
  textScalingProps: Pick<RNTextProps, 'allowFontScaling' | 'maxFontSizeMultiplier'>;
  resolveResponsiveValue<T>(value: ResponsiveValue<T>): T;
}

function resolveMaxFontSizeMultiplier(dynamicType: boolean, maxFontScale?: number): number {
  if (!dynamicType) {
    return 1;
  }

  if (typeof maxFontScale === 'number' && Number.isFinite(maxFontScale) && maxFontScale >= 1) {
    return maxFontScale;
  }

  return DEFAULT_MAX_FONT_SCALE;
}

export function useTypographyRuntime({
  dynamicType = true,
  maxFontScale,
}: TypographyRuntimeOptions = {}): TypographyRuntime {
  const { width } = useWindowDimensions();
  const { fontScale } = useAccessibilitySnapshot();
  const allowFontScaling = dynamicType;
  const maxFontSizeMultiplier = resolveMaxFontSizeMultiplier(dynamicType, maxFontScale);

  const resolveRuntimeResponsiveValue = useCallback(
    <T>(value: ResponsiveValue<T>): T => resolveResponsiveValue(value, width),
    [width]
  );

  const textScalingProps = useMemo(
    () => ({
      allowFontScaling,
      maxFontSizeMultiplier,
    }),
    [allowFontScaling, maxFontSizeMultiplier]
  );

  return useMemo(
    () => ({
      width,
      fontScale,
      allowFontScaling,
      maxFontSizeMultiplier,
      textScalingProps,
      resolveResponsiveValue: resolveRuntimeResponsiveValue,
    }),
    [
      width,
      fontScale,
      allowFontScaling,
      maxFontSizeMultiplier,
      textScalingProps,
      resolveRuntimeResponsiveValue,
    ]
  );
}

export default useTypographyRuntime;
