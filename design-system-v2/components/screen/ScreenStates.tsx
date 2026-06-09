/**
 * Design System V2 - ScreenStates Component
 *
 * Built-in states for loading, empty, error, and offline.
 *
 * @version 1.0.0
 */

import React, { memo } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import Reanimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../theme';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { withOpacity } from '../../utils/colorUtils';
import { Text } from '../Text';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { VStack } from '../Stack';
import { SkeletonCard } from '../SkeletonCard';
import {
  borderRadius,
  componentTokens,
  getShadowForMode,
  microMotions,
  spacing,
} from '../../tokens';
import type { EmptyStateConfig, ErrorStateConfig, LoadingConfig } from './types';

// ============================================================================
// TYPES
// ============================================================================

interface ScreenStatesProps {
  loading?: boolean | LoadingConfig;
  loadingMessage?: string;
  empty?: boolean | EmptyStateConfig;
  error?: ErrorStateConfig;
  offline?: boolean;
  children: React.ReactNode;
}

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const LoadingOverlay = memo<{ message?: string; isDark: boolean }>(({ message, isDark }) => {
  const { theme } = useTheme();
  const { reduceMotion, reduceTransparency } = useAccessibilitySnapshot();

  return (
    <AnimatedView
      entering={reduceMotion ? undefined : FadeIn.duration(microMotions.tooltipAppear.duration)}
      exiting={reduceMotion ? undefined : FadeOut.duration(microMotions.swipeDismiss.duration)}
      style={styles.overlay}
    >
      {reduceTransparency ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withOpacity(theme.colors.background.primary, isDark ? 0.94 : 0.9) },
          ]}
        />
      ) : (
        <BlurView intensity={40} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      )}
      <View
        style={[
          styles.loadingBox,
          getShadowForMode('md', isDark),
          {
            backgroundColor: theme.colors.surface.elevated,
          },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={theme.colors.interactive.primary}
          accessibilityRole="progressbar"
          accessibilityLabel={message || 'Loading screen'}
        />
        {message && (
          <Text variant="body" color={theme.colors.text.secondary} style={styles.loadingText}>
            {message}
          </Text>
        )}
      </View>
    </AnimatedView>
  );
});

const SkeletonLoading = memo<{ count: number }>(({ count }) => {
  return (
    <VStack spacing={spacing[3]} p={spacing[4]}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} height={80} />
      ))}
    </VStack>
  );
});

const EmptyStateView = memo<{ config: EmptyStateConfig }>(({ config }) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();

  return (
    <AnimatedView
      entering={reduceMotion ? undefined : FadeIn.duration(300)}
      style={styles.stateContainer}
    >
      {config.icon && (
        <View style={[styles.iconContainer, { backgroundColor: theme.colors.surface.secondary }]}>
          <Icon name={config.icon} size={48} color={theme.colors.text.tertiary} />
        </View>
      )}
      <Text
        variant="h4"
        weight="semibold"
        color={theme.colors.text.primary}
        align="center"
        style={styles.stateTitle}
      >
        {config.title}
      </Text>
      {config.message && (
        <Text
          variant="body"
          color={theme.colors.text.secondary}
          align="center"
          style={styles.stateMessage}
        >
          {config.message}
        </Text>
      )}
      {config.action && (
        <Button
          title={config.action.label}
          onPress={config.action.onPress}
          variant="outline"
          accessibilityRole="button"
          style={styles.stateAction}
        />
      )}
    </AnimatedView>
  );
});

const ErrorStateView = memo<{ config: ErrorStateConfig }>(({ config }) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();

  return (
    <AnimatedView
      entering={reduceMotion ? undefined : FadeIn.duration(300)}
      style={styles.stateContainer}
    >
      <View style={[styles.iconContainer, { backgroundColor: theme.colors.semantic.errorLight }]}>
        <Icon name="alert-circle" size={48} color={theme.colors.semantic.error} />
      </View>
      <Text
        variant="h4"
        weight="semibold"
        color={theme.colors.text.primary}
        align="center"
        style={styles.stateTitle}
      >
        {config.title || 'Something went wrong'}
      </Text>
      {config.message && (
        <Text
          variant="body"
          color={theme.colors.text.secondary}
          align="center"
          style={styles.stateMessage}
        >
          {config.message}
        </Text>
      )}
      {config.onRetry && (
        <Button
          title={config.retryLabel || 'Try Again'}
          onPress={config.onRetry}
          variant="primary"
          accessibilityRole="button"
          style={styles.stateAction}
        />
      )}
    </AnimatedView>
  );
});

const OfflineStateView = memo(() => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();

  return (
    <AnimatedView
      entering={reduceMotion ? undefined : FadeIn.duration(300)}
      style={styles.stateContainer}
    >
      <View style={[styles.iconContainer, { backgroundColor: theme.colors.semantic.warningLight }]}>
        <Icon name="wifi-off" size={48} color={theme.colors.semantic.warning} />
      </View>
      <Text
        variant="h4"
        weight="semibold"
        color={theme.colors.text.primary}
        align="center"
        style={styles.stateTitle}
      >
        No Connection
      </Text>
      <Text
        variant="body"
        color={theme.colors.text.secondary}
        align="center"
        style={styles.stateMessage}
      >
        Please check your internet connection and try again.
      </Text>
    </AnimatedView>
  );
});

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const ScreenStates = memo<ScreenStatesProps>(
  ({ loading, loadingMessage, empty, error, offline, children }) => {
    const { theme } = useTheme();

    // Parse loading config
    const loadingConfig: LoadingConfig | null = loading
      ? typeof loading === 'boolean'
        ? { enabled: loading, message: loadingMessage }
        : loading
      : null;

    const isLoading = loadingConfig?.enabled;
    const showSkeleton = loadingConfig?.skeleton;

    // Parse empty config
    const emptyConfig: EmptyStateConfig | null = empty
      ? typeof empty === 'boolean'
        ? { title: 'No items', message: 'Nothing to show here' }
        : empty
      : null;

    const isEmpty = !!emptyConfig;

    // Show offline state
    if (offline) {
      return <OfflineStateView />;
    }

    // Show error state
    if (error) {
      return <ErrorStateView config={error} />;
    }

    // Show skeleton loading
    if (isLoading && showSkeleton) {
      return <SkeletonLoading count={loadingConfig?.skeletonCount || 5} />;
    }

    // Show empty state (only if not loading)
    if (isEmpty && !isLoading) {
      return <EmptyStateView config={emptyConfig} />;
    }

    // Show content with optional loading overlay
    return (
      <>
        {children}
        {isLoading && !showSkeleton && (
          <LoadingOverlay message={loadingConfig?.message} isDark={theme.isDark} />
        )}
      </>
    );
  }
);

ScreenStates.displayName = 'ScreenStates';

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: componentTokens.screen.overlayLayer,
  },
  loadingBox: {
    paddingVertical: spacing[6],
    paddingHorizontal: spacing[8],
    borderRadius: componentTokens.screen.loadingContainerRadius,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing[3],
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
  iconContainer: {
    width: componentTokens.screen.stateIconSize,
    height: componentTokens.screen.stateIconSize,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  stateTitle: {
    marginBottom: spacing[2],
  },
  stateMessage: {
    marginBottom: spacing[4],
    maxWidth: componentTokens.screen.stateMessageMaxWidth,
  },
  stateAction: {
    minWidth: componentTokens.screen.stateActionMinWidth,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default ScreenStates;
