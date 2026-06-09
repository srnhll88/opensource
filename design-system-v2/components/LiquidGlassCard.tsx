import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type AccessibilityRole,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView as ExpoBlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useTheme } from '../theme';
import { borderRadius } from '../tokens';
import {
  getLiquidGlassCardToneValue,
  LIQUID_GLASS_CARD_TOKENS,
  resolveLiquidGlassCardCompactLiftColors,
  resolveLiquidGlassCardColors,
  type LiquidGlassCardResolvedTone,
} from './liquidGlassCard.tokens';

export type LiquidGlassCardPadding = 'none' | 'sm' | 'md' | 'lg';
export type LiquidGlassCardAccentPosition = 'none' | 'top' | 'left' | 'right' | 'bottom';
export type LiquidGlassCardTone =
  | 'hero'
  | 'panel'
  | 'tile'
  | 'pill'
  | 'default'
  | 'prominent'
  | 'compact'
  | 'capsule';

export interface LiquidGlassCardProps {
  children?: React.ReactNode;
  padding?: LiquidGlassCardPadding;
  radius?: number;
  accentColor?: string;
  accentPosition?: LiquidGlassCardAccentPosition;
  tone?: LiquidGlassCardTone;
  active?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  testID?: string;
}

function resolveTone(tone: LiquidGlassCardTone): LiquidGlassCardResolvedTone {
  if (tone === 'prominent') return 'hero';
  if (tone === 'default') return 'panel';
  if (tone === 'compact') return 'tile';
  if (tone === 'capsule') return 'pill';
  return tone;
}

function resolveBlurTint(
  tone: 'hero' | 'panel' | 'tile' | 'pill',
  isDark: boolean
): React.ComponentProps<typeof ExpoBlurView>['tint'] {
  if (!isDark) {
    return tone === 'hero' ? 'systemChromeMaterialLight' : 'systemThinMaterialLight';
  }

  if (tone === 'hero') return 'systemThinMaterialDark';
  if (tone === 'panel') return 'systemUltraThinMaterialDark';
  return 'systemUltraThinMaterialDark';
}

