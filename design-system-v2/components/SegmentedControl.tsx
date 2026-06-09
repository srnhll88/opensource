/**
 * Design System V2 - SegmentedControl Component
 *
 * Premium iOS-style segmented control with advanced animations.
 *
 * Features:
 * - 3 variants (default, pill, underlined)
 * - 3 sizes (sm, md, lg)
 * - Animated sliding indicator with spring physics
 * - Gradient active indicator
 * - Icon segments with optional labels
 * - Badge support per segment
 * - Individual segment disable
 * - Equal width or auto-width modes
 * - Glow effect on active
 * - Haptic feedback
 * - Full accessibility support
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { ColorValue, View, TouchableOpacity, StyleSheet, ViewStyle, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
  Layout,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';
import { iconSize } from '../tokens';
import { fontSizeScale } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { coloredShadows, GlowColor } from '../tokens';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type SegmentedControlSize = 'sm' | 'md' | 'lg';
export type SegmentedControlVariant = 'default' | 'pill' | 'underlined';
type SegmentedGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type SegmentedTransform = NonNullable<ViewStyle['transform']>;

export interface SegmentOption {
  label: string;
  value: string;
  icon?: IconName;
  badge?: number | string;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  // Options
  /** @deprecated Use `options` instead */
  values?: string[];
  /** Array of segment labels (strings) or full option objects */
  options?: string[] | SegmentOption[];

  // Value
  /** Currently selected index (for index-based API) */
  selectedIndex?: number;
  /** Currently selected value (for value-based API) */
  value?: string;
  /** Called with index when selection changes (index-based API) */
  onChange?: (index: number) => void;
  /** Called with value when selection changes (value-based API) */
  onValueChange?: (value: string) => void;

  // Styling
  size?: SegmentedControlSize;
  variant?: SegmentedControlVariant;
  style?: ViewStyle;

  // Effects
  gradient?: GradientName;
  glow?: boolean;
  glowColor?: GlowColor;

  // Layout
  equalWidth?: boolean;
  fullWidth?: boolean;

  // States
  disabled?: boolean;

  // Accessibility
  accessibilityLabel?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SIZE_CONFIG = {
  sm: {
    height: spacing[8], // 32
    fontSize: fontSizeScale.xs, // 12
    iconSize: iconSize.sm, // 14
    paddingH: spacing[3], // 12
    borderRadius: borderRadius.chip, // 6
    indicatorRadius: 5,
  },
  md: {
    height: spacing[10], // 40
    fontSize: fontSizeScale.sm, // 14
    iconSize: iconSize.md, // 16
    paddingH: spacing[4], // 16
    borderRadius: borderRadius.md, // 8
    indicatorRadius: borderRadius.chip, // 6
  },
  lg: {
    height: spacing[12], // 48
    fontSize: iconSize.md, // 16
    iconSize: iconSize.lg, // 20
    paddingH: spacing[5], // 20
    borderRadius: 10,
    indicatorRadius: borderRadius.md, // 8
  },
};

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);
const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

// ============================================================================
// SEGMENT ITEM COMPONENT
// ============================================================================

interface SegmentItemProps {
  option: SegmentOption;
  isSelected: boolean;
  onPress: () => void;
  size: SegmentedControlSize;
  variant: SegmentedControlVariant;
  disabled: boolean;
  equalWidth: boolean;
  hasGradient: boolean;
  shouldAnimateVisuals: boolean;
}

const SegmentItem = memo<SegmentItemProps>(
  ({
    option,
    isSelected,
    onPress,
    size,
    variant,
    disabled,
    equalWidth,
    hasGradient,
    shouldAnimateVisuals,
  }) => {
    const { theme } = useTheme();
    const sizeConfig = SIZE_CONFIG[size];
    const pressScale = useSharedValue(1);

    const isDisabled = disabled || option.disabled;

    // Text color based on selection and gradient
    const textColor = isSelected
      ? hasGradient
        ? theme.colors.text.inverse
        : theme.colors.text.primary
      : theme.colors.text.secondary;

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ scale: pressScale.value }] as SegmentedTransform,
    }));

    return (
      <AnimatedPressable
        style={[
          styles.segment,
          {
            paddingHorizontal: sizeConfig.paddingH,
            opacity: isDisabled ? 0.5 : 1,
          },
          equalWidth && { flex: 1 },
          animatedStyle,
        ]}
        onPress={onPress}
        onPressIn={() => {
          if (!isDisabled && shouldAnimateVisuals) {
            pressScale.value = withSpring(0.95, { damping: 15 });
          }
        }}
        onPressOut={() => {
          if (shouldAnimateVisuals) {
            pressScale.value = withSpring(1, { damping: 15 });
          } else {
            pressScale.value = 1;
          }
        }}
        disabled={isDisabled}
        accessibilityRole="tab"
        accessibilityState={{ selected: isSelected, disabled: isDisabled }}
        accessibilityLabel={option.label}
      >
        {/* Icon */}
        {option.icon && (
          <Icon
            name={option.icon}
            size={sizeConfig.iconSize}
            color={textColor}
            style={option.label ? { marginRight: spacing[1] } : undefined}
          />
        )}

        {/* Label */}
        {option.label && (
          <Text
            size={sizeConfig.fontSize}
            weight={isSelected ? 'semibold' : 'medium'}
            color={textColor}
            numberOfLines={1}
          >
            {option.label}
          </Text>
        )}

        {/* Badge */}
        {option.badge !== undefined && (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: isSelected
                  ? hasGradient
                    ? withOpacity('#FFFFFF', 0.3)
                    : theme.colors.interactive.primary
                  : theme.colors.surface.tertiary,
                marginLeft: spacing[1],
              },
            ]}
          >
            <Text
              size={10}
              weight="bold"
              color={isSelected && !hasGradient ? theme.colors.primary.contrast : textColor}
            >
              {option.badge}
            </Text>
          </View>
        )}
      </AnimatedPressable>
    );
  }
);

