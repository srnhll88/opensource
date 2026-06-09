/**
 * NotificationPreferenceRow.tsx
 * Reusable row component for notification settings/preferences.
 */

import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { Switch } from '../../design-system-v2/components/Switch';
import { Text } from '../../design-system-v2/components/Text';
import { spacing, borderRadius, typography } from '../../design-system-v2/tokens';
import { useTheme } from '../../design-system-v2/theme';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

export type PreferenceRowVariant = 'switch' | 'navigation' | 'value' | 'action';

export interface NotificationPreferenceRowProps {
  icon?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  variant?: PreferenceRowVariant;
  value?: boolean | string;
  onChange?: (value: boolean) => void;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  showDivider?: boolean;
}

export function NotificationPreferenceRow({
  icon,
  iconColor,
  title,
  subtitle,
  variant = 'switch',
  value,
  onChange,
  onPress,
  disabled = false,
  destructive = false,
  showDivider = true,
}: NotificationPreferenceRowProps) {
  const { theme } = useTheme();

  const titleColor = destructive
    ? theme.colors.text.error
    : disabled
      ? theme.colors.text.tertiary
      : theme.colors.text.primary;

  const resolvedIconColor = iconColor || theme.colors.text.secondary;

  const handlePress = () => {
    if (disabled) {
      return;
    }

    if (variant === 'switch' && typeof value === 'boolean' && onChange) {
      onChange(!value);
      return;
    }

    onPress?.();
  };

  const renderRightContent = () => {
    switch (variant) {
      case 'switch':
        return <Switch value={Boolean(value)} onValueChange={onChange} disabled={disabled} />;
      case 'navigation':
        return (
          <HStack space={1} align="center">
            {typeof value === 'string' && value.length > 0 && (
              <Text variant="bodyMedium" style={{ color: theme.colors.text.tertiary }}>
                {value}
              </Text>
            )}
            <Icon name="chevron-right" size={20} color={theme.colors.text.tertiary} />
          </HStack>
        );
      case 'value':
        return (
          <Text variant="bodyMedium" style={{ color: theme.colors.text.secondary }}>
            {String(value ?? '')}
          </Text>
        );
      case 'action':
        return (
          <Icon
            name="chevron-right"
            size={20}
            color={destructive ? theme.colors.text.error : theme.colors.text.tertiary}
          />
        );
      default:
        return null;
    }
  };

  const Container = variant === 'switch' && !onPress ? View : TouchableOpacity;

  return (
    <>
      <Container
        onPress={handlePress}
        activeOpacity={0.7}
        disabled={disabled || (variant === 'switch' && !onPress)}
        style={[styles.container, disabled && styles.disabled]}
        accessibilityRole={variant === 'switch' ? 'switch' : 'button'}
        accessibilityState={{
          disabled,
          checked: variant === 'switch' ? Boolean(value) : undefined,
        }}
        accessibilityLabel={`${title}${subtitle ? `. ${subtitle}` : ''}`}
      >
        <HStack space={2} align="center" style={styles.row}>
          {icon && (
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: withOpacity(resolvedIconColor, 0.08) },
              ]}
            >
              <Icon name={icon} size={20} color={resolvedIconColor} />
            </View>
          )}

          <VStack space={0.5} style={styles.content}>
            <Text weight="medium" style={[styles.title, { color: titleColor }]}>
              {title}
            </Text>
            {subtitle && (
              <Text
                variant="bodyMedium"
                style={[
                  styles.subtitle,
                  { color: disabled ? theme.colors.text.tertiary : theme.colors.text.tertiary },
                ]}
              >
                {subtitle}
              </Text>
            )}
          </VStack>

          {renderRightContent()}
        </HStack>
      </Container>

      {showDivider && (
        <View
          style={[
            styles.divider,
            { backgroundColor: theme.colors.border.primary },
            icon ? styles.dividerWithIcon : null,
          ]}
        />
      )}
    </>
  );
}

export function PreferenceSectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { theme } = useTheme();

  return (
    <VStack space={0.5} style={styles.sectionHeader}>
      <Text
        variant="label"
        weight="semibold"
        style={[styles.sectionTitle, { color: theme.colors.text.secondary }]}
      >
        {title.toUpperCase()}
      </Text>
      {subtitle && (
        <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
          {subtitle}
        </Text>
      )}
    </VStack>
  );
}

export function PreferenceGroup({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.group,
        {
          backgroundColor: theme.colors.surface.primary,
          borderColor: theme.colors.border.primary,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
  },
  disabled: {
    opacity: 0.5,
  },
  row: {
    width: '100%',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: typography.fontSize.base,
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.lineHeights.xs,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing[4],
  },
  dividerWithIcon: {
    marginLeft: spacing[4] + 36 + spacing[3],
  },
  sectionHeader: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[6],
    paddingBottom: spacing[2],
  },
  sectionTitle: {
    letterSpacing: typography.letterSpacing.wide,
  },
  group: {
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing[4],
    marginVertical: spacing[2],
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});

export default NotificationPreferenceRow;
