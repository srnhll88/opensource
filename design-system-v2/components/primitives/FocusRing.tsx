import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useTheme } from '../../theme';
import { borderRadius, componentTokens, spacing } from '../../tokens';

export interface PrimitiveFocusRingProps {
  visible?: boolean;
  color?: string;
  width?: number;
  offset?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  testID?: string;
}

export const FocusRing: React.FC<PrimitiveFocusRingProps> = ({
  visible = false,
  color,
  width = componentTokens.feedback.focusRingWidth,
  offset = spacing[0.5],
  radius = borderRadius.lg,
  style,
  children,
  testID,
}) => {
  const { theme } = useTheme();
  const { boldText } = useAccessibilitySnapshot();
  const ringColor = color || theme.colors.border.focus;
  const resolvedWidth = Math.max(width + (boldText ? 1 : 0), 1);
  const resolvedOffset = Math.max(offset, 0);
  const resolvedRadius = Math.max(radius + resolvedOffset, resolvedWidth);

  const ringStyle = useMemo<ViewStyle>(
    () => ({
      ...StyleSheet.absoluteFillObject,
      top: -resolvedOffset,
      right: -resolvedOffset,
      bottom: -resolvedOffset,
      left: -resolvedOffset,
      borderWidth: resolvedWidth,
      borderColor: ringColor,
      borderRadius: resolvedRadius,
    }),
    [resolvedOffset, resolvedRadius, resolvedWidth, ringColor]
  );

  return (
    <View style={[styles.container, style]} pointerEvents="box-none">
      {visible ? (
        <View
          testID={testID}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={ringStyle}
        />
      ) : null}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
});

export default FocusRing;