export const LiquidGlassCard = React.forwardRef<View, LiquidGlassCardProps>(
  function LiquidGlassCard(
    {
      children,
      padding = 'md',
      radius = borderRadius.xl,
      accentColor,
      accentPosition = 'none',
      tone = 'default',
      active = false,
      disabled = false,
      style,
      contentStyle,
      onPress,
      onLongPress,
      accessibilityLabel,
      accessibilityHint,
      accessibilityRole,
      testID,
    }: LiquidGlassCardProps,
    ref
  ) {
    const { theme } = useTheme();
    const accessibility = useAccessibilitySnapshot();
    const resolvedAccentColor = accentColor ?? theme.colors.interactive.primary;
    const shouldRenderBlur = Platform.OS === 'ios' && !accessibility.reduceTransparency;
    const resolvedTone = resolveTone(tone);
    const isCompactGlassTone = resolvedTone === 'tile' || resolvedTone === 'pill';
    const reduceTransparency = accessibility.reduceTransparency;
    const glassColors = resolveLiquidGlassCardColors(
      theme,
      resolvedAccentColor,
      resolvedTone,
      active,
      reduceTransparency,
      shouldRenderBlur
    );
    const shadowOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.shadow.opacity,
      resolvedTone
    );
    const shadowRadius = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.shadow.radius,
      resolvedTone
    );
    const shadowOffsetY = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.shadow.offsetY,
      resolvedTone
    );
    const elevation = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.shadow.elevation,
      resolvedTone
    );
    const frostedVeilOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.frostedVeil,
      resolvedTone
    );
    const lensSheenOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.lensSheen,
      resolvedTone
    );
    const reflectionOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.reflection,
      resolvedTone
    );
    const topHighlightOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.topHighlight,
      resolvedTone
    );
    const bottomShadeOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.bottomShade,
      resolvedTone
    );
    const sideHighlightOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.sideHighlight,
      resolvedTone
    );
    const accentOpacity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.opacity.accent,
      resolvedTone
    );
    const compactColorLiftOpacity = theme.isDark
      ? reduceTransparency
        ? getLiquidGlassCardToneValue(
            LIQUID_GLASS_CARD_TOKENS.opacity.compactColorLiftReduced,
            resolvedTone
          )
        : getLiquidGlassCardToneValue(
            LIQUID_GLASS_CARD_TOKENS.opacity.compactColorLift,
            resolvedTone
          )
      : getLiquidGlassCardToneValue(
          LIQUID_GLASS_CARD_TOKENS.opacity.compactColorLiftLight,
          resolvedTone
        );
    const compactWhiteLiftOpacity = theme.isDark
      ? reduceTransparency
        ? getLiquidGlassCardToneValue(
            LIQUID_GLASS_CARD_TOKENS.opacity.compactWhiteLiftReduced,
            resolvedTone
          )
        : getLiquidGlassCardToneValue(
            LIQUID_GLASS_CARD_TOKENS.opacity.compactWhiteLift,
            resolvedTone
          )
      : getLiquidGlassCardToneValue(
          LIQUID_GLASS_CARD_TOKENS.opacity.compactWhiteLiftLight,
          resolvedTone
        );
    const compactLiftColors = resolveLiquidGlassCardCompactLiftColors(
      theme,
      resolvedAccentColor,
      compactColorLiftOpacity,
      compactWhiteLiftOpacity
    );
    const iosBlurIntensity = getLiquidGlassCardToneValue(
      LIQUID_GLASS_CARD_TOKENS.blur.iosIntensity,
      resolvedTone
    );
    const blurTint = resolveBlurTint(resolvedTone, theme.isDark);
    const accentStyle =
      accentPosition === 'top'
        ? styles.accentTop
        : accentPosition === 'left'
          ? styles.accentLeft
          : accentPosition === 'right'
            ? styles.accentRight
            : accentPosition === 'bottom'
              ? styles.accentBottom
              : null;

    const card = (
      <View
        ref={ref}
        style={[
          styles.shadowShell,
          {
            borderRadius: radius,
            shadowColor: glassColors.shadowColor,
            shadowOffset: { width: LIQUID_GLASS_CARD_TOKENS.shadow.offsetX, height: shadowOffsetY },
            shadowOpacity,
            shadowRadius,
            elevation,
          },
          style,
        ]}
      >
        <View
          style={[
            styles.surface,
            {
              borderColor: glassColors.borderColor,
              borderRadius: radius,
              backgroundColor: glassColors.fallbackSurfaceColor,
            },
          ]}
        >
          {shouldRenderBlur ? (
            <ExpoBlurView
              tint={blurTint}
              intensity={iosBlurIntensity}
              blurReductionFactor={LIQUID_GLASS_CARD_TOKENS.blur.androidReductionFactor}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: glassColors.surfaceColor }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.frostedVeil}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.frostedStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.frostedEnd}
            style={[
              styles.frostedVeil,
              {
                borderRadius: radius,
                opacity: frostedVeilOpacity,
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.softenedGradient}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.verticalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.verticalEnd}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.prismWash}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.prismStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.prismEnd}
            style={[
              styles.prismWash,
              {
                borderRadius: radius,
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.accentTintWash}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.accentStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.accentEnd}
            style={[
              styles.accentTintWash,
              {
                borderRadius: radius,
              },
            ]}
          />
          {isCompactGlassTone ? (
            <LinearGradient
              pointerEvents="none"
              colors={compactLiftColors}
              start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.compactLiftStart}
              end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.compactLiftEnd}
              style={[
                styles.compactColorLift,
                {
                  borderRadius: radius,
                },
              ]}
            />
          ) : null}
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.lensSheen}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.lensStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.lensEnd}
            style={[
              styles.lensSheen,
              {
                borderRadius: radius,
                opacity: lensSheenOpacity,
              },
            ]}
          />
          {Platform.OS === 'android' ? (
            <View
              pointerEvents="none"
              style={[
                styles.androidGlassDepth,
                {
                  borderColor: glassColors.borderColor,
                  borderRadius: radius,
                },
              ]}
            />
          ) : null}
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.reflection}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.reflectionStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.reflectionEnd}
            style={[
              styles.reflection,
              {
                borderTopLeftRadius: radius,
                borderTopRightRadius: radius,
                opacity: reflectionOpacity,
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.sideHighlight}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalEnd}
            style={[
              styles.sideHighlight,
              {
                borderTopLeftRadius: radius,
                borderBottomLeftRadius: radius,
                opacity: sideHighlightOpacity,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.topHighlight,
              {
                backgroundColor: glassColors.topHighlight,
                opacity: topHighlightOpacity,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.bottomShade,
              {
                backgroundColor: glassColors.bottomShade,
                borderBottomLeftRadius: radius,
                borderBottomRightRadius: radius,
                opacity: bottomShadeOpacity,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.edgeGlow,
              {
                borderColor: glassColors.edgeGlow,
                borderRadius: radius,
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.edgeTop}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalEnd}
            style={styles.edgeTop}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.edgeSideLeft}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.edgeVerticalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.edgeVerticalEnd}
            style={styles.edgeLeft}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.edgeSideRight}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.edgeVerticalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.edgeVerticalEnd}
            style={styles.edgeRight}
          />
          <LinearGradient
            pointerEvents="none"
            colors={glassColors.edgeBottom}
            start={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalStart}
            end={LIQUID_GLASS_CARD_TOKENS.gradientPoints.horizontalEnd}
            style={styles.edgeBottom}
          />
          {accentPosition !== 'none' ? (
            <View
              pointerEvents="none"
              style={[
                styles.accent,
                accentStyle,
                {
                  backgroundColor: resolvedAccentColor,
                  opacity: accentOpacity,
                },
              ]}
            />
          ) : null}
          <View style={[{ padding: LIQUID_GLASS_CARD_TOKENS.padding[padding] }, contentStyle]}>
            {children}
          </View>
        </View>
      </View>
    );

    if (!onPress && !onLongPress) {
      return <View testID={testID}>{card}</View>;
    }

    return (
      <Pressable
        onPress={disabled ? undefined : onPress}
        onLongPress={disabled ? undefined : onLongPress}
        disabled={disabled}
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        testID={testID}
        style={({ pressed }) => [
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
        ]}
      >
        {card}
      </Pressable>
    );
  }
);

