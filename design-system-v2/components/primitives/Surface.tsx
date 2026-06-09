import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme';
import {
  getCardVisualRecipe,
  semanticBlur,
  type ElevationLevel,
  type VisualSize,
  type VisualTone,
  type VisualVariant,
} from '../../tokens';
import { BlurView as DesignSystemBlurView } from '../BlurView';

export interface SurfaceProps {
  children?: React.ReactNode;
  variant?: VisualVariant;
  size?: VisualSize;
  tone?: VisualTone;
  elevation?: ElevationLevel;
  style?: StyleProp<ViewStyle>;
  blur?: boolean;
  testID?: string;
}

export const Surface: React.FC<SurfaceProps> = ({
  children,
  variant = 'soft',
  size = 'md',
  tone = 'primary',
  elevation = 'raised',
  style,
  blur = false,
  testID,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const recipe = getCardVisualRecipe(theme, {
    variant,
    size,
    tone,
    elevation,
  });

  if (variant === 'gradient' && recipe.gradientColors && recipe.gradientColors.length >= 2) {
    return (
      <LinearGradient
        colors={recipe.gradientColors as readonly [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[recipe.containerStyle, style]}
        testID={testID}
      >
        {children}
      </LinearGradient>
    );
  }

  if (variant === 'glass' || blur) {
    return (
      <DesignSystemBlurView
        customIntensity={theme.isDark ? semanticBlur.glassDark : semanticBlur.glassLight}
        tint={theme.isDark ? 'dark' : 'light'}
        borderRadius={recipe.radius}
        animated={!reducedMotion && !screenReader}
        style={[recipe.containerStyle, style]}
        testID={testID}
      >
        {children}
      </DesignSystemBlurView>
    );
  }

  return (
    <View style={[recipe.containerStyle, style]} testID={testID}>
      {children}
    </View>
  );
};

export default Surface;
