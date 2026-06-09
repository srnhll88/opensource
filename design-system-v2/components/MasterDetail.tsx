/**
 * Design System V2 - MasterDetail Layout
 *
 * Adaptive multi-pane layout that shows side-by-side on tablets
 * and stacks on phones.
 *
 * Features:
 * - Responsive: dual-pane on tablet, single-pane on phone
 * - Animated panel transitions
 * - Configurable master width and breakpoint
 * - Divider between panels
 * - Detail placeholder for empty state
 *
 * @version 1.0.0
 * @updated 2026-02-09
 */

import React, { useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions, ViewStyle, Pressable } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInRight } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, touchTargets } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface MasterDetailProps {
  /** The list/master view content */
  masterContent: React.ReactNode;
  /** The detail view content (null to show placeholder on tablet) */
  detailContent: React.ReactNode | null;
  /** Master panel width on tablet (number=px, string=percentage) */
  masterWidth?: number | string;
  /** Width breakpoint to switch to dual-pane (default: 768) */
  breakpoint?: number;
  /** Show divider between panels */
  showDivider?: boolean;
  /** Minimum master panel width in px */
  masterMinWidth?: number;
  /** Placeholder shown when no detail selected on tablet */
  detailPlaceholder?: React.ReactNode;
  /** Whether to show detail on phone (controlled by parent) */
  showDetail?: boolean;
  /** Called when user wants to go back to master on phone */
  onBackToMaster?: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const MasterDetail: React.FC<MasterDetailProps> = ({
  masterContent,
  detailContent,
  masterWidth = '40%',
  breakpoint = 768,
  showDivider = true,
  masterMinWidth = 300,
  detailPlaceholder,
  showDetail = false,
  onBackToMaster,
}) => {
  const { theme } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  const isTablet = screenWidth >= breakpoint;

  // Calculate master width for tablet
  const masterWidthResolved = useMemo((): number => {
    if (typeof masterWidth === 'number') return Math.max(masterWidth, masterMinWidth);
    const percent = parseFloat(masterWidth) / 100;
    return Math.max(screenWidth * percent, masterMinWidth);
  }, [masterWidth, screenWidth, masterMinWidth]);

  // Default placeholder
  const placeholder = detailPlaceholder || (
    <View
      style={styles.placeholderContainer}
      accessibilityRole="summary"
      accessibilityLabel="No detail selected"
    >
      <Icon name="layout" size={48} color={theme.colors.text.disabled} />
      <Text variant="body" color={theme.colors.text.tertiary} style={{ marginTop: spacing[3] }}>
        Select an item to view details
      </Text>
    </View>
  );

  // ---- TABLET: Side-by-side layout ----
  if (isTablet) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
        {/* Master Panel */}
        <View
          style={[
            styles.masterPanel,
            {
              width: masterWidthResolved,
              backgroundColor: theme.colors.background.primary,
              borderRightWidth: showDivider ? 1 : 0,
              borderRightColor: theme.colors.border.primary,
            },
          ]}
        >
          {masterContent}
        </View>

        {/* Detail Panel */}
        <View
          style={[styles.detailPanel, { backgroundColor: theme.colors.background.secondary }]}
          accessibilityRole="summary"
          accessibilityLabel={detailContent ? 'Detail panel' : 'Detail placeholder'}
        >
          {detailContent ? (
            <Animated.View
              entering={shouldAnimateVisuals ? FadeIn.duration(200) : undefined}
              style={{ flex: 1 }}
            >
              {detailContent}
            </Animated.View>
          ) : (
            placeholder
          )}
        </View>
      </View>
    );
  }

  // ---- PHONE: Stacked layout ----
  if (showDetail && detailContent) {
    const handleBackPress = () => {
      if (!screenReader) {
        selection();
      }
      onBackToMaster?.();
    };

    return (
      <Animated.View
        entering={shouldAnimateVisuals ? SlideInRight.duration(250) : undefined}
        style={[styles.fullPanel, { backgroundColor: theme.colors.background.primary }]}
      >
        {onBackToMaster && (
          <Pressable
            onPress={handleBackPress}
            style={({ pressed }) => [
              styles.backButton,
              { borderBottomColor: theme.colors.border.secondary },
              pressed && { opacity: 0.82 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Back to list"
            accessibilityHint="Returns to the master list"
          >
            <Icon name="chevron-left" size={18} color={theme.colors.interactive.primary} />
            <Text variant="bodySmall" color={theme.colors.interactive.primary} weight="semibold">
              Back
            </Text>
          </Pressable>
        )}
        {detailContent}
      </Animated.View>
    );
  }

  return (
    <View style={[styles.fullPanel, { backgroundColor: theme.colors.background.primary }]}>
      {masterContent}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  masterPanel: {
    flex: 0,
  },
  detailPanel: {
    flex: 1,
  },
  fullPanel: {
    flex: 1,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  backButton: {
    minHeight: touchTargets.minimum,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});

export default MasterDetail;