LiquidGlassCard.displayName = 'LiquidGlassCard';

export default LiquidGlassCard;

const styles = StyleSheet.create({
  accent: {
    position: 'absolute',
  },
  accentBottom: {
    bottom: LIQUID_GLASS_CARD_TOKENS.padding.none,
    height: LIQUID_GLASS_CARD_TOKENS.geometry.accentStripThickness,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.accentInsetWide,
    right: LIQUID_GLASS_CARD_TOKENS.geometry.accentInsetWide,
  },
  accentLeft: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.accentInset,
    left: LIQUID_GLASS_CARD_TOKENS.padding.none,
    top: LIQUID_GLASS_CARD_TOKENS.geometry.accentInset,
    width: LIQUID_GLASS_CARD_TOKENS.geometry.accentStripThickness,
  },
  accentRight: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.accentInset,
    right: LIQUID_GLASS_CARD_TOKENS.padding.none,
    top: LIQUID_GLASS_CARD_TOKENS.geometry.accentInset,
    width: LIQUID_GLASS_CARD_TOKENS.geometry.accentStripThickness,
  },
  accentTop: {
    height: LIQUID_GLASS_CARD_TOKENS.geometry.accentStripThickness,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.accentInsetWide,
    right: LIQUID_GLASS_CARD_TOKENS.geometry.accentInsetWide,
    top: LIQUID_GLASS_CARD_TOKENS.padding.none,
  },
  androidGlassDepth: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
    opacity: LIQUID_GLASS_CARD_TOKENS.geometry.androidDepthOpacity,
  },
  accentTintWash: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomShade: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.bottomShadeBottom,
    height: LIQUID_GLASS_CARD_TOKENS.geometry.bottomShadeHeight,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.bottomShadeInset,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.geometry.bottomShadeInset,
  },
  compactColorLift: {
    ...StyleSheet.absoluteFillObject,
  },
  disabled: {
    opacity: LIQUID_GLASS_CARD_TOKENS.interaction.disabledOpacity,
  },
  pressed: {
    opacity: LIQUID_GLASS_CARD_TOKENS.interaction.pressedOpacity,
    transform: [{ scale: LIQUID_GLASS_CARD_TOKENS.interaction.pressedScale }],
  },
  edgeBottom: {
    bottom: LIQUID_GLASS_CARD_TOKENS.padding.none,
    height: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInset,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInset,
  },
  edgeGlow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
  },
  edgeLeft: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionHeight,
    left: LIQUID_GLASS_CARD_TOKENS.padding.none,
    position: 'absolute',
    top: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionHeight,
    width: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
  },
  edgeRight: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionHeight,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.padding.none,
    top: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionHeight,
    width: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
  },
  edgeTop: {
    height: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInset,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInset,
    top: LIQUID_GLASS_CARD_TOKENS.padding.none,
  },
  frostedVeil: {
    ...StyleSheet.absoluteFillObject,
  },
  lensSheen: {
    ...StyleSheet.absoluteFillObject,
  },
  prismWash: {
    ...StyleSheet.absoluteFillObject,
  },
  reflection: {
    height: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionHeight,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInsetWide,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInsetWide,
    top: LIQUID_GLASS_CARD_TOKENS.geometry.reflectionTop,
  },
  shadowShell: {},
  sideHighlight: {
    bottom: LIQUID_GLASS_CARD_TOKENS.geometry.sideHighlightInsetY,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.sideHighlightLeft,
    position: 'absolute',
    top: LIQUID_GLASS_CARD_TOKENS.geometry.sideHighlightInsetY,
    width: LIQUID_GLASS_CARD_TOKENS.geometry.sideHighlightWidth,
  },
  surface: {
    borderWidth: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
    overflow: 'hidden',
  },
  topHighlight: {
    height: LIQUID_GLASS_CARD_TOKENS.geometry.edgeLineWidth,
    left: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInsetWide,
    position: 'absolute',
    right: LIQUID_GLASS_CARD_TOKENS.geometry.edgeInsetWide,
    top: LIQUID_GLASS_CARD_TOKENS.geometry.topHighlightTop,
  },
});
