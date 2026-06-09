/**
 * Design System V2 - Offline Status Components
 *
 * Components for displaying connection and sync status in offline-first apps.
 *
 * Components:
 * - OfflineBanner: Persistent connection status indicator
 * - SyncStatus: Sync progress indicator
 * - PendingBadge: Badge for unsynced items
 * - useOfflineStatus: Hook for connection status
 * - useSyncStatus: Hook for sync status
 *
 * @version 1.0.0
 * @updated 2026-02-09
 */

import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  SlideInUp,
  SlideOutUp,
  FadeIn,
  FadeOut,
  Easing,
} from 'react-native-reanimated';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, typography } from '../tokens';

// ============================================================================
// useOfflineStatus Hook
// ============================================================================

export interface OfflineStatusState {
  isOnline: boolean;
  isOffline: boolean;
  connectionType: string | null;
}

export function useOfflineStatus(): OfflineStatusState {
  const [state, setState] = useState<OfflineStatusState>({
    isOnline: true,
    isOffline: false,
    connectionType: null,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((netState: NetInfoState) => {
      const isConnected = netState.isConnected ?? true;
      setState({
        isOnline: isConnected,
        isOffline: !isConnected,
        connectionType: netState.type || null,
      });
    });

    return () => unsubscribe();
  }, []);

  return state;
}

// ============================================================================
// useSyncStatus Hook
// ============================================================================

export interface SyncStatusState {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncTime: Date | null;
}

export function useSyncStatus(): SyncStatusState {
  const [state, setState] = useState<SyncStatusState>({
    pendingCount: 0,
    isSyncing: false,
    lastSyncTime: null,
  });

  useEffect(() => {
    let db: any;
    try {
      const { getPowerSync } = require('../../database/powersync');
      db = getPowerSync();
    } catch (e) {
      // PowerSync not ready/initialized yet
      return;
    }

    // Subscribe to PowerSync status changes
    const unsubscribeStatus = db.currentStatus.subscribe((status: any) => {
      setState((prev) => ({
        ...prev,
        isSyncing: status.uploading || status.downloading,
        lastSyncTime: status.lastSyncedAt || prev.lastSyncTime,
      }));
    });

    // Poll upload queue count periodically to show user how many mutations are pending offline
    const interval = setInterval(async () => {
      try {
        const queueSize = (await db.getUploadQueueSize?.()) || 0;
        setState((prev) => ({
          ...prev,
          pendingCount: queueSize,
        }));
      } catch (err) {
        // ignore errors if db connection is transitioning
      }
    }, 1500);

    return () => {
      unsubscribeStatus();
      clearInterval(interval);
    };
  }, []);

  return state;
}

// ============================================================================
// OfflineBanner
// ============================================================================

export type OfflineBannerVariant = 'minimal' | 'banner' | 'floating';

export interface OfflineBannerProps {
  visible?: boolean; // Auto-detect if not provided
  message?: string;
  variant?: OfflineBannerVariant;
  onlineMessage?: string;
  showOnlineMessage?: boolean;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  visible,
  message,
  variant = 'banner',
  onlineMessage = 'Back online',
  showOnlineMessage = true,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const { isOffline } = useOfflineStatus();
  const [showOnline, setShowOnline] = useState(false);
  const wasOffline = useRef(false);
  const shouldAnimate = !reducedMotion && !screenReader;

  const isVisible = visible !== undefined ? visible : isOffline;

  // Show "Back online" briefly when reconnecting
  useEffect(() => {
    if (wasOffline.current && !isOffline && showOnlineMessage) {
      setShowOnline(true);
      const timer = setTimeout(() => setShowOnline(false), 3000);
      return () => clearTimeout(timer);
    }
    wasOffline.current = isOffline;
    return undefined;
  }, [isOffline, showOnlineMessage]);

  if (!isVisible && !showOnline) return null;

  const offlineText = message || 'No internet connection';

