/**
 * Design System V2 - Center Component
 *
 * Component for centering children horizontally and vertically.
 * Production-ready with full TypeScript support.
 *
 * Features:
 * - Center children horizontally and vertically
 * - Optional inline centering
 * - TypeScript types
 *
 * @version 2.0.0
 * @updated 2025-11-17
 */

import React from 'react';
import { View, DimensionValue } from 'react-native';
import { ResponsiveValue } from '../tokens';
import { Box, BoxProps } from './Box';
import { useResponsiveValue } from '../utils/responsive';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CenterProps extends Omit<BoxProps, 'alignItems' | 'justifyContent'> {
  // Centering options
  inline?: boolean | ResponsiveValue<boolean>;
  horizontalOnly?: boolean | ResponsiveValue<boolean>;
  verticalOnly?: boolean | ResponsiveValue<boolean>;

  // Size constraints
  size?: DimensionValue | ResponsiveValue<DimensionValue>;
  square?: boolean | ResponsiveValue<boolean>;

  // Children
  children?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Center Component
 *
 * @example
 * ```tsx
 * // Basic centering
 * <Center>
 *   <Text>Centered Content</Text>
 * </Center>
 *
 * // Center with size constraint
 * <Center size={200} bg="gray.100">
 *   <Icon name="check" size={32} />
 * </Center>
 *
 * // Square center
 * <Center square size={100} bg="primary">
 *   <Text>Box</Text>
 * </Center>
 *
 * // Inline centering
 * <Center inline>
 *   <Badge>New</Badge>
 * </Center>
 *
 * // Horizontal only
 * <Center horizontalOnly>
 *   <Button title="Submit" />
 * </Center>
 *
 * // Full screen centering
 * <Center flex={1}>
 *   <ActivityIndicator accessibilityRole="progressbar" accessibilityLabel="Loading" />
 * </Center>
 * ```
 */
export const Center = React.forwardRef<View, CenterProps>(
  (
    {
      inline: inlineProp = false,
      horizontalOnly: horizontalOnlyProp = false,
      verticalOnly: verticalOnlyProp = false,
      size: sizeProp,
      square: squareProp = false,
      children,
      ...boxProps
    },
    ref
  ) => {
    const inline = useResponsiveValue(inlineProp);
    const horizontalOnly = useResponsiveValue(horizontalOnlyProp);
    const verticalOnly = useResponsiveValue(verticalOnlyProp);
    const size = sizeProp ? useResponsiveValue(sizeProp) : undefined;
    const square = useResponsiveValue(squareProp);

    const computedProps: BoxProps = {
      ...boxProps,
      flexDirection: inline ? 'row' : 'column',
    };

    if (inline && computedProps.alignSelf === undefined) {
      computedProps.alignSelf = 'flex-start';
    }

    if (!horizontalOnly) {
      computedProps.alignItems = 'center';
    }
    if (!verticalOnly) {
      computedProps.justifyContent = 'center';
    }

    if (size !== undefined) {
      if (square) {
        computedProps.width = size;
        computedProps.height = size;
      } else {
        computedProps.width = computedProps.width ?? size;
        computedProps.height = computedProps.height ?? size;
      }
    }

    // ============================================================================
    // RENDER
    // ============================================================================

    return (
      <Box ref={ref} {...computedProps}>
        {children}
      </Box>
    );
  }
);

Center.displayName = 'Center';

// ============================================================================
// CONVENIENCE COMPONENTS
// ============================================================================

/**
 * Square - Square container with centered content
 */
export const Square = React.forwardRef<View, Omit<CenterProps, 'square'>>((props, ref) => (
  <Center {...props} square ref={ref} />
));

Square.displayName = 'Square';

/**
 * Circle - Circular container with centered content
 */
export const Circle = React.forwardRef<View, Omit<CenterProps, 'square' | 'rounded'>>(
  ({ size = 40, ...props }, ref) => (
    <Center {...props} square size={size} rounded="round" ref={ref} />
  )
);

Circle.displayName = 'Circle';

/**
 * AbsoluteCenter - Centers content using absolute positioning
 */
export const AbsoluteCenter = React.forwardRef<View, CenterProps>((props, ref) => (
  <Center {...props} position="absolute" top={0} right={0} bottom={0} left={0} ref={ref} />
));

AbsoluteCenter.displayName = 'AbsoluteCenter';

// ============================================================================
// EXPORTS
// ============================================================================

export default Center;
