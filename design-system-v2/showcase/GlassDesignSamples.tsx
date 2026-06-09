import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Box } from '../components/Box';
import { BlurView } from '../components/BlurView';
import { Icon, type IconName } from '../components/Icon';
import { ProgressBar } from '../components/ProgressBar';
import { HStack, VStack } from '../components/Stack';
import { Text } from '../components/Text';
import { useTheme } from '../theme';
import { borderRadius, borderWidth, controlSizes, iconSize, spacing } from '../tokens';
import {
  LIQUID_GLASS_BOTTOM_TAB_TOKENS,
  resolveLiquidGlassBottomTabColors,
  type LiquidGlassBottomTabColorTokens,
} from '../components/navigation/liquidGlassBottomTab.tokens';
import { withOpacity } from '../utils/colorUtils';

type LiquidTone = 'active' | 'neutral' | 'success' | 'warning' | 'danger' | 'info';

type SampleItem = {
  label: string;
  detail?: string;
  value?: string;
  icon: IconName;
  tone?: LiquidTone;
};

const DOCK_TABS: ReadonlyArray<SampleItem> = [
  { label: 'Today', icon: 'sun', tone: 'active' },
  { label: 'Spaces', icon: 'layout', tone: 'neutral' },
  { label: 'Create', icon: 'plus-circle', tone: 'neutral' },
  { label: 'Insights', icon: 'bar-chart-2', tone: 'neutral' },
  { label: 'Me', icon: 'user', tone: 'neutral' },
];

const ACTIONS: ReadonlyArray<SampleItem> = [
  { label: 'Capture', detail: 'Quick note', icon: 'plus-circle', tone: 'active' },
  { label: 'Review', detail: 'Daily stats', icon: 'bar-chart-2', tone: 'neutral' },
  { label: 'Focus', detail: 'Start timer', icon: 'clock', tone: 'neutral' },
];

const SPACES: ReadonlyArray<SampleItem> = [
  { label: 'Inbox', value: '12', icon: 'inbox', tone: 'info' },
  { label: 'Tasks', value: '5', icon: 'check-square', tone: 'success' },
  { label: 'Projects', value: '3', icon: 'folder', tone: 'active' },
  { label: 'Archive', value: 'Done', icon: 'archive', tone: 'neutral' },
];

const ROWS: ReadonlyArray<SampleItem> = [
  {
    label: 'Finish design system integration',
    detail: 'Tasks',
    value: 'Urgent',
    icon: 'check-square',
    tone: 'success',
  },
  {
    label: 'Review pull request feedbacks',
    detail: 'Projects',
    value: '2h',
    icon: 'git-pull-request',
    tone: 'info',
  },
  {
    label: 'Update localization files',
    detail: 'System',
    value: 'TR/EN',
    icon: 'globe',
    tone: 'warning',
  },
];

function resolveToneColor(
  colors: LiquidGlassBottomTabColorTokens,
  theme: ReturnType<typeof useTheme>['theme'],
  tone: LiquidTone = 'neutral'
) {
  switch (tone) {
    case 'active':
      return colors.activeTint;
    case 'success':
      return theme.colors.semantic.success;
    case 'warning':
      return theme.colors.semantic.warning;
    case 'danger':
      return theme.colors.semantic.error;
    case 'info':
      return theme.colors.semantic.info;
    case 'neutral':
    default:
      return colors.inactiveTint;
  }
}

function useLiquidColors() {
  const { theme } = useTheme();
  return {
    theme,
    colors: resolveLiquidGlassBottomTabColors(theme, false),
  };
}

