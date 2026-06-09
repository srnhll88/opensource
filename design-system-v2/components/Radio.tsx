/**
 * Design System V2 - Radio Button Component
 *
 * Premium radio button with advanced visual effects and animations.
 *
 * Features:
 * - Smooth spring animations with Reanimated
 * - Gradient fill when selected (40+ gradients)
 * - Glow ring effect when selected
 * - Ripple effect on tap
 * - 3 sizes (sm, md, lg)
 * - Card variant (selectable card style)
 * - RadioGroup component for managing selection
 * - Label and description text support
 * - Disabled state styling
 * - Haptic feedback on selection
 * - Full accessibility with radio role
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import { logger } from '../../shared/logger';

const log = logger.child('Radio');

import React, { useEffect, useCallback, useMemo } from 'react';
import { ColorValue, View, Pressable, StyleSheet, ViewStyle, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  interpolate,
  cancelAnimation,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';
import { coloredShadows, GlowColor } from '../tokens';
import { spacing } from '../tokens';

// Animated components
const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

type RadioGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type RadioTransform = NonNullable<ViewStyle['transform']>;

export type RadioSize = 'sm' | 'md' | 'lg';
export type RadioVariant = 'default' | 'card';

export interface RadioProps {
  /** Whether the radio is selected */
  selected: boolean;
  /** Label text */
  label?: string;
  /** Description text below label */
  description?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Selection callback */
  onSelect?: () => void;
  /** Container style */
  style?: ViewStyle;
  /** Size variant */
  size?: RadioSize;
  /** Visual variant */
  variant?: RadioVariant;
  /** Gradient for selected state */
  gradient?: GradientName;
  /** Glow effect when selected */
  glow?: boolean;
  /** Glow color */
  glowColor?: GlowColor;
  /** Glow intensity */
  glowIntensity?: 'sm' | 'md' | 'lg';
  /** Ripple effect on press */
  ripple?: boolean;
  /** Icon for card variant */
  icon?: FeatherIconName;
  /** Haptic feedback */
  haptic?: boolean;
  /** Accessibility label */
  accessibilityLabel?: string;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

interface SizeConfig {
  radioSize: number;
  dotSize: number;
  iconSize: number;
  fontSize: number;
  descFontSize: number;
}

const sizeConfigs: Record<RadioSize, SizeConfig> = {
  sm: {
    radioSize: 20,
    dotSize: 10,
    iconSize: 16,
    fontSize: 14,
    descFontSize: 12,
  },
  md: {
    radioSize: 24,
    dotSize: 12,
    iconSize: 20,
    fontSize: 16,
    descFontSize: 14,
  },
  lg: {
    radioSize: 28,
    dotSize: 14,
    iconSize: 24,
    fontSize: 18,
    descFontSize: 14,
  },
};

// ============================================================================
// COMPONENT
// ============================================================================

