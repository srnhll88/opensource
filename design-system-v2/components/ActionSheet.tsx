/**
 * Design System V2 - ActionSheet
 *
 * Stable bottom action sheet owner. This implementation intentionally avoids
 * BottomSheet/Reanimated so action menus stay reliable on Android overlays.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';

import { Badge } from './Badge';
import { Button } from './Button';
import { Divider } from './Divider';
import { Icon, FeatherIconName } from './Icon';
import { Input } from './Input';
import { Text } from './Text';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useTheme } from '../theme';
import { borderRadius, spacing } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';
import {
  getOverlayBackdropColor,
  overlayModalProps,
  overlayScrollProps,
  overlayZIndex,
} from './overlayBehavior';

const EMPTY_OPTIONS: ActionSheetOption[] = [];
const EMPTY_SECTIONS: ActionSheetSection[] = [];
const EMPTY_INDICES: number[] = [];

export type ActionSheetSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ActionSheetVariant =
  | 'default'
  | 'filled'
  | 'outlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';

export interface ActionSheetOption {
  label: string;
  description?: string;
  icon?: FeatherIconName;
  iconPosition?: 'left' | 'right';
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
  badge?: string | number;
  badgeVariant?: 'default' | 'error' | 'warning' | 'success' | 'info';
  render?: () => React.ReactNode;
  testID?: string;
}

export interface ActionSheetSection {
  title?: string;
  options: ActionSheetOption[];
}

export interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  size?: ResponsiveValue<ActionSheetSize>;
  density?: 'default' | 'compact';
  variant?: ActionSheetVariant;
  title?: string;
  description?: string;
  options?: ActionSheetOption[];
  sections?: ActionSheetSection[];
  searchSections?: ActionSheetSection[];
  showCancel?: boolean;
  cancelLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  multiSelect?: boolean;
  selectedIndices?: number[];
  onSelectionChange?: (indices: number[]) => void;
  confirmDestructive?: boolean;
  confirmMessage?: string;
  haptic?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean;
  errorMessage?: string;
  renderHeader?: () => React.ReactNode;
  renderFooter?: () => React.ReactNode;
  testID?: string;
}

const SIZE_HEIGHT: Record<ActionSheetSize, number> = {
  xs: 0.36,
  sm: 0.46,
  md: 0.6,
  lg: 0.74,
  xl: 0.86,
};

const getGlobalIndex = (
  sections: ActionSheetSection[],
  sectionIndex: number,
  optionIndex: number
) => {
  let index = optionIndex;
  for (let i = 0; i < sectionIndex; i += 1) {
    index += sections[i]?.options.length ?? 0;
  }
  return index;
};

export const ActionSheet = React.memo<ActionSheetProps>(
  ({
    visible,
    onClose,
    size = 'md',
    density = 'default',
    variant = 'default',
    title = 'Action sheet',
    description,
    options = EMPTY_OPTIONS,
    sections = EMPTY_SECTIONS,
    searchSections = EMPTY_SECTIONS,
    showCancel = true,
    cancelLabel = 'Cancel',
    searchable = false,
    searchPlaceholder = 'Search actions',
    multiSelect = false,
    selectedIndices = EMPTY_INDICES,
    onSelectionChange,
    confirmDestructive = false,
    confirmMessage = 'Confirm this action?',
    haptic = true,
    loading = false,
    skeleton = false,
    error = false,
    errorMessage = 'Unable to load actions',
    renderHeader,
    renderFooter,
    testID,
  }) => {
    const { theme } = useTheme();
    const { height, width } = useWindowDimensions();
    const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
    const { light: triggerLight, warning: triggerWarning } = useHaptic();
    const [searchQuery, setSearchQuery] = useState('');
    const [selection, setSelection] = useState<number[]>(selectedIndices);
    const [confirmingOption, setConfirmingOption] = useState<ActionSheetOption | null>(null);

    useEffect(() => {
      if (visible) {
        setSelection(selectedIndices);
        setConfirmingOption(null);
      } else {
        setSearchQuery('');
      }
    }, [selectedIndices, visible]);

    const resolvedSize = resolveResponsiveValue(size, width) ?? 'md';
    const maxHeight = Math.round(height * (SIZE_HEIGHT[resolvedSize] ?? SIZE_HEIGHT.md));

    const normalizedSections = useMemo<ActionSheetSection[]>(() => {
      const source = sections.length > 0 ? sections : [{ options }];
      if (!searchQuery.trim()) return source;

      const query = searchQuery.trim().toLowerCase();
      const searchableSource = searchSections.length > 0 ? searchSections : source;

      return searchableSource
        .map((section) => ({
          ...section,
          options: section.options.filter((option) => option.label.toLowerCase().includes(query)),
        }))
        .filter((section) => section.options.length > 0);
    }, [options, searchQuery, searchSections, sections]);

    const close = useCallback(() => {
      setConfirmingOption(null);
      onClose();
    }, [onClose]);

    const handleOptionPress = useCallback(
      (option: ActionSheetOption, globalIndex: number) => {
        if (option.disabled || loading || skeleton) return;
        if (haptic) {
          option.destructive ? triggerWarning() : triggerLight();
        }

        if (multiSelect) {
          const nextSelection = selection.includes(globalIndex)
            ? selection.filter((index) => index !== globalIndex)
            : [...selection, globalIndex];
          setSelection(nextSelection);
          onSelectionChange?.(nextSelection);
          return;
        }

        if (confirmDestructive && option.destructive) {
          setConfirmingOption(option);
          return;
        }

        close();
        setTimeout(option.onPress, 140);
      },
      [
        close,
        confirmDestructive,
        haptic,
        loading,
        multiSelect,
        onSelectionChange,
        selection,
        skeleton,
        triggerLight,
        triggerWarning,
      ]
    );

    const confirmAction = useCallback(() => {
      const option = confirmingOption;
      if (!option) return;
      setConfirmingOption(null);
      close();
      setTimeout(option.onPress, 140);
    }, [close, confirmingOption]);

    const surfaceBackground =
      variant === 'glass' && !reduceTransparency
        ? withOpacity(theme.colors.surface.elevated, 0.92)
        : theme.colors.surface.elevated;
    const optionBackground = withOpacity(
      theme.colors.surface.primary,
      variant === 'minimal' ? 0 : 0.72
    );

    const renderOption = (
      option: ActionSheetOption,
      sectionIndex: number,
      optionIndex: number,
      isLast: boolean
    ) => {
      const globalIndex = getGlobalIndex(normalizedSections, sectionIndex, optionIndex);
      const selected = selection.includes(globalIndex);
      const color = option.destructive
        ? theme.colors.semantic.error
        : selected
          ? theme.colors.interactive.primary
          : theme.colors.text.primary;
      const icon = option.icon ?? (option.destructive ? 'trash-2' : selected ? 'check' : 'circle');

      if (option.render) {
        return (
          <View key={`${option.label}-${globalIndex}`}>
            {option.render()}
            {!isLast && <Divider />}
          </View>
        );
      }

      return (
        <View key={`${option.label}-${globalIndex}`}>
          <Pressable
            testID={option.testID}
            style={({ pressed }) => [
              density === 'compact' ? styles.optionCompact : styles.option,
              {
                backgroundColor: option.destructive
                  ? withOpacity(theme.colors.semantic.error, 0.1)
                  : selected
                    ? withOpacity(theme.colors.interactive.primary, 0.14)
                    : optionBackground,
                opacity: option.disabled ? 0.45 : pressed ? 0.82 : 1,
              },
            ]}
            onPress={() => handleOptionPress(option, globalIndex)}
            accessibilityRole="button"
            accessibilityState={{ disabled: option.disabled, selected }}
            accessibilityLabel={option.label}
          >
            <Icon name={icon} size="md" color={color} />
            <View style={styles.optionCopy}>
              <Text variant="bodyBold" color={color} numberOfLines={2}>
                {option.label}
              </Text>
              {option.description ? (
                <Text
                  variant="caption"
                  color={theme.colors.text.secondary}
                  style={styles.optionDescription}
                  numberOfLines={1}
                >
                  {option.description}
                </Text>
              ) : null}
            </View>
            {option.badge !== undefined && (
              <Badge label={String(option.badge)} variant={option.badgeVariant ?? 'default'} />
            )}
            {multiSelect && selected && (
              <Icon name="check" size="sm" color={theme.colors.interactive.primary} />
            )}
          </Pressable>
          {!isLast && <View style={{ height: spacing[2] }} />}
        </View>
      );
    };

    return (
      <RNModal
        {...overlayModalProps}
        visible={visible}
        animationType={screenReader ? 'none' : 'fade'}
        onRequestClose={close}
      >
        <View style={[styles.portal, { zIndex: overlayZIndex.modal }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close action sheet"
            style={[
              styles.backdrop,
              {
                backgroundColor: getOverlayBackdropColor(
                  theme.colors.background.overlay,
                  reduceTransparency ? 1 : 0.86
                ),
              },
            ]}
            onPress={close}
          />
          <KeyboardAvoidingView
            pointerEvents="box-none"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoiding}
          >
            <SafeAreaView pointerEvents="box-none" style={styles.safeArea}>
              <View
                testID={testID}
                style={[
                  styles.sheet,
                  {
                    maxHeight,
                    backgroundColor: surfaceBackground,
                    borderColor: theme.colors.border.primary,
                  },
                ]}
              >
                <View style={density === 'compact' ? styles.handleCompact : styles.handle} />
                <View style={density === 'compact' ? styles.headerCompact : styles.header}>
                  <View style={styles.headerCopy}>
                    <Text variant="h5" color={theme.colors.text.primary}>
                      {title}
                    </Text>
                    {description && (
                      <Text
                        variant="bodySmall"
                        color={theme.colors.text.secondary}
                        style={styles.description}
                      >
                        {description}
                      </Text>
                    )}
                  </View>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon="x"
                    onPress={close}
                    accessibilityRole="button"
                    accessibilityLabel="Close action sheet"
                  />
                </View>

                {renderHeader?.()}

                {searchable && !loading && !skeleton && !error && (
                  <View style={density === 'compact' ? styles.searchCompact : styles.search}>
                    <Input
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder={searchPlaceholder}
                      leftIcon="search"
                      clearable
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                )}

                {confirmingOption ? (
                  <View style={[styles.confirmPanel, { borderColor: theme.colors.semantic.error }]}>
                    <Icon name="alert-triangle" size="lg" color={theme.colors.semantic.error} />
                    <View style={styles.confirmCopy}>
                      <Text variant="bodyBold" color={theme.colors.text.primary}>
                        {confirmMessage}
                      </Text>
                      <Text variant="bodySmall" color={theme.colors.text.secondary}>
                        {confirmingOption.label}
                      </Text>
                    </View>
                    <View style={styles.confirmActions}>
                      <Button
                        title="Cancel"
                        variant="outline"
                        onPress={() => setConfirmingOption(null)}
                        accessibilityRole="button"
                      />
                      <Button
                        title="Confirm"
                        variant="danger"
                        onPress={confirmAction}
                        accessibilityRole="button"
                      />
                    </View>
                  </View>
                ) : (
                  <ScrollView
                    {...overlayScrollProps}
                    keyboardShouldPersistTaps="handled"
                    style={styles.scroll}
                    contentContainerStyle={
                      density === 'compact' ? styles.scrollContentCompact : styles.scrollContent
                    }
                  >
                    {loading || skeleton ? (
                      <View style={styles.stateBlock}>
                        <Icon name="loader" size="lg" color={theme.colors.text.secondary} />
                        <Text variant="body" color={theme.colors.text.secondary}>
                          Loading actions
                        </Text>
                      </View>
                    ) : error ? (
                      <View style={styles.stateBlock}>
                        <Icon name="alert-circle" size="lg" color={theme.colors.semantic.error} />
                        <Text variant="body" color={theme.colors.semantic.error}>
                          {errorMessage}
                        </Text>
                      </View>
                    ) : normalizedSections.length === 0 ? (
                      <View style={styles.stateBlock}>
                        <Icon name="search" size="lg" color={theme.colors.text.secondary} />
                        <Text variant="body" color={theme.colors.text.secondary}>
                          No actions found
                        </Text>
                      </View>
                    ) : (
                      normalizedSections.map((section, sectionIndex) => (
                        <View
                          key={section.title ?? `section-${sectionIndex}`}
                          style={density === 'compact' ? styles.sectionCompact : styles.section}
                        >
                          {section.title && (
                            <Text
                              variant="label"
                              color={theme.colors.text.secondary}
                              style={styles.sectionTitle}
                            >
                              {section.title}
                            </Text>
                          )}
                          {section.options.map((option, optionIndex) =>
                            renderOption(
                              option,
                              sectionIndex,
                              optionIndex,
                              optionIndex === section.options.length - 1
                            )
                          )}
                        </View>
                      ))
                    )}
                    {renderFooter?.()}
                    {showCancel && (
                      <Button
                        title={cancelLabel}
                        variant="outline"
                        fullWidth
                        onPress={close}
                        accessibilityRole="button"
                        style={styles.cancelButton}
                      />
                    )}
                  </ScrollView>
                )}
              </View>
            </SafeAreaView>
          </KeyboardAvoidingView>
        </View>
      </RNModal>
    );
  }
);

ActionSheet.displayName = 'ActionSheet';

const styles = StyleSheet.create({
  portal: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  keyboardAvoiding: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  safeArea: {
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: spacing[12],
    height: spacing[1],
    borderRadius: borderRadius.full,
    marginTop: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  handleCompact: {
    alignSelf: 'center',
    width: spacing[10],
    height: spacing[0.5],
    borderRadius: borderRadius.full,
    marginTop: spacing[1.5],
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  headerCompact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[1.5],
  },
  headerCopy: {
    flex: 1,
  },
  description: {
    marginTop: spacing[1],
  },
  search: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
  },
  searchCompact: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[1.5],
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: spacing[3],
    paddingTop: 0,
    paddingBottom: spacing[4],
  },
  scrollContentCompact: {
    paddingHorizontal: spacing[3],
    paddingTop: 0,
    paddingBottom: spacing[3],
  },
  section: {
    marginBottom: spacing[3],
  },
  sectionCompact: {
    marginBottom: spacing[2],
  },
  sectionTitle: {
    marginBottom: spacing[1.5],
  },
  option: {
    minHeight: spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2.5],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2.5],
    borderRadius: borderRadius.lg,
  },
  optionCompact: {
    minHeight: spacing[10],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.md,
  },
  optionCopy: {
    flex: 1,
    minWidth: 0,
  },
  optionDescription: {
    marginTop: spacing[0.5],
  },
  stateBlock: {
    minHeight: spacing[24],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  cancelButton: {
    marginTop: spacing[1],
  },
  confirmPanel: {
    margin: spacing[4],
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    flexWrap: 'wrap',
  },
  confirmCopy: {
    flex: 1,
    minWidth: spacing[40],
  },
  confirmActions: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing[2],
    justifyContent: 'flex-end',
  },
});

export const FilledActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="filled" {...props} />
));
FilledActionSheet.displayName = 'FilledActionSheet';

export const OutlinedActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="outlined" {...props} />
));
OutlinedActionSheet.displayName = 'OutlinedActionSheet';

export const MinimalActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="minimal" {...props} />
));
MinimalActionSheet.displayName = 'MinimalActionSheet';

export const GlassActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="glass" {...props} />
));
GlassActionSheet.displayName = 'GlassActionSheet';

export const GradientActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="gradient" {...props} />
));
GradientActionSheet.displayName = 'GradientActionSheet';

export const GlowActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="glow" {...props} />
));
GlowActionSheet.displayName = 'GlowActionSheet';

export const NeonActionSheet = React.memo<Omit<ActionSheetProps, 'variant'>>((props) => (
  <ActionSheet variant="neon" {...props} />
));
NeonActionSheet.displayName = 'NeonActionSheet';

export const SearchableActionSheet = React.memo<Omit<ActionSheetProps, 'searchable'>>((props) => (
  <ActionSheet searchable {...props} />
));
SearchableActionSheet.displayName = 'SearchableActionSheet';

export const MultiSelectActionSheet = React.memo<Omit<ActionSheetProps, 'multiSelect'>>((props) => (
  <ActionSheet multiSelect {...props} />
));
MultiSelectActionSheet.displayName = 'MultiSelectActionSheet';

export const DestructiveActionSheet = React.memo<Omit<ActionSheetProps, 'confirmDestructive'>>(
  (props) => <ActionSheet confirmDestructive {...props} />
);
DestructiveActionSheet.displayName = 'DestructiveActionSheet';

export default ActionSheet;