function LiquidDockSurface({
  children,
  radius = LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock,
  padded = true,
  style,
  contentStyle,
  testID,
}: {
  children: React.ReactNode;
  radius?: number;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { theme, colors } = useLiquidColors();

  return (
    <View style={[styles.shadowShell, { shadowColor: colors.shadowColor }, style]}>
      <BlurView
        customIntensity={
          theme.isDark
            ? LIQUID_GLASS_BOTTOM_TAB_TOKENS.blur.androidIntensity
            : LIQUID_GLASS_BOTTOM_TAB_TOKENS.blur.iosIntensity
        }
        tint={theme.isDark ? 'dark' : 'light'}
        borderRadius={radius}
        overlayColor={theme.colors.surface.elevated}
        overlayOpacity={0.08}
        style={[
          styles.dockClip,
          {
            borderColor: colors.dockBorder,
            backgroundColor: colors.dockFallbackSurface,
            borderRadius: radius,
          },
        ]}
        testID={testID}
      >
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.dockSurface }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={colors.dockGradient}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={colors.reflection}
          start={{ x: 0.18, y: 0 }}
          end={{ x: 0.82, y: 1 }}
          style={[styles.reflection, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
        />
        <View
          pointerEvents="none"
          style={[styles.topGlint, { backgroundColor: colors.dockTopHighlight }]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.bottomShade,
            {
              backgroundColor: colors.dockBottomShade,
              borderBottomLeftRadius: radius,
              borderBottomRightRadius: radius,
            },
          ]}
        />
        <View style={[padded && styles.dockContent, contentStyle]}>{children}</View>
      </BlurView>
    </View>
  );
}

function ActiveCapsule({
  children,
  style,
  contentStyle,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useLiquidColors();
  const radius = LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator;

  return (
    <View
      style={[
        styles.indicator,
        {
          borderColor: colors.indicatorBorder,
          backgroundColor: colors.indicatorSurface,
          borderRadius: radius,
          shadowColor: colors.shadowColor,
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={colors.indicatorGradient}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[colors.indicatorHighlight, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.indicatorHighlight}
      />
      <View
        pointerEvents="none"
        style={[
          styles.indicatorShade,
          {
            backgroundColor: colors.indicatorShade,
            borderBottomLeftRadius: radius,
            borderBottomRightRadius: radius,
          },
        ]}
      />
      <View style={[styles.indicatorContent, contentStyle]}>{children}</View>
    </View>
  );
}

function DockTab({ item, active = false }: { item: SampleItem; active?: boolean }) {
  const { theme, colors } = useLiquidColors();
  const color = active
    ? colors.activeTint
    : withOpacity(colors.inactiveTint, theme.isDark ? 0.82 : 0.72);

  const content = (
    <VStack spacing={0} align="center" justify="center" style={styles.tabContent}>
      <Icon name={item.icon} size={iconSize.lg} color={color} />
      <Text variant="tiny" weight="bold" color={color} numberOfLines={1}>
        {item.label}
      </Text>
    </VStack>
  );

  return active ? (
    <ActiveCapsule style={styles.tabCapsule}>{content}</ActiveCapsule>
  ) : (
    <View style={styles.tabSlot}>{content}</View>
  );
}

function SectionLabel({ title }: { title: string }) {
  const { theme } = useTheme();

  return (
    <Text variant="caption" weight="bold" color={theme.colors.text.secondary}>
      {title}
    </Text>
  );
}

function DockHeader() {
  const { theme, colors } = useLiquidColors();

  return (
    <LiquidDockSurface testID="qa.design-system.glass.tabs.header">
      <HStack spacing={3} align="center">
        <ActiveCapsule style={styles.headerIconCapsule}>
          <Icon name="layers" size={24} color={colors.activeTint} />
        </ActiveCapsule>
        <VStack spacing={0} style={styles.flex1}>
          <Text variant="body" weight="bold">
            Liquid dock language
          </Text>
          <Text variant="caption" color={theme.colors.text.secondary} numberOfLines={1}>
            Same shell, glint, shade, and active capsule as bottom tabs.
          </Text>
        </VStack>
        <Icon name="search" size={24} color={colors.inactiveTint} />
        <Icon name="settings" size={24} color={colors.inactiveTint} />
      </HStack>
    </LiquidDockSurface>
  );
}

function SearchDock() {
  const { theme, colors } = useLiquidColors();

  return (
    <LiquidDockSurface radius={borderRadius.full} testID="qa.design-system.glass.tabs.search">
      <HStack spacing={3} align="center">
        <Icon name="search" size={24} color={colors.inactiveTint} />
        <Text variant="bodySmall" color={theme.colors.text.secondary} style={styles.flex1}>
          Search every feature...
        </Text>
        <ActiveCapsule style={styles.keyCapsule}>
          <Text variant="caption" weight="bold" color={colors.activeTint}>
            Ctrl K
          </Text>
        </ActiveCapsule>
      </HStack>
    </LiquidDockSurface>
  );
}

function ActionDock() {
  const { colors } = useLiquidColors();

  return (
    <LiquidDockSurface testID="qa.design-system.glass.tabs.actions">
      <HStack spacing={1} align="center" justify="space-between">
        {ACTIONS.map((item, index) => (
          <ActiveCapsule
            key={item.label}
            style={[styles.actionCapsule, index === 0 && styles.actionCapsulePrimary]}
          >
            <HStack spacing={2} align="center" justify="center">
              <Icon
                name={item.icon}
                size={20}
                color={index === 0 ? colors.activeTint : colors.inactiveTint}
              />
              <Text
                variant="caption"
                weight="bold"
                color={index === 0 ? colors.activeTint : colors.inactiveTint}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </HStack>
          </ActiveCapsule>
        ))}
      </HStack>
    </LiquidDockSurface>
  );
}

function SegmentedDock() {
  const { colors } = useLiquidColors();
  const items = ['Now', 'Week', 'Month'];

  return (
    <LiquidDockSurface radius={borderRadius.full} testID="qa.design-system.glass.tabs.segmented">
      <HStack spacing={1} align="center">
        {items.map((item, index) =>
          index === 0 ? (
            <ActiveCapsule key={item} style={styles.segmentCapsule}>
              <Text variant="caption" weight="bold" color={colors.activeTint}>
                {item}
              </Text>
            </ActiveCapsule>
          ) : (
            <View key={item} style={styles.segmentSlot}>
              <Text variant="caption" weight="bold" color={colors.inactiveTint}>
                {item}
              </Text>
            </View>
          )
        )}
      </HStack>
    </LiquidDockSurface>
  );
}

function SpaceDockRow({ item }: { item: SampleItem }) {
  const { theme, colors } = useLiquidColors();
  const toneColor = resolveToneColor(colors, theme, item.tone);

  return (
    <LiquidDockSurface
      radius={borderRadius.xl}
      testID={`qa.design-system.glass.tabs.row.${item.label}`}
    >
      <HStack spacing={3} align="center">
        <ActiveCapsule style={styles.rowIconCapsule}>
          <Icon name={item.icon} size={23} color={toneColor} />
        </ActiveCapsule>
        <VStack spacing={0} style={styles.flex1}>
          <Text variant="bodySmall" weight="bold">
            {item.label}
          </Text>
          <Text variant="caption" color={theme.colors.text.secondary}>
            {item.detail ?? 'Dock matched row'}
          </Text>
        </VStack>
        {item.value ? (
          <Text variant="bodySmall" weight="bold" color={colors.inactiveTint}>
            {item.value}
          </Text>
        ) : null}
        <Icon name="chevron-right" size={20} color={colors.inactiveTint} />
      </HStack>
    </LiquidDockSurface>
  );
}

function StatusDockCard({ item }: { item: SampleItem }) {
  const { theme, colors } = useLiquidColors();
  const toneColor = resolveToneColor(colors, theme, item.tone);

  return (
    <LiquidDockSurface radius={borderRadius.xl} style={styles.statusCard}>
      <VStack spacing={3}>
        <HStack spacing={2} align="center">
          <ActiveCapsule style={styles.rowIconCapsule}>
            <Icon name={item.icon} size={23} color={toneColor} />
          </ActiveCapsule>
          {item.value ? (
            <ActiveCapsule style={styles.smallValueCapsule}>
              <Text variant="caption" weight="bold" color={toneColor}>
                {item.value}
              </Text>
            </ActiveCapsule>
          ) : null}
        </HStack>
        <VStack spacing={0}>
          <Text variant="bodySmall" weight="bold">
            {item.label}
          </Text>
          <Text variant="caption" color={theme.colors.text.secondary}>
            {item.detail}
          </Text>
        </VStack>
      </VStack>
    </LiquidDockSurface>
  );
}

function ProgressDock() {
  const { theme, colors } = useLiquidColors();

  return (
    <LiquidDockSurface radius={borderRadius.xl} testID="qa.design-system.glass.tabs.progress">
      <VStack spacing={3}>
        <HStack spacing={3} align="center">
          <ActiveCapsule style={styles.rowIconCapsule}>
            <Icon name="layers" size={24} color={theme.colors.semantic.success} />
          </ActiveCapsule>
          <VStack spacing={0} style={styles.flex1}>
            <Text variant="bodySmall" weight="bold">
              Smart Stack
            </Text>
            <Text variant="caption" color={theme.colors.text.secondary}>
              Adaptive suggestions
            </Text>
          </VStack>
          <ActiveCapsule style={styles.switchCapsule}>
            <View style={[styles.switchKnob, { backgroundColor: colors.activeTint }]} />
          </ActiveCapsule>
        </HStack>
        <ProgressBar progress={74} status="info" showLabel labelPosition="right" />
      </VStack>
    </LiquidDockSurface>
  );
}

function MiniDock() {
  return (
    <LiquidDockSurface
      radius={LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.dock}
      padded={false}
      contentStyle={styles.miniDockContent}
      testID="qa.design-system.glass.tabs.mini-dock"
    >
      <HStack spacing={0} align="center" justify="space-between">
        {DOCK_TABS.map((item, index) => (
          <DockTab key={item.label} item={item} active={index === 0} />
        ))}
      </HStack>
    </LiquidDockSurface>
  );
}

export function GlassDesignSamples() {
  const { theme } = useTheme();

  return (
    <Box
      p={3}
      borderRadius={borderRadius.xl}
      borderWidth={borderWidth.thin}
      borderColor={theme.colors.border.secondary}
      backgroundColor={theme.colors.background.primary}
      style={styles.stage}
    >
      <VStack spacing={4}>
        <SectionLabel title="BOTTOM TAB GLASS APPLIED TO COMPONENTS" />
        <DockHeader />
        <SearchDock />
        <ActionDock />
        <SegmentedDock />

        <SectionLabel title="ROWS AND PANELS" />
        <ProgressDock />
        <HStack spacing={2} wrap>
          {SPACES.map((item) => (
            <StatusDockCard key={item.label} item={item} />
          ))}
        </HStack>
        <VStack spacing={2}>
          {ROWS.map((item) => (
            <SpaceDockRow key={item.label} item={item} />
          ))}
        </VStack>

        <SectionLabel title="MINI DOCK PREVIEW" />
        <MiniDock />
      </VStack>
    </Box>
  );
}

export default GlassDesignSamples;

const styles = StyleSheet.create({
  actionCapsule: {
    flex: 1,
    minHeight: controlSizes.buttonHeight.md,
  },
  actionCapsulePrimary: {
    minWidth: spacing[24],
  },
  bottomShade: {
    bottom: 2,
    height: spacing[3],
    left: spacing[4],
    opacity: 0.35,
    position: 'absolute',
    right: spacing[4],
  },
  dockClip: {
    borderWidth: borderWidth.hairline,
    overflow: 'hidden',
  },
  dockContent: {
    padding: spacing[2],
  },
  flex1: {
    flex: 1,
  },
  headerIconCapsule: {
    height: spacing[12],
    width: spacing[12],
  },
  indicator: {
    borderWidth: borderWidth.hairline,
    elevation: 2,
    minHeight: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorHeight,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
  },
  indicatorContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  indicatorHighlight: {
    borderTopLeftRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
    borderTopRightRadius: LIQUID_GLASS_BOTTOM_TAB_TOKENS.radii.indicator,
    height: spacing[3],
    left: spacing[3],
    position: 'absolute',
    right: spacing[3],
    top: 1,
  },
  indicatorShade: {
    bottom: 3,
    height: spacing[2],
    left: spacing[3],
    opacity: 0.4,
    position: 'absolute',
    right: spacing[3],
  },
  keyCapsule: {
    minHeight: spacing[9],
    minWidth: spacing[14],
  },
  miniDockContent: {
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.dockHeight,
    paddingHorizontal: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.dockPaddingX,
    paddingVertical: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.dockPaddingY,
  },
  reflection: {
    height: spacing[4],
    left: spacing[6],
    opacity: 0.48,
    position: 'absolute',
    right: spacing[6],
    top: spacing[0.5],
  },
  rowIconCapsule: {
    height: spacing[11],
    width: spacing[11],
  },
  segmentCapsule: {
    flex: 1,
    minHeight: controlSizes.buttonHeight.sm,
  },
  segmentSlot: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: controlSizes.buttonHeight.sm,
  },
  shadowShell: {
    elevation: 12,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
  },
  smallValueCapsule: {
    minHeight: spacing[9],
    minWidth: spacing[14],
  },
  stage: {
    overflow: 'hidden',
  },
  statusCard: {
    flexBasis: spacing[40],
    flexGrow: 1,
    minWidth: spacing[32],
  },
  switchCapsule: {
    height: spacing[10],
    width: spacing[16],
  },
  switchKnob: {
    borderRadius: borderRadius.full,
    height: spacing[7],
    transform: [{ translateX: spacing[3] }],
    width: spacing[7],
  },
  tabCapsule: {
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorHeight,
    minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.indicatorMinWidth,
  },
  tabContent: {
    minHeight: 42,
    minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemMinWidth,
  },
  tabSlot: {
    alignItems: 'center',
    flex: 1,
    height: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemHeight,
    justifyContent: 'center',
    maxWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemMaxWidth,
    minWidth: LIQUID_GLASS_BOTTOM_TAB_TOKENS.layout.itemMinWidth,
  },
  topGlint: {
    height: 1.5,
    left: spacing[6],
    opacity: 0.75,
    position: 'absolute',
    right: spacing[6],
    top: 1,
  },
});
