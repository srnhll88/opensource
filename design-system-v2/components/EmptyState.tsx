/**
 * Design System V2 - EmptyState Component
 *
 * Premium empty state display for lists and collections.
 *
 * Features:
 * - Customizable icon with theme-aware colors
 * - Title and description text
 * - Optional action button
 * - Loading/shimmer state with Reanimated
 * - Theme-aware styling
 * - Accessibility support
 * - 100% Token Compliance - No hardcoded colors or dimensions
 *
 * @version 8.0.0 - Premium Edition (Token Compliant)
 * @updated 2025-12-25
 */

import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { Shimmer } from '../animations/effects/Shimmer';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, feedbackSizes } from '../tokens';
import { borderWidth } from '../tokens';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description?: string;
  message?: string; // Legacy alias
  actionText?: string;
  actionLabel?: string; // Legacy alias
  action?: { label: string; onPress: () => void }; // Legacy alias
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  loading?: boolean;
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg' | number; // Legacy size alias
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  message,
  actionText,
  actionLabel,
  action,
  onAction,
  style,
  loading = false,
  compact = false,
  size,
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const resolvedDescription = description ?? message;
  const resolvedActionText = actionText ?? actionLabel ?? action?.label;
  const resolvedOnAction = onAction ?? action?.onPress;
  const iconScale =
    typeof size === 'number'
      ? size / feedbackSizes.emptyState.iconContainer
      : size === 'sm'
        ? 0.8
        : size === 'lg'
          ? 1.15
          : 1;

  // Container style using tokens
  const containerStyle = useMemo(
    (): ViewStyle => ({
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing[8], // 32px
      paddingVertical: compact ? spacing[8] : spacing[12], // 32px or 48px
    }),
    [compact]
  );

  // Icon container style using tokens
  const iconContainerStyle = useMemo(
    (): ViewStyle => ({
      width: feedbackSizes.emptyState.iconContainer * iconScale, // 96px base
      height: feedbackSizes.emptyState.iconContainer * iconScale, // 96px base
      borderRadius: borderRadius.full,
      backgroundColor: theme.colors.background.secondary,
      justifyContent: 'center',
      alignItems: 'center',
    }),
    [theme, iconScale]
  );

  // Title style using tokens
  const titleStyle = useMemo(
    (): TextStyle => ({
      marginTop: spacing[4], // 16px
      textAlign: 'center',
    }),
    []
  );

  // Description style using tokens
  const descriptionStyle = useMemo(
    (): TextStyle => ({
      marginTop: spacing[2], // 8px
      textAlign: 'center',
      maxWidth: feedbackSizes.emptyState.maxDescriptionWidth, // 300px
    }),
    []
  );

  // Button style using tokens
  const buttonStyle = useMemo(
    (): ViewStyle => ({
      marginTop: spacing[6], // 24px
    }),
    []
  );

  // Loading shimmer sizes from tokens
  const shimmerIconSize = feedbackSizes.emptyState.iconContainer; // 96px
  const shimmerTitleHeight = spacing[7]; // 28px
  const shimmerDescHeight = spacing[5]; // 20px
  const shimmerButtonHeight = spacing[11]; // 44px

  if (loading) {
    return (
      <View
        style={[containerStyle, style]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading empty state"
      >
        <Shimmer
          width={shimmerIconSize}
          height={shimmerIconSize}
          borderRadius={borderRadius.full}
          style={{ marginBottom: spacing[4] }}
        />
        <Shimmer
          width="70%"
          height={shimmerTitleHeight}
          borderRadius={borderRadius.sm}
          style={{ marginBottom: spacing[3] }}
        />
        <Shimmer width="60%" height={shimmerDescHeight} borderRadius={borderRadius.sm} />
        {resolvedActionText && (
          <Shimmer
            width="40%"
            height={shimmerButtonHeight}
            borderRadius={borderRadius.button}
            style={{ marginTop: spacing[6] }}
          />
        )}
      </View>
    );
  }

  return (
    <View
      style={[containerStyle, style]}
      accessible
      accessibilityLabel={`${title}${resolvedDescription ? `. ${resolvedDescription}` : ''}`}
    >
      {icon && (
        <View
          style={iconContainerStyle}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Icon
            name={icon}
            size={feedbackSizes.emptyState.iconSize * iconScale} // 48px base
            color={theme.colors.text.tertiary}
          />
        </View>
      )}

      <Text variant="h3" color={theme.colors.text.primary} style={titleStyle}>
        {title}
      </Text>

      {resolvedDescription && (
        <Text variant="body" color={theme.colors.text.secondary} style={descriptionStyle}>
          {resolvedDescription}
        </Text>
      )}

      {resolvedActionText && resolvedOnAction && (
        <Button
          variant="primary"
          title={resolvedActionText}
          onPress={resolvedOnAction}
          accessibilityRole="button"
          style={buttonStyle}
          fullWidth={!compact && !screenReader}
        />
      )}
    </View>
  );
};

export default EmptyState;
