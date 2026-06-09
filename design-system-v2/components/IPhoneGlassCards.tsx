import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import LiquidGlassCard from './LiquidGlassCard';
import { borderRadius, spacing } from '../tokens';
import { useTheme } from '../theme';
import { withOpacity } from '../utils/colorUtils';

type BaseProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accentColor?: string;
  testID?: string;
};

type ShowcaseProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function IPhoneGlassShowcasePanel({ children, style, testID }: ShowcaseProps) {
  const { theme } = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.showcaseShell,
        {
          borderColor: withOpacity('#FFFFFF', theme.isDark ? 0.08 : 0.36),
          backgroundColor: withOpacity(theme.colors.background.primary, theme.isDark ? 0.1 : 0.24),
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.isDark
            ? [
                withOpacity('#111B2C', 0.88),
                withOpacity('#071724', 0.56),
                withOpacity('#141125', 0.54),
              ]
            : [
                withOpacity('#F2FAFF', 0.88),
                withOpacity('#FFFFFF', 0.68),
                withOpacity('#F3F1FF', 0.76),
              ]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[
          withOpacity(theme.colors.accent.cyan, theme.isDark ? 0.13 : 0.18),
          withOpacity(theme.colors.accent.indigo, theme.isDark ? 0.07 : 0.1),
          withOpacity(theme.colors.accent.rose, 0),
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.backdropBand, styles.backdropBandTop]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[
          withOpacity(theme.colors.accent.rose, theme.isDark ? 0.08 : 0.12),
          withOpacity(theme.colors.accent.cyan, theme.isDark ? 0.055 : 0.08),
          withOpacity(theme.colors.accent.indigo, 0),
        ]}
        start={{ x: 1, y: 0.5 }}
        end={{ x: 0, y: 0.5 }}
        style={[styles.backdropBand, styles.backdropBandBottom]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[withOpacity('#FFFFFF', theme.isDark ? 0.07 : 0.42), withOpacity('#FFFFFF', 0)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.backdropHighlight}
      />
      <View style={styles.showcaseContent}>{children}</View>
    </View>
  );
}

export function IPhoneGlassRegularCard({
  children,
  style,
  contentStyle,
  accentColor,
  testID,
}: BaseProps) {
  return (
    <LiquidGlassCard
      tone="panel"
      padding="none"
      radius={borderRadius['2xl']}
      accentColor={accentColor}
      style={style}
      contentStyle={[
        {
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
        },
        contentStyle,
      ]}
      testID={testID}
    >
      {children}
    </LiquidGlassCard>
  );
}

export function IPhoneGlassThinCard({
  children,
  style,
  contentStyle,
  accentColor,
  testID,
}: BaseProps) {
  return (
    <LiquidGlassCard
      tone="tile"
      padding="none"
      radius={borderRadius.xl}
      accentColor={accentColor}
      style={style}
      contentStyle={[
        {
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[2],
        },
        contentStyle,
      ]}
      testID={testID}
    >
      {children}
    </LiquidGlassCard>
  );
}

export function IPhoneGlassClearControlCard({
  children,
  style,
  contentStyle,
  accentColor,
  testID,
}: BaseProps) {
  return (
    <LiquidGlassCard
      tone="pill"
      padding="none"
      radius={borderRadius.full}
      accentColor={accentColor}
      style={style}
      contentStyle={[
        {
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[2],
        },
        contentStyle,
      ]}
      testID={testID}
    >
      {children}
    </LiquidGlassCard>
  );
}

export default IPhoneGlassRegularCard;

const styles = StyleSheet.create({
  backdropBand: {
    height: spacing[12],
    left: -spacing[6],
    position: 'absolute',
    right: -spacing[6],
  },
  backdropBandBottom: {
    bottom: -spacing[7],
    transform: [{ rotate: '6deg' }],
  },
  backdropBandTop: {
    top: -spacing[9],
    transform: [{ rotate: '-7deg' }],
  },
  backdropHighlight: {
    height: spacing[8],
    left: spacing[6],
    position: 'absolute',
    right: spacing[6],
    top: spacing[1],
  },
  showcaseContent: {
    gap: spacing[2.5],
  },
  showcaseShell: {
    borderRadius: borderRadius['3xl'],
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: spacing[2],
  },
});
