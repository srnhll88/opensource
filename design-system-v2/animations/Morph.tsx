/**
 * Design System V2 - Morph Animation Component
 *
 * Premium morphing transitions between icons and shapes.
 *
 * Features:
 * - Icon-to-icon morphing
 * - Shape morphing (circle, square, rounded)
 * - Cross-fade with scale effect
 * - Spring physics for smooth transitions
 * - Customizable duration and easing
 * - Toggle and trigger modes
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect, useCallback } from 'react';
import { View, ViewStyle, StyleProp, ViewProps, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from '../theme';
import { spacing } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type MorphShape = 'circle' | 'square' | 'rounded' | 'pill';

export interface MorphIconProps extends ViewProps {
  /** First icon name */
  from: string;
  /** Second icon name */
  to: string;
  /** Current state (false = from, true = to) */
  active?: boolean;
  /** Icon size */
  size?: number;
  /** Icon color */
  color?: string;
  /** Active color */
  activeColor?: string;
  /** Animation duration in ms */
  duration?: number;
  /** Use spring animation */
  useSpring?: boolean;
  /** Spring damping */
  damping?: number;
  /** Spring stiffness */
  stiffness?: number;
  /** Background shape */
  shape?: MorphShape;
  /** Background color */
  backgroundColor?: string;
  /** Active background color */
  activeBackgroundColor?: string;
  /** Callback when morph completes */
  onMorphComplete?: (active: boolean) => void;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

export interface MorphToggleProps extends MorphIconProps {
  /** Toggle callback */
  onToggle?: (active: boolean) => void;
  /** Disable toggle */
  disabled?: boolean;
}

