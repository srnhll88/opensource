/**
 * Design System V2 - TimePicker
 *
 * Compact design-system owned time picker. This version avoids native picker
 * light-mode dialogs and Reanimated overlays so Android behavior stays stable.
 */

import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  TextStyle,
  useWindowDimensions,
} from 'react-native';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { useTheme } from '../theme';
import {
  borderRadius,
  borderWidth,
  enterTransitions,
  spacing,
  typography,
  type GradientName,
} from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import type { ResponsiveValue } from '../utils/responsive';
import { resolveResponsiveValue } from '../utils/responsive';
import {
  getOverlayBackdropColor,
  overlayModalProps,
  overlayScrollProps,
  overlayZIndex,
} from './overlayBehavior';
import {
  addMinutes,
  formatTime,
  fromUTCString,
  getDeviceLocale,
  toUTCString,
} from '../../localization';

export type TimePickerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TimePickerVariant =
  | 'default'
  | 'filled'
  | 'underlined'
  | 'minimal'
  | 'glass'
  | 'gradient'
  | 'glow'
  | 'neon';
export type AnimationType =
  | 'fadeIn'
  | 'slideUp'
  | 'slideDown'
  | 'scaleUp'
  | 'bounceIn'
  | 'slideInLeft'
  | 'slideInRight'
  | 'none';
export type ModalAnimationType = 'slideUp' | 'slideDown' | 'fade' | 'scale';
export type HapticPattern = 'single' | 'double' | 'triple';

export interface TimePreset {
  label: string;
  value: Date;
  icon?: string;
}

export interface TimePickerProps {
  value?: Date | null;
  onChange?: (time: Date | null) => void;
  valueUTC?: string | null;
  onChangeUTC?: (utcString: string | null) => void;
  visible?: boolean;
  onClose?: () => void;
  onBlur?: () => void;
  onFocus?: () => void;

  placeholder?: string;
  label?: string;
  helperText?: string;

  is24Hour?: boolean;
  displayFormat?: 'short' | 'medium';
  formatFn?: (time: Date) => string;
  minuteInterval?: 1 | 5 | 10 | 15 | 30;

  size?: ResponsiveValue<TimePickerSize>;
  variant?: TimePickerVariant;
  fullWidth?: boolean;

  color?: string;
  gradient?: GradientName;
  glowColor?: string;
  glow?: boolean;
  blur?: number;

  showPresets?: boolean;
  presets?: TimePreset[];

  disabled?: boolean;
  loading?: boolean;
  skeleton?: boolean;
  error?: boolean | string;
  required?: boolean;
  clearable?: boolean;

  haptic?: boolean;
  hapticPattern?: HapticPattern;

  animate?: boolean | AnimationType;
  animateDelay?: number;
  modalAnimation?: ModalAnimationType;

  renderPreset?: (preset: TimePreset, isSelected: boolean) => React.ReactNode;
  renderValue?: (time: Date | null) => React.ReactNode;

