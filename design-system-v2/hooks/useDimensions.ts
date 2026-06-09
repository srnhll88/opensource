/**
 * useDimensions - Measure any element's dimensions reactively
 */

import { useCallback, useRef, useState } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

export interface Dimensions {
  width: number;
  height: number;
  x: number;
  y: number;
  measured: boolean;
}

export interface UseDimensionsResult {
  onLayout: (event: LayoutChangeEvent) => void;
  dimensions: Dimensions;
  ref: React.RefObject<View | null>;
  measure: () => void;
  measureInWindow: () => void;
  reset: () => void;
}

const INITIAL_DIMENSIONS: Dimensions = {
  width: 0,
  height: 0,
  x: 0,
  y: 0,
  measured: false,
};

export function useDimensions(): UseDimensionsResult {
  const [dimensions, setDimensions] = useState<Dimensions>(INITIAL_DIMENSIONS);
  const viewRef = useRef<View | null>(null);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height, x, y } = event.nativeEvent.layout;

    setDimensions((previous) => {
      if (
        previous.width === width &&
        previous.height === height &&
        previous.x === x &&
        previous.y === y &&
        previous.measured
      ) {
        return previous;
      }

      return { width, height, x, y, measured: true };
    });
  }, []);

  const measure = useCallback(() => {
    viewRef.current?.measure?.((_x, _y, width, height, pageX, pageY) => {
      setDimensions({
        width,
        height,
        x: pageX,
        y: pageY,
        measured: true,
      });
    });
  }, []);

  const measureInWindow = useCallback(() => {
    viewRef.current?.measureInWindow?.((x, y, width, height) => {
      setDimensions({
        width,
        height,
        x,
        y,
        measured: true,
      });
    });
  }, []);

  const reset = useCallback(() => {
    setDimensions(INITIAL_DIMENSIONS);
  }, []);

  return {
    onLayout,
    dimensions,
    ref: viewRef,
    measure,
    measureInWindow,
    reset,
  };
}

export default useDimensions;
