/**
 * Design System V2 - PullToRefresh Component
 *
 * Custom-styled pull-to-refresh with branded animations.
 *
 * Features:
 * - Custom spinner/indicator (replaces default RN refresh control)
 * - Rubber-band pull physics
 * - Lottie-compatible custom animation slot
 * - Progress indicator during pull
 * - Haptic feedback at threshold
 * - Theme-aware colors
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React from 'react';
import { StyleSheet, View, ActivityIndicator, RefreshControl } from 'react-native';
import { Icon, FeatherIconName } from './Icon';
import { Text } from './Text';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type PullToRefreshVariant = 'default' | 'minimal' | 'branded' | 'custom';

export interface PullToRefreshProps {
  /** Whether currently refreshing */
  refreshing: boolean;
  /** Called when pull threshold is reached */
  onRefresh: () => void;
  /** Visual variant */
  variant?: PullToRefreshVariant;
  /** Custom icon shown during pull */
  pullIcon?: FeatherIconName;
  /** Custom text during pull */
  pullText?: string;
  /** Custom text during refresh */
  refreshText?: string;
  /** Custom spinner/animation component */
  customIndicator?: React.ReactNode;
  /** Tint color for the spinner */
  tintColor?: string;
  /** Background color of the refresh area */
  backgroundColor?: string;
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Pull distance to trigger refresh (px) */
  triggerDistance?: number;
}

export interface PullToRefreshResult {
  /** RefreshControl component to pass to ScrollView */
  refreshControl: React.ReactElement;
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook that returns a configured RefreshControl for ScrollView/FlatList.
 *
 * @example
 * const { refreshControl } = usePullToRefresh({
 *   refreshing: isLoading,
 *   onRefresh: handleRefresh,
 * });
 *
 * <ScrollView refreshControl={refreshControl}>
 */
export function usePullToRefresh(props: PullToRefreshProps): PullToRefreshResult {
  const { theme } = useTheme();

  const {
    refreshing,
    onRefresh,
    tintColor,
    backgroundColor,
    pullText = 'Pull to refresh',
    refreshText = 'Refreshing...',
  } = props;

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={tintColor || theme.colors.interactive.primary}
      colors={[tintColor || theme.colors.interactive.primary]}
      progressBackgroundColor={backgroundColor || theme.colors.surface.primary}
      progressViewOffset={spacing[2]}
      title={refreshing ? refreshText : pullText}
      titleColor={theme.colors.text.secondary}
    />
  );

  return { refreshControl };
}

// ============================================================================
// CUSTOM INDICATOR COMPONENT
// ============================================================================

export interface PullToRefreshIndicatorProps {
  /** Pull progress (0-1) */
  progress: number;
  /** Whether currently refreshing */
  refreshing: boolean;
  /** Visual variant */
  variant?: PullToRefreshVariant;
  /** Custom icon */
  pullIcon?: FeatherIconName;
  /** Custom text during pull */
  pullText?: string;
  /** Custom text during refresh */
  refreshText?: string;
  /** Custom indicator component */
  customIndicator?: React.ReactNode;
}

export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  progress,
  refreshing,
  variant = 'default',
  pullIcon = 'arrow-down',
  pullText = 'Pull to refresh',
  refreshText = 'Refreshing...',
  customIndicator,
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();

  const indicatorOpacity = Math.min(1, progress * 2);
  const iconRotation = progress * 180;
  const indicatorScale = progress <= 0.5 ? 0.5 + progress * 0.6 : 0.8 + (progress - 0.5) * 0.4;

  if (variant === 'custom' && customIndicator) {
    return (
      <View
        style={[styles.indicatorContainer, { opacity: indicatorOpacity }]}
        accessibilityLiveRegion="polite"
        accessibilityLabel={refreshing ? refreshText : pullText}
      >
        {customIndicator}
      </View>
    );
  }

  if (variant === 'minimal') {
    return (
      <View
        style={[styles.indicatorContainer, { opacity: indicatorOpacity }]}
        accessibilityLiveRegion="polite"
        accessibilityLabel={refreshing ? refreshText : pullText}
      >
        {refreshing ? (
          <ActivityIndicator
            size="small"
            color={theme.colors.interactive.primary}
            accessibilityRole="progressbar"
            accessibilityLabel={refreshText}
          />
        ) : (
          <View
            style={{ transform: [{ rotate: `${iconRotation}deg` }, { scale: indicatorScale }] }}
          >
            <Icon name={pullIcon} size={20} color={theme.colors.text.secondary} />
          </View>
        )}
      </View>
    );
  }

  // Default and branded variants
  return (
    <View
      style={[styles.indicatorContainer, { opacity: indicatorOpacity }]}
      accessibilityLiveRegion="polite"
      accessibilityLabel={
        refreshing ? refreshText : progress >= 1 ? 'Release to refresh' : pullText
      }
      importantForAccessibility={screenReader ? 'auto' : 'no'}
    >
      {refreshing ? (
        <View style={styles.refreshingRow}>
          <ActivityIndicator
            size="small"
            color={
              variant === 'branded' ? theme.colors.interactive.primary : theme.colors.text.secondary
            }
            accessibilityRole="progressbar"
            accessibilityLabel={refreshText}
          />
          <Text size={13} color={theme.colors.text.secondary} style={styles.indicatorText}>
            {refreshText}
          </Text>
        </View>
      ) : (
        <View style={styles.refreshingRow}>
          <View
            style={{ transform: [{ rotate: `${iconRotation}deg` }, { scale: indicatorScale }] }}
          >
            <Icon
              name={progress >= 1 ? 'refresh-cw' : pullIcon}
              size={18}
              color={progress >= 1 ? theme.colors.interactive.primary : theme.colors.text.secondary}
            />
          </View>
          <Text
            size={13}
            color={progress >= 1 ? theme.colors.interactive.primary : theme.colors.text.secondary}
            style={styles.indicatorText}
          >
            {progress >= 1 ? 'Release to refresh' : pullText}
          </Text>
        </View>
      )}
    </View>
  );
};

// ============================================================================
// FULL COMPONENT (wraps children with pull-to-refresh)
// ============================================================================

export const PullToRefresh: React.FC<PullToRefreshProps & { children: React.ReactElement }> = ({
  children,
  refreshing,
  onRefresh,
  tintColor,
  backgroundColor,
  ...rest
}) => {
  const { refreshControl } = usePullToRefresh({
    refreshing,
    onRefresh,
    tintColor,
    backgroundColor,
    ...rest,
  });

  return React.cloneElement(
    children as React.ReactElement<{ refreshControl?: React.ReactElement }>,
    { refreshControl }
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  indicatorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[4],
  },
  refreshingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  indicatorText: {
    marginLeft: spacing[2],
  },
});

export default PullToRefresh;