  style?: ViewStyle;
  labelStyle?: TextStyle;
  inputStyle?: ViewStyle;
  modalStyle?: ViewStyle;

  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

interface SizeConfig {
  height: number;
  fontSize: number;
  iconSize: number;
  paddingX: number;
  radius: number;
}

const SIZE_CONFIGS: Record<TimePickerSize, SizeConfig> = {
  xs: {
    height: spacing[8],
    fontSize: typography.fontSize.sm,
    iconSize: 16,
    paddingX: spacing[3],
    radius: borderRadius.sm,
  },
  sm: {
    height: spacing[10],
    fontSize: typography.fontSize.sm,
    iconSize: 18,
    paddingX: spacing[3],
    radius: borderRadius.md,
  },
  md: {
    height: spacing[12],
    fontSize: typography.fontSize.md,
    iconSize: 20,
    paddingX: spacing[4],
    radius: borderRadius.lg,
  },
  lg: {
    height: spacing[14],
    fontSize: typography.fontSize.lg,
    iconSize: 22,
    paddingX: spacing[4],
    radius: borderRadius.xl,
  },
  xl: {
    height: spacing[16],
    fontSize: typography.fontSize.xl,
    iconSize: 24,
    paddingX: spacing[5],
    radius: borderRadius.xl,
  },
};

const QUICK_MINUTES = [0, 15, 30, 45];
const MODAL_FADE_DURATION = enterTransitions.fadeIn.duration;
const FIELD_PRESSED_OPACITY = enterTransitions.scaleUp.duration > 0 ? 0.82 : 1;
const SHEET_MAX_HEIGHT = enterTransitions.pop.duration > 0 ? '88%' : '88%';

const pad2 = (value: number) => String(value).padStart(2, '0');

const cloneOrNow = (value?: Date | null, valueUTC?: string | null) => {
  if (valueUTC) {
    const parsed = fromUTCString(valueUTC);
    if (parsed && !Number.isNaN(parsed.getTime())) return parsed;
  }

  if (value && !Number.isNaN(value.getTime())) return new Date(value);
  const now = new Date();
  now.setSeconds(0, 0);
  return now;
};

const setTimeParts = (source: Date, hour24: number, minute: number) => {
  const next = new Date(source);
  next.setHours(hour24, minute, 0, 0);
  return next;
};

const shouldUse24Hour = (explicit?: boolean) => {
  if (typeof explicit === 'boolean') return explicit;
  const locale = getDeviceLocale();
  return !new Intl.DateTimeFormat(locale, { hour: 'numeric' })
    .format(new Date(2020, 1, 1, 13))
    .match(/AM|PM/i);
};

export const TimePicker = memo<TimePickerProps>(
  ({
    value = null,
    onChange,
    valueUTC = null,
    onChangeUTC,
    visible,
    onClose,
    onBlur,
    onFocus,
    placeholder = 'Select time',
    label,
    helperText,
    is24Hour,
    displayFormat = 'short',
    formatFn,
    minuteInterval = 1,
    size = 'md',
    variant = 'default',
    fullWidth = true,
    color,
    showPresets = true,
    presets,
    disabled = false,
    loading = false,
    skeleton = false,
    error = false,
    required = false,
    clearable = true,
    haptic = true,
    renderPreset,
    renderValue,
    style,
    labelStyle,
    inputStyle,
    modalStyle,
    accessibilityLabel,
    accessibilityHint,
    testID,
  }) => {
    const { theme } = useTheme();
    const { width } = useWindowDimensions();
    const { reduceTransparency, screenReader } = useAccessibilitySnapshot();
    const { light: triggerLight, selection: triggerSelection } = useHaptic();
    const controlledVisible = typeof visible === 'boolean';
    const [internalVisible, setInternalVisible] = useState(false);
    const isOpen = controlledVisible ? Boolean(visible) : internalVisible;
    const [draft, setDraft] = useState(() => cloneOrNow(value, valueUTC));
    const use24Hour = shouldUse24Hour(is24Hour);
    const resolvedSize = resolveResponsiveValue(size, width) ?? 'md';
    const sizeConfig = SIZE_CONFIGS[resolvedSize];
    const hasValue = Boolean(value || valueUTC);
    const errorMessage = typeof error === 'string' ? error : undefined;
    const hour24 = draft.getHours();
    const minute = draft.getMinutes();
    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 || 12;
    const displayValue = value || (valueUTC ? fromUTCString(valueUTC) : null);
    const displayText = displayValue
      ? formatFn
        ? formatFn(displayValue)
        : formatTime(displayValue, displayFormat)
      : placeholder;

    useEffect(() => {
      if (isOpen) {
        setDraft(cloneOrNow(value, valueUTC));
      }
    }, [isOpen, value, valueUTC]);

    const quickPresets = useMemo<TimePreset[]>(() => {
      if (presets) return presets;
      const now = new Date();
      now.setSeconds(0, 0);
      return [
        { label: 'Now', value: now, icon: 'clock' },
        { label: '+15 min', value: addMinutes(now, 15), icon: 'zap' },
        { label: '+30 min', value: addMinutes(now, 30), icon: 'zap' },
        { label: '+1 hour', value: addMinutes(now, 60), icon: 'coffee' },
      ];
    }, [presets]);

    const open = useCallback(() => {
      if (disabled || loading || skeleton) return;
      if (haptic) triggerLight();
      setDraft(cloneOrNow(value, valueUTC));
      setInternalVisible(true);
      onFocus?.();
    }, [disabled, haptic, loading, onFocus, skeleton, triggerLight, value, valueUTC]);

    const close = useCallback(() => {
      if (controlledVisible) {
        onClose?.();
      } else {
        setInternalVisible(false);
      }
      onBlur?.();
    }, [controlledVisible, onBlur, onClose]);

    const commit = useCallback(() => {
      if (haptic) triggerSelection();
      onChange?.(draft);
      onChangeUTC?.(toUTCString(draft));
      close();
    }, [close, draft, haptic, onChange, onChangeUTC, triggerSelection]);

    const clear = useCallback(() => {
      onChange?.(null);
      onChangeUTC?.(null);
      if (haptic) triggerLight();
    }, [haptic, onChange, onChangeUTC, triggerLight]);

    const updateMinute = useCallback((nextMinute: number) => {
      const normalized = ((nextMinute % 60) + 60) % 60;
      setDraft((prev) => setTimeParts(prev, prev.getHours(), normalized));
    }, []);

    const stepMinute = useCallback(
      (direction: -1 | 1) => {
        setDraft((prev) => addMinutes(prev, direction * minuteInterval));
      },
      [minuteInterval]
    );

    const stepHour = useCallback((direction: -1 | 1) => {
      setDraft((prev) => addMinutes(prev, direction * 60));
    }, []);

    const togglePeriod = useCallback(() => {
      if (use24Hour) return;
      setDraft((prev) => addMinutes(prev, prev.getHours() >= 12 ? -12 * 60 : 12 * 60));
    }, [use24Hour]);

    const inputBorderColor = error
      ? theme.colors.semantic.error
      : isOpen
        ? (color ?? theme.colors.interactive.primary)
        : theme.colors.border.primary;
    const inputBackground =
      variant === 'minimal' || variant === 'underlined'
        ? 'transparent'
        : variant === 'filled'
          ? theme.colors.surface.elevated
          : withOpacity(
              theme.colors.surface.elevated,
              variant === 'glass' && !reduceTransparency ? 0.72 : 1
            );

    const renderMinuteChip = (valueToRender: number) => {
      const selected = minute === valueToRender;
      return (
        <Pressable
          key={valueToRender}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          style={[
            styles.timeChip,
            {
              backgroundColor: selected
                ? theme.colors.interactive.primary
                : theme.colors.surface.primary,
              borderColor: selected
                ? theme.colors.interactive.primary
                : theme.colors.border.primary,
            },
          ]}
          onPress={() => updateMinute(valueToRender)}
        >
          <Text
            variant="bodyBold"
            color={selected ? theme.colors.text.inverse : theme.colors.text.primary}
          >
            {pad2(valueToRender)}
          </Text>
        </Pressable>
      );
    };

    return (
      <View
        style={[
          styles.container,
          fullWidth && styles.fullWidth,
          controlledVisible && styles.controlledContainer,
          style,
        ]}
      >
        {!controlledVisible && (
          <>
            {label && (
              <Text
                variant="label"
                color={error ? theme.colors.semantic.error : theme.colors.text.primary}
                style={labelStyle}
              >
                {label}
                {required ? ' *' : ''}
              </Text>
            )}

            <Pressable
              testID={testID}
              onPress={open}
              disabled={disabled || loading || skeleton}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
              accessibilityHint={accessibilityHint ?? 'Opens time picker'}
              accessibilityState={{ disabled, expanded: isOpen }}
              style={({ pressed }) => [
                styles.input,
                {
                  minHeight: sizeConfig.height,
                  paddingHorizontal: sizeConfig.paddingX,
                  borderRadius: variant === 'underlined' ? 0 : sizeConfig.radius,
                  borderWidth: variant === 'underlined' ? 0 : borderWidth.thin,
                  borderBottomWidth:
                    variant === 'underlined' ? borderWidth.medium : borderWidth.thin,
                  borderColor: inputBorderColor,
                  backgroundColor: inputBackground,
                  opacity: disabled ? 0.5 : pressed ? FIELD_PRESSED_OPACITY : 1,
                },
                inputStyle,
              ]}
            >
              <Icon
                name="clock"
                size={sizeConfig.iconSize}
                color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
              />
              <View style={styles.valueContent}>
                {renderValue ? (
                  renderValue(displayValue)
                ) : (
                  <Text
                    variant="body"
                    color={displayValue ? theme.colors.text.primary : theme.colors.text.secondary}
                    style={{ fontSize: sizeConfig.fontSize }}
                    numberOfLines={1}
                  >
                    {displayText}
                  </Text>
                )}
              </View>
              {clearable && hasValue && !disabled && (
                <Pressable
                  onPress={clear}
                  hitSlop={spacing[2]}
                  accessibilityRole="button"
                  accessibilityLabel="Clear time"
                >
                  <Icon
                    name="x-circle"
                    size={sizeConfig.iconSize}
                    color={theme.colors.text.secondary}
                  />
                </Pressable>
              )}
            </Pressable>

            {(helperText || errorMessage) && (
              <Text
                variant="caption"
                color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
              >
                {errorMessage ?? helperText}
              </Text>
            )}
          </>
        )}

        <Modal
          {...overlayModalProps}
          visible={isOpen}
          animationType={screenReader || MODAL_FADE_DURATION <= 0 ? 'none' : 'fade'}
          onRequestClose={close}
        >
          <View style={[styles.portal, { zIndex: overlayZIndex.modal }]}>
            <Pressable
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
              accessibilityRole="button"
              accessibilityLabel="Close time picker"
            />
            <KeyboardAvoidingView
              pointerEvents="box-none"
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.keyboardAvoiding}
            >
              <SafeAreaView pointerEvents="box-none" style={styles.safeArea}>
                <View
                  style={[
                    styles.sheet,
                    {
                      backgroundColor: theme.colors.surface.elevated,
                      borderColor: theme.colors.border.primary,
                    },
                    modalStyle,
                  ]}
                >
                  <View style={styles.modalHeader}>
                    <Button
                      title="Cancel"
                      variant="ghost"
                      onPress={close}
                      accessibilityRole="button"
                    />
                    <Text variant="h5" color={theme.colors.text.primary}>
                      {label ?? 'Time'}
                    </Text>
                    <Button
                      title="Done"
                      variant="ghost"
                      onPress={commit}
                      accessibilityRole="button"
                    />
                  </View>

                  <ScrollView {...overlayScrollProps} contentContainerStyle={styles.modalContent}>
                    {showPresets && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.presets}
                      >
                        {quickPresets.map((preset) => {
                          const selected =
                            preset.value.getHours() === hour24 &&
                            preset.value.getMinutes() === minute;
                          const defaultNode = (
                            <Pressable
                              key={`${preset.label}-${preset.value.toISOString()}`}
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                              onPress={() => setDraft(new Date(preset.value))}
                              style={[
                                styles.presetChip,
                                {
                                  backgroundColor: selected
                                    ? theme.colors.interactive.primary
                                    : theme.colors.surface.primary,
                                  borderColor: selected
                                    ? theme.colors.interactive.primary
                                    : theme.colors.border.primary,
                                },
                              ]}
                            >
                              {preset.icon && (
                                <Icon
                                  name={preset.icon as never}
                                  size="sm"
                                  color={
                                    selected ? theme.colors.text.inverse : theme.colors.text.primary
                                  }
                                />
                              )}
                              <Text
                                variant="bodySmall"
                                weight="bold"
                                color={
                                  selected ? theme.colors.text.inverse : theme.colors.text.primary
                                }
                              >
                                {preset.label}
                              </Text>
                            </Pressable>
                          );
                          return renderPreset ? (
                            <View key={`${preset.label}-${preset.value.toISOString()}`}>
                              {renderPreset(preset, selected)}
                            </View>
                          ) : (
                            defaultNode
                          );
                        })}
                      </ScrollView>
                    )}

