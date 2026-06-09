/**
 * Design System V2 - InlineHeader Component
 *
 * Compact header with back button and title on the same row.
 * Maximizes screen space while providing navigation.
 *
 * Layout: [Back] [---- Title (centered) ----] [Actions]
 *
 * @version 2.0.0
 */

import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { Text } from '../Text';
import { IconButton } from '../IconButton';
import { useHaptic } from '../../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { componentTokens, spacing, touchTargets } from '../../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface InlineHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: string;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  actions?: React.ReactNode;
  titleAlign?: 'left' | 'center';
  style?: ViewStyle;
  testID?: string;
  onPress?: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const InlineHeader = memo<InlineHeaderProps>(
  ({
    title,
    subtitle,
    showBack,
    onBack,
    backIcon = 'chevron-left',
    leftContent,
    rightContent,
    actions,
    titleAlign = 'center',
    style,
    testID,
    onPress,
  }) => {
    const { theme } = useTheme();
    const { light } = useHaptic();
    const { screenReader } = useAccessibilitySnapshot();
    const navigation = useNavigation();
    const resolvedRightContent = rightContent ?? actions;

    // Auto-detect if we can go back
    const canGoBack = useNavigationState((navState) => navState?.routes?.length > 1);
    const shouldShowBack = showBack ?? canGoBack;

    // Handle back press
    const handleBack = useCallback(() => {
      if (!screenReader) {
        light();
      }
      if (onBack) {
        onBack();
      } else if (navigation.canGoBack()) {
        navigation.goBack();
      }
    }, [onBack, navigation, light, screenReader]);

    const content = (
      <View style={styles.container} accessibilityRole="header">
        {/* Left Section - Back button or custom content */}
        <View style={styles.sideSection}>
          {leftContent ? (
            leftContent
          ) : shouldShowBack ? (
            <IconButton
              icon={backIcon}
              onPress={handleBack}
              size="md"
              variant="ghost"
              accessibilityLabel="Go back"
              accessibilityRole="button"
            />
          ) : null}
        </View>

        {/* Center Section - Title */}
        <View style={[styles.centerSection, titleAlign === 'left' && styles.centerSectionLeft]}>
          {title && (
            <Text
              variant="body"
              weight="semibold"
              color={theme.colors.text.primary}
              numberOfLines={1}
              style={[styles.title, titleAlign === 'left' && styles.titleLeft]}
            >
              {title}
            </Text>
          )}
          {subtitle && (
            <Text
              variant="caption"
              color={theme.colors.text.secondary}
              numberOfLines={1}
              style={[styles.subtitle, titleAlign === 'left' && styles.titleLeft]}
            >
              {subtitle}
            </Text>
          )}
        </View>

        {/* Right Section - Actions */}
        <View style={styles.sideSection}>
          {resolvedRightContent || <View style={styles.sidePlaceholder} accessible={false} />}
        </View>
      </View>
    );

    if (onPress) {
      return (
        <Pressable
          onPress={onPress}
          testID={`${testID || 'inline-header'}-pressable`}
          accessibilityRole="button"
          accessibilityLabel={title || 'Header'}
          accessibilityHint="Activates the header action"
        >
          <View style={style} testID={testID}>
            {content}
          </View>
        </Pressable>
      );
    }

    return (
      <View style={style} testID={testID}>
        {content}
      </View>
    );
  }
);

InlineHeader.displayName = 'InlineHeader';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    minHeight: touchTargets.minimum,
  },
  sideSection: {
    minWidth: touchTargets.minimum,
    flexBasis: touchTargets.minimum,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
  },
  centerSectionLeft: {
    alignItems: 'flex-start',
  },
  title: {
    textAlign: 'center',
  },
  titleLeft: {
    textAlign: 'left',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: componentTokens.text.highlightPaddingHorizontal,
  },
  sidePlaceholder: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default InlineHeader;