export interface MorphShapeProps extends ViewProps {
  /** Children content */
  children?: React.ReactNode;
  /** From shape */
  fromShape: MorphShape;
  /** To shape */
  toShape: MorphShape;
  /** Current state */
  active?: boolean;
  /** Size of the shape */
  size?: number;
  /** From background color */
  fromColor?: string;
  /** To background color */
  toColor?: string;
  /** Animation duration */
  duration?: number;
  /** Container style */
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getShapeBorderRadius = (shape: MorphShape, size: number): number => {
  switch (shape) {
    case 'circle':
      return size / 2;
    case 'square':
      return 0;
    case 'rounded':
      return size * 0.2;
    case 'pill':
      return size / 2;
    default:
      return 0;
  }
};

// ============================================================================
// MORPH ICON COMPONENT
// ============================================================================

export const MorphIcon: React.FC<MorphIconProps> = ({
  from,
  to,
  active = false,
  size = 24,
  color,
  activeColor,
  duration = 300,
  useSpring: useSpringAnim = true,
  damping = 15,
  stiffness = 150,
  shape,
  backgroundColor,
  activeBackgroundColor,
  onMorphComplete,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const progress = useSharedValue(active ? 1 : 0);

  const iconColor = color || theme.colors.text.primary;
  const iconActiveColor = activeColor || theme.colors.interactive.primary;
  const bgColor = backgroundColor || 'transparent';
  const bgActiveColor = activeBackgroundColor || theme.colors.interactive.primaryHover;

  useEffect(() => {
    const callback = onMorphComplete ? () => onMorphComplete(active) : undefined;

    if (useSpringAnim) {
      progress.value = withSpring(
        active ? 1 : 0,
        { damping, stiffness },
        callback ? (finished) => finished && runOnJS(callback)() : undefined
      );
    } else {
      progress.value = withTiming(
        active ? 1 : 0,
        { duration, easing: Easing.bezier(0.4, 0, 0.2, 1) },
        callback ? (finished) => finished && runOnJS(callback)() : undefined
      );
    }
  }, [active, useSpringAnim, duration, damping, stiffness, onMorphComplete]);

  // First icon animated style (fades out and scales down)
  const fromIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [1, 0], Extrapolation.CLAMP),
    transform: [
      { scale: interpolate(progress.value, [0, 0.5], [1, 0.5], Extrapolation.CLAMP) },
      { rotate: `${interpolate(progress.value, [0, 0.5], [0, -90], Extrapolation.CLAMP)}deg` },
    ] as const,
    position: 'absolute' as const,
  }));

  // Second icon animated style (fades in and scales up)
  const toIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.5, 1], [0, 1], Extrapolation.CLAMP),
    transform: [
      { scale: interpolate(progress.value, [0.5, 1], [0.5, 1], Extrapolation.CLAMP) },
      { rotate: `${interpolate(progress.value, [0.5, 1], [90, 0], Extrapolation.CLAMP)}deg` },
    ] as const,
    position: 'absolute' as const,
  }));

  // Background animated style
  const backgroundStyle = useAnimatedStyle(() => {
    if (!shape) return {};

    const borderRadius = interpolate(
      progress.value,
      [0, 1],
      [
        getShapeBorderRadius(shape, size + spacing[4]),
        getShapeBorderRadius(shape, size + spacing[4]),
      ]
    );

    return {
      backgroundColor: progress.value > 0.5 ? bgActiveColor : bgColor,
      borderRadius,
    };
  });

  // Icon color interpolation
  const currentColor = active ? iconActiveColor : iconColor;

  const containerSize = shape ? size + spacing[4] : size;

  return (
    <Animated.View
      style={[
        {
          width: containerSize,
          height: containerSize,
          alignItems: 'center',
          justifyContent: 'center',
        },
        shape && backgroundStyle,
        style,
      ]}
      {...rest}
    >
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={fromIconStyle}>
          <Feather name={from as any} size={size} color={iconColor} />
        </Animated.View>
        <Animated.View style={toIconStyle}>
          <Feather name={to as any} size={size} color={iconActiveColor} />
        </Animated.View>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// MORPH TOGGLE COMPONENT
// ============================================================================

export const MorphToggle: React.FC<MorphToggleProps> = ({
  onToggle,
  disabled = false,
  active = false,
  ...props
}) => {
  const [isActive, setIsActive] = React.useState(active);

  useEffect(() => {
    setIsActive(active);
  }, [active]);

  const handlePress = useCallback(() => {
    if (disabled) return;
    const newState = !isActive;
    setIsActive(newState);
    onToggle?.(newState);
  }, [isActive, disabled, onToggle]);

  return (
    <Pressable onPress={handlePress} disabled={disabled}>
      <MorphIcon {...props} active={isActive} />
    </Pressable>
  );
};

// ============================================================================
// MORPH SHAPE COMPONENT
// ============================================================================

export const MorphShape: React.FC<MorphShapeProps> = ({
  children,
  fromShape,
  toShape,
  active = false,
  size = 48,
  fromColor,
  toColor,
  duration = 400,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const progress = useSharedValue(active ? 1 : 0);

  const colorFrom = fromColor || theme.colors.surface.secondary;
  const colorTo = toColor || theme.colors.interactive.primary;

  useEffect(() => {
    progress.value = withSpring(active ? 1 : 0, {
      damping: 15,
      stiffness: 120,
    });
  }, [active]);

  const animatedStyle = useAnimatedStyle(() => {
    const borderRadius = interpolate(
      progress.value,
      [0, 1],
      [getShapeBorderRadius(fromShape, size), getShapeBorderRadius(toShape, size)]
    );

    return {
      borderRadius,
      backgroundColor: progress.value > 0.5 ? colorTo : colorFrom,
      transform: [
        { scale: interpolate(progress.value, [0, 0.5, 1], [1, 0.95, 1], Extrapolation.CLAMP) },
      ] as const,
    };
  });

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
        animatedStyle,
        style,
      ]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
};

// ============================================================================
// MORPH CONTAINER (For custom morphing)
// ============================================================================

export interface MorphContainerProps extends ViewProps {
  children: React.ReactNode;
  active?: boolean;
  duration?: number;
  useSpring?: boolean;
  damping?: number;
  stiffness?: number;
  style?: StyleProp<ViewStyle>;
  activeStyle?: ViewStyle;
}

export const MorphContainer: React.FC<MorphContainerProps> = ({
  children,
  active = false,
  duration = 300,
  useSpring: useSpringAnim = true,
  damping = 15,
  stiffness = 150,
  style,
  activeStyle = {} as ViewStyle,
  ...rest
}) => {
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    if (useSpringAnim) {
      progress.value = withSpring(active ? 1 : 0, { damping, stiffness });
    } else {
      progress.value = withTiming(active ? 1 : 0, { duration });
    }
  }, [active, useSpringAnim, duration, damping, stiffness]);

  const animatedStyle = useAnimatedStyle(() => {
    const activeKeys = Object.keys(activeStyle) as (keyof ViewStyle)[];
    const interpolatedStyle: any = {};
    const targetOpacity = typeof activeStyle.opacity === 'number' ? activeStyle.opacity : 1;

    activeKeys.forEach((key) => {
      const activeValue = activeStyle[key];
      if (typeof activeValue === 'number') {
        // For numeric values, interpolate
        interpolatedStyle[key] = interpolate(progress.value, [0, 1], [0, activeValue]);
      }
    });

    return {
      opacity: interpolate(progress.value, [0, 1], [1, targetOpacity]),
      ...interpolatedStyle,
    };
  });

  return (
    <Animated.View style={[style, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Menu to X morph */
export const MenuMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="menu" to="x" />
);

/** Heart toggle (like) */
export const HeartMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="heart" to="heart" shape="circle" />
);

/** Bookmark toggle */
export const BookmarkMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="bookmark" to="bookmark" />
);

/** Play to Pause */
export const PlayPauseMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="play" to="pause" shape="circle" />
);

/** Plus to Check */
export const PlusCheckMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="plus" to="check" />
);

/** Sun to Moon (theme toggle) */
export const ThemeMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="sun" to="moon" shape="rounded" />
);

/** Eye to Eye-off (password toggle) */
export const EyeMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="eye" to="eye-off" />
);

/** Chevron up to down */
export const ChevronMorph: React.FC<Omit<MorphToggleProps, 'from' | 'to'>> = (props) => (
  <MorphToggle {...props} from="chevron-down" to="chevron-up" />
);

export default MorphIcon;