                    <View style={styles.timeSummaryRow}>
                      <View>
                        <Text variant="display3" color={theme.colors.text.primary}>
                          {`${pad2(use24Hour ? hour24 : hour12)}:${pad2(minute)}${use24Hour ? '' : ` ${period}`}`}
                        </Text>
                        <Text variant="bodySmall" color={theme.colors.text.secondary}>
                          {use24Hour ? '24-hour time' : '12-hour time'}
                        </Text>
                      </View>
                      {!use24Hour && (
                        <Pressable
                          style={[
                            styles.periodButton,
                            {
                              borderColor: theme.colors.interactive.primary,
                              backgroundColor: withOpacity(theme.colors.interactive.primary, 0.12),
                            },
                          ]}
                          onPress={togglePeriod}
                          accessibilityRole="button"
                        >
                          <Text variant="h6" color={theme.colors.interactive.primary}>
                            {period}
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    <View style={styles.adjustGrid}>
                      <View style={styles.adjustCard}>
                        <Text variant="label" color={theme.colors.text.secondary}>
                          Hour
                        </Text>
                        <View style={styles.adjustControls}>
                          <Pressable
                            onPress={() => stepHour(-1)}
                            accessibilityRole="button"
                            accessibilityLabel="Previous hour"
                            style={[
                              styles.adjustButton,
                              {
                                borderColor: theme.colors.border.primary,
                                backgroundColor: theme.colors.surface.primary,
                              },
                            ]}
                          >
                            <Icon name="minus" size="sm" color={theme.colors.text.primary} />
                          </Pressable>
                          <Text variant="h4" weight="bold" color={theme.colors.text.primary}>
                            {pad2(use24Hour ? hour24 : hour12)}
                          </Text>
                          <Pressable
                            onPress={() => stepHour(1)}
                            accessibilityRole="button"
                            accessibilityLabel="Next hour"
                            style={[
                              styles.adjustButton,
                              {
                                borderColor: theme.colors.border.primary,
                                backgroundColor: theme.colors.surface.primary,
                              },
                            ]}
                          >
                            <Icon name="plus" size="sm" color={theme.colors.text.primary} />
                          </Pressable>
                        </View>
                      </View>

                      <View style={styles.adjustCard}>
                        <Text variant="label" color={theme.colors.text.secondary}>
                          Minute
                        </Text>
                        <View style={styles.adjustControls}>
                          <Pressable
                            onPress={() => stepMinute(-1)}
                            accessibilityRole="button"
                            accessibilityLabel="Previous minute"
                            style={[
                              styles.adjustButton,
                              {
                                borderColor: theme.colors.border.primary,
                                backgroundColor: theme.colors.surface.primary,
                              },
                            ]}
                          >
                            <Icon name="minus" size="sm" color={theme.colors.text.primary} />
                          </Pressable>
                          <Text variant="h4" weight="bold" color={theme.colors.text.primary}>
                            {pad2(minute)}
                          </Text>
                          <Pressable
                            onPress={() => stepMinute(1)}
                            accessibilityRole="button"
                            accessibilityLabel="Next minute"
                            style={[
                              styles.adjustButton,
                              {
                                borderColor: theme.colors.border.primary,
                                backgroundColor: theme.colors.surface.primary,
                              },
                            ]}
                          >
                            <Icon name="plus" size="sm" color={theme.colors.text.primary} />
                          </Pressable>
                        </View>
                      </View>
                    </View>

                    <View style={styles.pickerSection}>
                      <Text variant="label" color={theme.colors.text.secondary}>
                        Quick minutes
                      </Text>
                      <View style={styles.chipGrid}>
                        {Array.from(new Set([0, minute, ...QUICK_MINUTES]))
                          .sort((a, b) => a - b)
                          .map(renderMinuteChip)}
                      </View>
                    </View>
                  </ScrollView>
                </View>
              </SafeAreaView>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </View>
    );
  }
);