export const Radio: React.FC<RadioProps> = ({
  selected,
  label,
  description,
  disabled = false,
  onSelect,
  style,
  size = 'md',
  variant = 'default',
  gradient,
  glow = false,
  glowColor = 'primary',
  glowIntensity = 'md',
  ripple = true,
  icon,
  haptic = true,
  accessibilityLabel,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic } = useHaptic();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  // Get size config
  const sizeConfig = sizeConfigs[size];

  // Get gradient colors
  const gradientColors = useMemo<RadioGradientColors | null>(() => {
    if (!gradient) return null;
    const resolved = gradients[gradient] || gradients.primary;
    return resolved.length >= 2
      ? ([
          resolved[0] ?? '#6366F1',
          resolved[1] ?? resolved[0] ?? '#818CF8',
          ...resolved.slice(2),
        ] as RadioGradientColors)
      : null;
  }, [gradient]);

  // Get glow shadow
  const glowShadow =
    glow && selected
      ? coloredShadows[glowColor]?.[glowIntensity] || coloredShadows.primary?.md
      : null;

  // Animation values
  const dotScale = useSharedValue(selected ? 1 : 0);
  const radioScale = useSharedValue(1);
  const rippleScale = useSharedValue(0);
  const rippleOpacity = useSharedValue(0);
  const glowOpacity = useSharedValue(selected ? 1 : 0);
  const cardScale = useSharedValue(1);

  // Cleanup animations on unmount
  useEffect(() => {
    return () => {
      cancelAnimation(dotScale);
      cancelAnimation(radioScale);
      cancelAnimation(rippleScale);
      cancelAnimation(rippleOpacity);
      cancelAnimation(glowOpacity);
      cancelAnimation(cardScale);
    };
  }, [dotScale, radioScale, rippleScale, rippleOpacity, glowOpacity, cardScale]);

  // Update animations when selected changes
  useEffect(() => {
    if (!shouldAnimateVisuals) {
      dotScale.value = selected ? 1 : 0;
      glowOpacity.value = selected ? 1 : 0;
      return;
    }

    dotScale.value = withSpring(selected ? 1 : 0, { damping: 12, stiffness: 200 });
    glowOpacity.value = withTiming(selected ? 1 : 0, { duration: 200 });
  }, [selected, shouldAnimateVisuals, dotScale, glowOpacity]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handlePressIn = useCallback(() => {
    if (disabled || !shouldAnimateVisuals) return;

    if (variant === 'card') {
      cardScale.value = withSpring(0.98, { damping: 10, stiffness: 400 });
    } else {
      radioScale.value = withSpring(0.9, { damping: 10, stiffness: 400 });
    }

    if (ripple) {
      rippleScale.value = 0;
      rippleOpacity.value = 0.3;
      rippleScale.value = withTiming(2.5, { duration: 300 });
    }
  }, [
    disabled,
    shouldAnimateVisuals,
    variant,
    cardScale,
    radioScale,
    ripple,
    rippleScale,
    rippleOpacity,
  ]);

  const handlePressOut = useCallback(() => {
    if (!shouldAnimateVisuals) return;

    if (variant === 'card') {
      cardScale.value = withSpring(1, { damping: 10, stiffness: 400 });
    } else {
      radioScale.value = withSpring(1, { damping: 10, stiffness: 400 });
    }

    if (ripple) {
      rippleOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [shouldAnimateVisuals, variant, cardScale, radioScale, ripple, rippleOpacity]);

  const handlePress = useCallback(() => {
    if (disabled) return;

    if (haptic) {
      triggerHaptic('selection');
    }

    // Bounce animation
    if (shouldAnimateVisuals && variant === 'card') {
      cardScale.value = withSequence(
        withSpring(1.02, { damping: 8, stiffness: 400 }),
        withSpring(1, { damping: 10, stiffness: 300 })
      );
    } else if (shouldAnimateVisuals) {
      radioScale.value = withSequence(
        withSpring(1.15, { damping: 8, stiffness: 400 }),
        withSpring(1, { damping: 10, stiffness: 300 })
      );
    }

    onSelect?.();
  }, [
    disabled,
    haptic,
    shouldAnimateVisuals,
    variant,
    onSelect,
    triggerHaptic,
    cardScale,
    radioScale,
  ]);

  // ============================================================================
  // ANIMATED STYLES
  // ============================================================================

  const animatedDotStyle = useAnimatedStyle<ViewStyle>(() => {
    const scale = interpolate(dotScale.value, [0, 0.5, 1], [0, 1.2, 1]);
    const opacity = dotScale.value;

    return {
      transform: [{ scale }] as RadioTransform,
      opacity,
    };
  });

  const animatedRadioStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: radioScale.value }] as RadioTransform,
  }));

  const animatedRippleStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: rippleScale.value }] as RadioTransform,
    opacity: rippleOpacity.value,
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const animatedCardStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: cardScale.value }] as RadioTransform,
  }));

  // ============================================================================
  // STYLES
  // ============================================================================

  const radioStyle = useMemo((): ViewStyle => {
    const base: ViewStyle = {
      width: sizeConfig.radioSize,
      height: sizeConfig.radioSize,
      borderRadius: sizeConfig.radioSize / 2,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    };

    if (disabled) {
      base.borderColor = theme.colors.border.disabled;
      base.backgroundColor = theme.colors.surface.disabled;
    } else if (selected) {
      if (gradient) {
        base.borderColor = 'transparent';
      } else {
        base.borderColor = theme.colors.interactive.primary;
      }
    } else {
      base.borderColor = theme.colors.text.secondary;
    }

    return base;
  }, [selected, disabled, gradient, sizeConfig, theme]);

  const dotColor = useMemo(() => {
    if (gradient) return '#FFFFFF';
    return theme.colors.interactive.primary;
  }, [gradient, theme]);

  const cardStyle = useMemo((): ViewStyle => {
    const base: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing[4],
      borderRadius: 12,
      borderWidth: 2,
      backgroundColor: theme.colors.surface.primary,
    };

    if (disabled) {
      base.borderColor = theme.colors.border.disabled;
      base.opacity = 0.5;
    } else if (selected) {
      base.borderColor = theme.colors.interactive.primary;
      base.backgroundColor = theme.colors.primary.surface;
    } else {
      base.borderColor = theme.colors.border.primary;
    }

    // Add shadow for selected card
    if (selected && !disabled) {
      Object.assign(
        base,
        Platform.select({
          ios: {
            shadowColor: theme.colors.primary.main,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
          },
          android: {
            elevation: 4,
          },
        })
      );
    }

    return base;
  }, [selected, disabled, theme]);

  // ============================================================================
  // ACCESSIBILITY
  // ============================================================================

  const accessibilityProps = useMemo(
    () => ({
      accessible: true,
      accessibilityLabel: accessibilityLabel || label || 'Radio button',
      accessibilityHint: description,
      accessibilityState: {
        checked: selected,
        disabled,
      },
    }),
    [accessibilityLabel, label, description, selected, disabled]
  );

  // ============================================================================
  // RENDER - CARD VARIANT
  // ============================================================================

  if (variant === 'card') {
    return (
      <AnimatedView style={[styles.cardWrapper, animatedCardStyle, style]}>
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          accessibilityRole="radio"
          {...accessibilityProps}
        >
          <View style={cardStyle}>
            {/* Icon */}
            {icon && (
              <View style={styles.cardIconContainer}>
                <Icon
                  name={icon}
                  size={sizeConfig.iconSize}
                  color={selected ? theme.colors.primary.main : theme.colors.text.secondary}
                />
              </View>
            )}

            {/* Text content */}
            <View style={styles.cardTextContainer}>
              {label && (
                <Text
                  size={sizeConfig.fontSize}
                  weight={selected ? 'semibold' : 'medium'}
                  color={disabled ? theme.colors.text.disabled : theme.colors.text.primary}
                >
                  {label}
                </Text>
              )}
              {description && (
                <Text
                  size={sizeConfig.descFontSize}
                  color={theme.colors.text.secondary}
                  style={{ marginTop: 2 }}
                >
                  {description}
                </Text>
              )}
            </View>

            {/* Radio indicator */}
            <View style={styles.cardRadioContainer}>
              <AnimatedView style={[radioStyle, animatedRadioStyle]}>
                {gradient && selected && (
                  <LinearGradient
                    colors={gradientColors ?? ['#6366F1', '#818CF8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
                <AnimatedView
                  style={[
                    {
                      width: sizeConfig.dotSize,
                      height: sizeConfig.dotSize,
                      borderRadius: sizeConfig.dotSize / 2,
                      backgroundColor: dotColor,
                    },
                    animatedDotStyle,
                  ]}
                />
              </AnimatedView>
            </View>
          </View>
        </Pressable>
      </AnimatedView>
    );
  }

  // ============================================================================
  // RENDER - DEFAULT VARIANT
  // ============================================================================

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="radio"
      style={[styles.container, style, { opacity: disabled ? 0.5 : 1 }]}
      {...accessibilityProps}
    >
      <View style={styles.radioWrapper}>
        {/* Glow layer */}
        {shouldAnimateVisuals && glow && glowShadow && (
          <AnimatedView
            style={[
              styles.glowLayer,
              {
                width: sizeConfig.radioSize,
                height: sizeConfig.radioSize,
                borderRadius: sizeConfig.radioSize / 2,
                ...glowShadow,
              },
              animatedGlowStyle,
            ]}
            pointerEvents="none"
          />
        )}

        {/* Radio button */}
        <AnimatedView style={[radioStyle, animatedRadioStyle]}>
          {/* Gradient background */}
          {gradient && selected && (
            <LinearGradient
              colors={gradientColors ?? ['#6366F1', '#818CF8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}

          {/* Ripple effect */}
          {shouldAnimateVisuals && ripple && (
            <AnimatedView
              style={[
                styles.ripple,
                {
                  width: sizeConfig.radioSize,
                  height: sizeConfig.radioSize,
                  borderRadius: sizeConfig.radioSize / 2,
                  backgroundColor: theme.colors.primary.main,
                },
                animatedRippleStyle,
              ]}
              pointerEvents="none"
            />
          )}

          {/* Inner dot */}
          <AnimatedView
            style={[
              {
                width: sizeConfig.dotSize,
                height: sizeConfig.dotSize,
                borderRadius: sizeConfig.dotSize / 2,
                backgroundColor: dotColor,
              },
              animatedDotStyle,
            ]}
          />
        </AnimatedView>
      </View>

      {/* Text content */}
      {(label || description) && (
        <View style={styles.textContainer}>
          {label && (
            <Text
              size={sizeConfig.fontSize}
              weight={selected ? 'semibold' : 'medium'}
              color={disabled ? theme.colors.text.disabled : theme.colors.text.primary}
            >
              {label}
            </Text>
          )}
          {description && (
            <Text size={sizeConfig.descFontSize} color={theme.colors.text.secondary}>
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  radioWrapper: {
    position: 'relative',
  },
  textContainer: {
    marginLeft: spacing[3],
    flex: 1,
  },
  ripple: {
    position: 'absolute',
  },
  glowLayer: {
    position: 'absolute',
  },
  cardIconContainer: {
    marginRight: spacing[3],
  },
  cardWrapper: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  cardTextContainer: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  cardRadioContainer: {
    marginLeft: spacing[3],
  },
});

// ============================================================================
// RADIO GROUP
// ============================================================================

export interface RadioGroupProps<T extends string = string> {
  /** Currently selected value */
  value: T | null;
  /** Selection change callback */
  onValueChange?: (value: T) => void;
  /** Children (Radio items) */
  children: React.ReactNode;
  /** Layout direction */
  direction?: 'vertical' | 'horizontal';
  /** Spacing between items */
  spacing?: number;
  /** Container style */
  style?: ViewStyle;
}

export interface RadioItemProps extends Omit<RadioProps, 'selected' | 'onSelect'> {
  /** Value identifier for this radio */
  value: string;
}

// Context for radio group
const RadioGroupContext = React.createContext<{
  value: string | null;
  onSelect: (value: string) => void;
} | null>(null);

export const RadioGroup = <T extends string = string>({
  value,
  onValueChange,
  children,
  direction = 'vertical',
  spacing: itemSpacing = 8,
  style,
}: RadioGroupProps<T>) => {
  const handleSelect = useCallback(
    (selectedValue: string) => {
      onValueChange?.(selectedValue as T);
    },
    [onValueChange]
  );

  return (
    <RadioGroupContext.Provider value={{ value, onSelect: handleSelect }}>
      <View
        style={[
          {
            flexDirection: direction === 'horizontal' ? 'row' : 'column',
            gap: itemSpacing,
          },
          style,
        ]}
        accessibilityRole="radiogroup"
      >
        {children}
      </View>
    </RadioGroupContext.Provider>
  );
};

export const RadioItem: React.FC<RadioItemProps> = ({ value, ...props }) => {
  const context = React.useContext(RadioGroupContext);

  if (!context) {
    log.warn('RadioItem must be used within a RadioGroup');
    return null;
  }

  const { value: selectedValue, onSelect } = context;
  const isSelected = selectedValue === value;

  return <Radio selected={isSelected} onSelect={() => onSelect(value)} {...props} />;
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Gradient radio with glow
 */
export const GradientRadio: React.FC<
  Omit<RadioProps, 'gradient' | 'glow'> & { gradient?: GradientName }
> = ({ gradient = 'primary', ...props }) => (
  <Radio gradient={gradient} glow glowColor="indigo" {...props} />
);

/**
 * Card-style radio button
 */
export const RadioCard: React.FC<Omit<RadioProps, 'variant'>> = (props) => (
  <Radio variant="card" {...props} />
);

// ============================================================================
// EXPORTS
// ============================================================================

export default Radio;