  if (variant === 'minimal') {
    return (
      <Animated.View
        entering={shouldAnimate ? SlideInUp.duration(300) : undefined}
        exiting={shouldAnimate ? SlideOutUp.duration(300) : undefined}
        style={[
          styles.minimalBanner,
          {
            backgroundColor: showOnline
              ? theme.colors.semantic.success
              : theme.colors.semantic.warning,
          },
        ]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      />
    );
  }

  if (variant === 'floating') {
    return (
      <Animated.View
        entering={shouldAnimate ? FadeIn.duration(300) : undefined}
        exiting={shouldAnimate ? FadeOut.duration(300) : undefined}
        style={[
          styles.floatingBanner,
          {
            backgroundColor: showOnline
              ? theme.colors.semantic.success
              : theme.colors.semantic.warning,
            borderRadius: borderRadius.full,
            ...theme.shadows.md,
          },
        ]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Icon
          name={showOnline ? 'wifi' : 'wifi-off'}
          size={14}
          color={theme.colors.text.inverse}
          style={{ marginRight: spacing[1.5] }}
        />
        <Text variant="caption" color={theme.colors.text.inverse}>
          {showOnline ? onlineMessage : offlineText}
        </Text>
      </Animated.View>
    );
  }

  // Default: banner
  return (
    <Animated.View
      entering={shouldAnimate ? SlideInUp.duration(300) : undefined}
      exiting={shouldAnimate ? SlideOutUp.duration(300) : undefined}
      style={[
        styles.bannerContainer,
        {
          backgroundColor: showOnline
            ? theme.colors.semantic.success
            : theme.colors.semantic.warning,
        },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon
        name={showOnline ? 'wifi' : 'wifi-off'}
        size={16}
        color={theme.colors.text.inverse}
        style={{ marginRight: spacing[2] }}
      />
      <Text variant="caption" weight="bold" color={theme.colors.text.inverse}>
        {showOnline ? onlineMessage : offlineText}
      </Text>
    </Animated.View>
  );
};

// ============================================================================
// SyncStatus
// ============================================================================

export interface SyncStatusProps {
  pendingCount?: number;
  isSyncing?: boolean;
  lastSyncTime?: Date | null;
  showLabel?: boolean;
}

export const SyncStatus: React.FC<SyncStatusProps> = ({
  pendingCount = 0,
  isSyncing = false,
  lastSyncTime,
  showLabel = true,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const rotation = useSharedValue(0);
  const shouldAnimate = !reducedMotion && !screenReader;

  useEffect(() => {
    if (isSyncing && shouldAnimate) {
      rotation.value = withRepeat(withTiming(360, { duration: 1500, easing: Easing.linear }), -1);
    } else {
      rotation.value = withTiming(0, { duration: 300 });
    }
  }, [isSyncing, rotation, shouldAnimate]);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const getTimeAgo = useCallback((date: Date): string => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }, []);

  return (
    <View style={styles.syncContainer}>
      <Animated.View style={rotateStyle}>
        <Icon
          name="refresh-cw"
          size={16}
          color={
            isSyncing
              ? theme.colors.interactive.primary
              : pendingCount > 0
                ? theme.colors.semantic.warning
                : theme.colors.text.tertiary
          }
        />
      </Animated.View>

      {pendingCount > 0 && (
        <View style={[styles.syncBadge, { backgroundColor: theme.colors.semantic.warning }]}>
          <Text
            variant="caption"
            color={theme.colors.text.inverse}
            style={{ fontSize: typography.fontSize.xs }}
          >
            {pendingCount > 99 ? '99+' : pendingCount}
          </Text>
        </View>
      )}

      {showLabel && lastSyncTime && (
        <Text
          variant="caption"
          color={theme.colors.text.tertiary}
          style={{ marginLeft: spacing[1.5] }}
        >
          {isSyncing ? 'Syncing...' : getTimeAgo(lastSyncTime)}
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// PendingBadge
// ============================================================================

export interface PendingBadgeProps {
  count: number;
  size?: 'sm' | 'md';
}

export const PendingBadge: React.FC<PendingBadgeProps> = ({ count, size = 'sm' }) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const pulse = useSharedValue(1);
  const shouldAnimate = !reducedMotion && !screenReader;

  useEffect(() => {
    if (count > 0 && shouldAnimate) {
      pulse.value = withRepeat(
        withSequence(withTiming(1.15, { duration: 800 }), withTiming(1, { duration: 800 })),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1);
    }
  }, [count, pulse, shouldAnimate]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (count <= 0) return null;

  const badgeSize = size === 'sm' ? 18 : 24;

  return (
    <Animated.View
      style={[
        pulseStyle,
        {
          minWidth: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: theme.colors.semantic.warning,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: spacing[1],
          borderWidth: 1.5,
          borderColor: theme.colors.surface.primary,
          borderStyle: 'dashed',
        },
      ]}
    >
      <Text
        variant="caption"
        color={theme.colors.text.inverse}
        style={{ fontSize: size === 'sm' ? 10 : 12, fontWeight: '700' }}
      >
        {count > 99 ? '99+' : count}
      </Text>
    </Animated.View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  minimalBanner: {
    height: 3,
    width: '100%',
  },
  floatingBanner: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 1000,
  },
  bannerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  syncContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -6,
    marginTop: -8,
    paddingHorizontal: 3,
  },
});

export default {
  OfflineBanner,
  SyncStatus,
  PendingBadge,
  useOfflineStatus,
  useSyncStatus,
};