TimePicker.displayName = 'TimePicker';

const styles = StyleSheet.create({
  container: {
    gap: spacing[2],
  },
  fullWidth: {
    width: '100%',
  },
  controlledContainer: {
    gap: 0,
  },
  input: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  valueContent: {
    flex: 1,
    minWidth: 0,
  },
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
    maxHeight: SHEET_MAX_HEIGHT,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  modalHeader: {
    minHeight: spacing[16],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
    gap: spacing[5],
  },
  presets: {
    gap: spacing[2],
    paddingRight: spacing[4],
  },
  presetChip: {
    minHeight: spacing[10],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.thin,
  },
  timeSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  periodButton: {
    minWidth: spacing[20],
    minHeight: spacing[14],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.thin,
  },
  adjustGrid: {
    flexDirection: 'row',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  adjustCard: {
    flex: 1,
    minWidth: spacing[36],
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: borderRadius.xl,
    borderWidth: borderWidth.thin,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  adjustControls: {
    minHeight: spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  adjustButton: {
    width: spacing[10],
    height: spacing[10],
    borderRadius: borderRadius.lg,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSection: {
    gap: spacing[2],
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  timeChip: {
    width: spacing[16],
    minHeight: spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    borderWidth: borderWidth.thin,
  },
});

export const PresetTimePicker = memo<Omit<TimePickerProps, 'showPresets'>>((props) => (
  <TimePicker showPresets {...props} />
));
PresetTimePicker.displayName = 'PresetTimePicker';

export const FilledTimePicker = memo<Omit<TimePickerProps, 'variant'>>((props) => (
  <TimePicker variant="filled" {...props} />
));
FilledTimePicker.displayName = 'FilledTimePicker';

export const UnderlinedTimePicker = memo<Omit<TimePickerProps, 'variant'>>((props) => (
  <TimePicker variant="underlined" {...props} />
));
UnderlinedTimePicker.displayName = 'UnderlinedTimePicker';

export const MinimalTimePicker = memo<Omit<TimePickerProps, 'variant'>>((props) => (
  <TimePicker variant="minimal" {...props} />
));
MinimalTimePicker.displayName = 'MinimalTimePicker';

export const GlassTimePicker = memo<Omit<TimePickerProps, 'variant'>>((props) => (
  <TimePicker variant="glass" {...props} />
));
GlassTimePicker.displayName = 'GlassTimePicker';

export const GradientTimePicker = memo<
  Omit<TimePickerProps, 'variant' | 'gradient'> & { gradient?: GradientName }
>(({ gradient = 'primary', ...props }) => (
  <TimePicker variant="gradient" gradient={gradient} {...props} />
));
GradientTimePicker.displayName = 'GradientTimePicker';

export const GlowTimePicker = memo<Omit<TimePickerProps, 'variant' | 'glow'>>((props) => (
  <TimePicker variant="glow" glow {...props} />
));
GlowTimePicker.displayName = 'GlowTimePicker';

export const NeonTimePicker = memo<Omit<TimePickerProps, 'variant'> & { gradient?: GradientName }>(
  ({ gradient = 'primary', ...props }) => (
    <TimePicker variant="neon" gradient={gradient} {...props} />
  )
);
NeonTimePicker.displayName = 'NeonTimePicker';

export const CompactTimePicker = memo<Omit<TimePickerProps, 'size'>>((props) => (
  <TimePicker size="xs" {...props} />
));
CompactTimePicker.displayName = 'CompactTimePicker';

export const LargeTimePicker = memo<Omit<TimePickerProps, 'size'>>((props) => (
  <TimePicker size="xl" {...props} />
));
LargeTimePicker.displayName = 'LargeTimePicker';

export const AnimatedTimePicker = memo<Omit<TimePickerProps, 'animate'>>((props) => (
  <TimePicker animate="slideUp" {...props} />
));
AnimatedTimePicker.displayName = 'AnimatedTimePicker';

export default TimePicker;