SegmentItem.displayName = 'SegmentItem';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const SegmentedControl = memo<SegmentedControlProps>(
  ({
    // Options
    values,
    options,

    // Value
    selectedIndex: selectedIndexProp,
    value: valueProp,
    onChange,
    onValueChange,

    // Styling
    size = 'md',
    variant = 'default',
    style,

    // Effects
    gradient,
    glow = false,
    glowColor = 'primary',

    // Layout
    equalWidth = true,
    fullWidth = false,

    // States
    disabled = false,

    // Accessibility
    accessibilityLabel,
  }) => {
    const { theme } = useTheme();
    const { trigger } = useHaptic();
    const { reduceMotion, screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reduceMotion && !screenReader;
    const sizeConfig = SIZE_CONFIG[size];

    // State
    const [containerWidth, setContainerWidth] = useState(0);
    const [segmentWidths, setSegmentWidths] = useState<number[]>([]);

    // Animation values
    const translateX = useSharedValue(0);
    const indicatorWidth = useSharedValue(0);

    // Gradient colors
    const gradientColors = useMemo<SegmentedGradientColors | null>(() => {
      if (!gradient) return null;
      const resolved = gradients[gradient] ?? gradients.primary;
      return resolved.length >= 2
        ? ([
            resolved[0] ?? '#6366F1',
            resolved[1] ?? resolved[0] ?? '#818CF8',
            ...resolved.slice(2),
          ] as SegmentedGradientColors)
        : null;
    }, [gradient]);

    // Glow shadow
    const glowShadow = glow && coloredShadows[glowColor] ? coloredShadows[glowColor].sm : undefined;

    // Normalize options
    const normalizedOptions = useMemo<SegmentOption[]>(() => {
      const rawOptions = options || values || [];
      return rawOptions.map((opt) => {
        if (typeof opt === 'string') {
          return { label: opt, value: opt };
        }
        return opt as SegmentOption;
      });
    }, [options, values]);

    // Determine selected index
    const selectedIndex = useMemo(() => {
      if (selectedIndexProp !== undefined) return selectedIndexProp;
      return normalizedOptions.findIndex((opt) => opt.value === valueProp);
    }, [selectedIndexProp, valueProp, normalizedOptions]);

    // Calculate segment width
    const segmentWidth = useMemo(() => {
      if (equalWidth && containerWidth > 0 && normalizedOptions.length > 0) {
        return containerWidth / normalizedOptions.length;
      }
      return segmentWidths[selectedIndex] || 0;
    }, [equalWidth, containerWidth, normalizedOptions.length, segmentWidths, selectedIndex]);

    // Update indicator position
    useEffect(() => {
      if (segmentWidth > 0 && selectedIndex >= 0) {
        const padding = variant === 'underlined' ? 0 : 2;

        if (!shouldAnimateVisuals) {
          if (equalWidth) {
            translateX.value = selectedIndex * segmentWidth + padding;
            indicatorWidth.value = segmentWidth - padding * 2;
          } else {
            const position = segmentWidths
              .slice(0, selectedIndex)
              .reduce((sum, w) => sum + w, padding);
            translateX.value = position;
            indicatorWidth.value = segmentWidths[selectedIndex] || 0;
          }
        } else if (equalWidth) {
          translateX.value = withSpring(selectedIndex * segmentWidth + padding, {
            damping: 20,
            stiffness: 200,
            mass: 0.8,
          });
          indicatorWidth.value = withSpring(segmentWidth - padding * 2, {
            damping: 20,
            stiffness: 200,
            mass: 0.8,
          });
        } else {
          // Calculate position for auto-width
          const position = segmentWidths
            .slice(0, selectedIndex)
            .reduce((sum, w) => sum + w, padding);
          translateX.value = withSpring(position, {
            damping: 20,
            stiffness: 200,
          });
          indicatorWidth.value = withSpring(segmentWidths[selectedIndex] || 0, {
            damping: 20,
            stiffness: 200,
          });
        }
      }
    }, [selectedIndex, segmentWidth, segmentWidths, equalWidth, variant, shouldAnimateVisuals]);

    // Handle segment press
    const handlePress = useCallback(
      (index: number) => {
        const option = normalizedOptions[index];
        if (!option || disabled || option.disabled) return;
        trigger('selection');

        onChange?.(index);
        onValueChange?.(option.value);
      },
      [disabled, normalizedOptions, onChange, onValueChange, trigger]
    );

    // Animated indicator style
    const indicatorStyle = useAnimatedStyle<ViewStyle>(() => ({
      transform: [{ translateX: translateX.value }] as SegmentedTransform,
      width: indicatorWidth.value,
    }));

    // Container style based on variant
    const getContainerStyle = (): ViewStyle => {
      switch (variant) {
        case 'pill':
          return {
            backgroundColor: theme.colors.surface.secondary,
            borderRadius: sizeConfig.height / 2,
            padding: 3,
          };
        case 'underlined':
          return {
            backgroundColor: 'transparent',
            borderBottomWidth: 2,
            borderBottomColor: theme.colors.border.primary,
            borderRadius: 0,
            padding: 0,
          };
        default:
          return {
            backgroundColor: theme.colors.surface.secondary,
            borderRadius: sizeConfig.borderRadius,
            padding: 2,
          };
      }
    };

    // Indicator style based on variant
    const getIndicatorBaseStyle = (): ViewStyle => {
      switch (variant) {
        case 'pill':
          return {
            top: 3,
            bottom: 3,
            left: 0,
            borderRadius: (sizeConfig.height - 6) / 2,
          };
        case 'underlined':
          return {
            bottom: -2,
            height: 2,
            left: 0,
            borderRadius: 1,
          };
        default:
          return {
            top: 2,
            bottom: 2,
            left: 0,
            borderRadius: sizeConfig.indicatorRadius,
          };
      }
    };

    return (
      <View
        style={[
          styles.container,
          { height: sizeConfig.height },
          getContainerStyle(),
          fullWidth && { width: '100%' },
          disabled && { opacity: 0.5 },
          style,
        ]}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="tablist"
        accessibilityState={{ disabled }}
      >
        {/* Animated Indicator */}
        {containerWidth > 0 && selectedIndex >= 0 && (
          <AnimatedView
            style={[
              styles.indicator,
              getIndicatorBaseStyle(),
              indicatorStyle,
              !gradientColors && {
                backgroundColor:
                  variant === 'underlined'
                    ? theme.colors.interactive.primary
                    : theme.colors.surface.primary,
              },
              variant !== 'underlined' && {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 3,
                elevation: 2,
              },
              glowShadow,
            ]}
          >
            {/* Gradient fill */}
            {gradientColors && (
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  StyleSheet.absoluteFill,
                  { borderRadius: getIndicatorBaseStyle().borderRadius },
                ]}
              />
            )}
          </AnimatedView>
        )}

        {/* Segments */}
        <View style={styles.segmentsContainer}>
          {normalizedOptions.map((option, index) => (
            <SegmentItem
              key={option.value}
              option={option}
              isSelected={selectedIndex === index}
              onPress={() => handlePress(index)}
              size={size}
              variant={variant}
              disabled={disabled}
              equalWidth={equalWidth}
              hasGradient={!!gradientColors}
              shouldAnimateVisuals={shouldAnimateVisuals}
            />
          ))}
        </View>
      </View>
    );
  }
);

SegmentedControl.displayName = 'SegmentedControl';

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Pill-shaped segmented control
 */
export const PillSegmentedControl: React.FC<Omit<SegmentedControlProps, 'variant'>> = (props) => (
  <SegmentedControl {...props} variant="pill" />
);

/**
 * Underlined tab-style segmented control
 */
export const TabSegmentedControl: React.FC<Omit<SegmentedControlProps, 'variant'>> = (props) => (
  <SegmentedControl {...props} variant="underlined" />
);

/**
 * Gradient segmented control
 */
export const GradientSegmentedControl: React.FC<
  Omit<SegmentedControlProps, 'gradient' | 'glow'> & { gradient?: GradientName }
> = ({ gradient = 'primary', ...props }) => (
  <SegmentedControl {...props} gradient={gradient} glow glowColor="primary" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    position: 'relative',
    alignSelf: 'flex-start',
  },
  indicator: {
    position: 'absolute',
    overflow: 'hidden',
  },
  segmentsContainer: {
    flexDirection: 'row',
    flex: 1,
  },
  segment: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    minWidth: spacing[4],
    height: spacing[4],
    borderRadius: spacing[2],
    paddingHorizontal: spacing[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default SegmentedControl;
