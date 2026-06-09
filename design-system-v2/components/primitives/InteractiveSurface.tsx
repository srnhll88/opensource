import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  type PressableProps,
  type GestureResponderEvent,
  type NativeSyntheticEvent,
  View,
  type TargetedEvent,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme';
import {
  componentTokens,
  getCardVisualRecipe,
  getInteractionRecipe,
  touchTargets,
  type ElevationLevel,
  type VisualSize,
  type VisualTone,
  type VisualVariant,
} from '../../tokens';
import { FocusRing } from './FocusRing';

const AnimatedView = Reanimated.createAnimatedComponent(View);

export interface InteractiveSurfaceProps extends Omit<PressableProps, 'style'> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: VisualVariant;
  size?: VisualSize;
  tone?: VisualTone;
  elevation?: ElevationLevel;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
}

export const InteractiveSurface: React.FC<InteractiveSurfaceProps> = ({
  children,
  style,
  variant = 'soft',
  size = 'md',
  tone = 'primary',
  elevation = 'raised',
  disabled = false,
  loading = false,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  testID,
  ...rest
}) => {
  const { theme } = useTheme();
  const { event: triggerHapticEvent } = useHaptic();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const [isFocused, setIsFocused] = useState(false);
  const interaction = getInteractionRecipe('pressable');
  const recipe = getCardVisualRecipe(theme, {
    variant,
    size,
    tone,
    elevation,
    state: disabled ? 'disabled' : loading ? 'loading' : 'default',
  });
  const shouldAnimatePress = !reducedMotion && !screenReader;

  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [{ scale: scale.value }],
    opacity: disabled ? interaction.disabledOpacity : loading ? interaction.loadingOpacity : 1,
  }));

  const handlePressIn: PressableProps['onPressIn'] = useCallback(
    (event: GestureResponderEvent) => {
      if (!disabled && !loading) {
        if (shouldAnimatePress) {
          scale.value = withSpring(interaction.pressScale, interaction.spring);
        }
        triggerHapticEvent(elevation === 'floating' ? 'primaryAction' : 'itemSelect');
      }
      onPressIn?.(event);
    },
    [
      disabled,
      elevation,
      interaction.pressScale,
      interaction.spring,
      loading,
      onPressIn,
      scale,
      shouldAnimatePress,
      triggerHapticEvent,
    ]
  );

  const handlePressOut: PressableProps['onPressOut'] = useCallback(
    (event: GestureResponderEvent) => {
      scale.value = shouldAnimatePress ? withSpring(1, interaction.spring) : 1;
      onPressOut?.(event);
    },
    [interaction.spring, onPressOut, scale, shouldAnimatePress]
  );

  const handleFocus: PressableProps['onFocus'] = useCallback(
    (event: NativeSyntheticEvent<TargetedEvent>) => {
      setIsFocused(true);
      onFocus?.(event);
    },
    [onFocus]
  );

  const handleBlur: PressableProps['onBlur'] = useCallback(
    (event: NativeSyntheticEvent<TargetedEvent>) => {
      setIsFocused(false);
      onBlur?.(event);
    },
    [onBlur]
  );

  const composedStyle = useMemo(
    () =>
      [
        recipe.containerStyle,
        styles.touchTarget,
        {
          borderRadius: recipe.radius ?? componentTokens.card.radius,
        },
        style,
      ] as StyleProp<ViewStyle>,
    [recipe.containerStyle, recipe.radius, style]
  );

  const accessibilityState = useMemo(
    () => ({
      ...(rest.accessibilityState ?? {}),
      disabled: disabled || loading,
      busy: loading,
    }),
    [disabled, loading, rest.accessibilityState]
  );

  return (
    <FocusRing visible={isFocused} radius={recipe.radius} width={interaction.focusRingWidth}>
      <AnimatedView style={animatedStyle}>
        <Pressable
          {...rest}
          testID={testID}
          style={composedStyle}
          disabled={disabled || loading}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessible={rest.accessible ?? true}
          accessibilityRole={rest.accessibilityRole ?? (rest.onPress ? 'button' : undefined)}
          accessibilityState={accessibilityState}
          accessibilityLiveRegion={loading ? 'polite' : 'none'}
          hitSlop={rest.hitSlop ?? 8}
        >
          {children}
        </Pressable>
      </AnimatedView>
    </FocusRing>
  );
};

const styles = {
  touchTarget: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
  } satisfies ViewStyle,
};

export default InteractiveSurface;
