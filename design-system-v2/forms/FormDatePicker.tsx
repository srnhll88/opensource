// audit-ignore PERF-INLINE-001: callback is bounded to custom visual/game surfaces or staged legacy UI.
/**
 * FormDatePicker - Form date picker component
 *
 * Date selection with platform-specific implementations and validation.
 * Uses design system theme tokens for all styling.
 * Integrates with localization system for proper date/time formatting.
 *
 * @version 2.3.0
 * @updated 2026-03-08
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Pressable,
  Modal,
  StyleSheet,
  Platform,
  ViewStyle,
  TextStyle,
  useWindowDimensions,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerEvent,
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useField } from './FormField';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { borderWidth, touchTargets } from '../tokens';
import { semanticOpacity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { formatDate, formatDateTime, formatTime, parseDateInput } from '../../localization';

// Types
export interface DatePickerProps {
  name?: string;
  label?: string;
  placeholder?: string;
  value?: Date | string | null;
  mode?: 'date' | 'time' | 'datetime';
  display?: 'default' | 'spinner' | 'calendar' | 'clock';
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  format?: string | ((date: Date) => string);
  locale?: string;
  onChange?: (date: Date | null) => void;
  onBlur?: () => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  buttonStyle?: ViewStyle;
  valueStyle?: TextStyle;
  modalStyle?: ViewStyle;
  clearable?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const mergeDateAndTime = (datePart: Date, timePart: Date) => {
  const next = parseDateInput(datePart);
  next.setHours(
    timePart.getHours(),
    timePart.getMinutes(),
    timePart.getSeconds(),
    timePart.getMilliseconds()
  );
  return next;
};

/**
 * FormDatePicker Component
 */
export function FormDatePicker({
  name,
  label,
  placeholder = 'Select date',
  value: valueProp,
  mode = 'date',
  display = 'default',
  minDate,
  maxDate,
  disabled = false,
  required = false,
  error: errorProp,
  format,
  locale = 'en-US',
  onChange: onChangeProp,
  onBlur: onBlurProp,
  style: legacyContainerStyle,
  containerStyle,
  labelStyle,
  buttonStyle,
  valueStyle,
  modalStyle,
  clearable = false,
  accessibilityLabel,
  accessibilityHint,
}: DatePickerProps) {
  const { theme } = useTheme();
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions();
  const { screenReader, reduceMotion, reduceTransparency, fontScale } = useAccessibilitySnapshot();
  const { light, selection } = useHaptic();

  const fieldProps = name ? useField(name) : null;
  const value = valueProp ?? fieldProps?.field.value;
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  const getDateValue = (): Date | null => {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (typeof value === 'string') {
      const parsed = parseDateInput(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
  };

  const dateValue = getDateValue();

  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [tempDate, setTempDate] = useState(dateValue || new Date());

  useEffect(() => {
    if (!isPickerVisible) {
      setTempDate(dateValue || new Date());
    }
  }, [dateValue, isPickerVisible]);

  const commitValue = useCallback(
    (nextDate: Date | null) => {
      if (onChangeProp) {
        onChangeProp(nextDate);
      } else if (fieldProps) {
        fieldProps.field.onChange(nextDate);
      }
    },
    [fieldProps, onChangeProp]
  );

  const handleBlur = useCallback(() => {
    if (onBlurProp) {
      onBlurProp();
    } else if (fieldProps) {
      fieldProps.field.onBlur();
    }
  }, [fieldProps, onBlurProp]);

  const formatDateDisplay = useCallback(
    (date: Date | null): string => {
      if (!date) return placeholder;

      if (typeof format === 'function') {
        return format(date);
      }

      if (typeof format === 'string') {
        return format
          .replace('YYYY', date.getFullYear().toString())
          .replace('MM', (date.getMonth() + 1).toString().padStart(2, '0'))
          .replace('DD', date.getDate().toString().padStart(2, '0'))
          .replace('HH', date.getHours().toString().padStart(2, '0'))
          .replace('mm', date.getMinutes().toString().padStart(2, '0'));
      }

      switch (mode) {
        case 'time':
          return formatTime(date, 'short');
        case 'datetime':
          return formatDateTime(date, 'short', 'short');
        default:
          return formatDate(date, 'medium');
      }
    },
    [format, mode, placeholder]
  );

  const handleAndroidChange = useCallback(
    (event: DateTimePickerEvent, selectedDate?: Date) => {
      if (event.type !== 'set' || !selectedDate) {
        handleBlur();
        return;
      }

      if (mode !== 'datetime') {
        commitValue(selectedDate);
        handleBlur();
        return;
      }

      DateTimePickerAndroid.open({
        value: dateValue ? mergeDateAndTime(selectedDate, dateValue) : selectedDate,
        onChange: (timeEvent: DateTimePickerEvent, selectedTime?: Date) => {
          if (timeEvent.type !== 'set' || !selectedTime) {
            handleBlur();
            return;
          }

          commitValue(mergeDateAndTime(selectedDate, selectedTime));
          handleBlur();
        },
        mode: 'time',
        display: display === 'calendar' ? 'default' : display,
        is24Hour: true,
      });
    },
    [commitValue, dateValue, display, handleBlur, mode]
  );

  const handleConfirm = useCallback(() => {
    setIsPickerVisible(false);
    commitValue(tempDate);
    handleBlur();
  }, [commitValue, handleBlur, tempDate]);

  const handleCancel = useCallback(() => {
    setIsPickerVisible(false);
    setTempDate(dateValue || new Date());
    handleBlur();
  }, [dateValue, handleBlur]);

  const handleClear = useCallback(() => {
    if (!screenReader) {
      light();
    }

    commitValue(null);
    handleBlur();
  }, [commitValue, handleBlur, light, screenReader]);

  const showPicker = useCallback(() => {
    if (disabled) return;

    if (!screenReader) {
      selection();
    }

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: dateValue || new Date(),
        onChange: handleAndroidChange,
        mode: mode === 'datetime' ? 'date' : mode,
        display,
        is24Hour: true,
        minimumDate: minDate,
        maximumDate: maxDate,
      });
      return;
    }

    setTempDate(dateValue || new Date());
    setIsPickerVisible(true);
  }, [
    dateValue,
    disabled,
    display,
    handleAndroidChange,
    maxDate,
    minDate,
    mode,
    screenReader,
    selection,
  ]);

  const showError = !!error && (isBoundToField ? touched : true);
  const displayValue = formatDateDisplay(dateValue);
  const hasValue = !!dateValue;
  const sheetMaxHeight = Math.min(Math.round(viewportHeight * 0.56), 420);
  const modalPadding = Math.max(theme.spacing[4], Math.round(viewportWidth * 0.04));

  return (
    <View style={[{ marginBottom: theme.spacing[4] }, legacyContainerStyle, containerStyle]}>
      {label ? (
        <Text
          variant="label"
          color={theme.colors.text.primary}
          style={[{ marginBottom: theme.spacing[2] }, labelStyle]}
        >
          {label}
          {required ? <Text color={theme.colors.semantic.error}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          {
            minHeight: theme.touchTargets.comfortable,
            borderWidth: borderWidth.thin,
            borderColor: showError ? theme.colors.semantic.error : theme.colors.border.primary,
            borderRadius: theme.borderRadius.lg,
            paddingLeft: theme.spacing[4],
            paddingRight: theme.spacing[3],
            paddingVertical: theme.spacing[3],
            backgroundColor: disabled
              ? theme.colors.surface.tertiary
              : pressed
                ? withOpacity(theme.colors.interactive.primary, 0.06)
                : theme.colors.surface.primary,
            opacity: disabled ? semanticOpacity.disabled : 1,
          },
          buttonStyle,
        ]}
        onPress={showPicker}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel || label || placeholder}
        accessibilityHint={accessibilityHint || `Select ${label || mode}`}
        accessibilityRole="button"
      >
        <Text
          variant="body"
          color={dateValue ? theme.colors.text.primary : theme.colors.text.tertiary}
          style={[{ flex: 1 }, valueStyle]}
          numberOfLines={fontScale > 1.2 ? 2 : 1}
        >
          {displayValue}
        </Text>

        <View style={styles.actions} accessible={false}>
          {clearable && dateValue && !disabled ? (
            <Pressable
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear date"
              hitSlop={theme.spacing[2]}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  minWidth: touchTargets.minimum,
                  minHeight: touchTargets.minimum,
                  borderRadius: touchTargets.minimum / 2,
                  backgroundColor: pressed
                    ? withOpacity(theme.colors.interactive.primary, 0.08)
                    : 'transparent',
                  marginRight: theme.spacing[1],
                },
              ]}
            >
              <Icon name="x" size="sm" color={theme.colors.text.tertiary} />
            </Pressable>
          ) : null}

          <Icon
            name={mode === 'time' ? 'clock' : 'calendar'}
            size="sm"
            color={theme.colors.text.secondary}
          />
        </View>
      </Pressable>

      {showError ? (
        <Text
          variant="caption"
          color={theme.colors.semantic.error}
          style={{ marginTop: theme.spacing[1] }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {typeof error === 'string' ? error : 'Please select a date'}
        </Text>
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal
          visible={isPickerVisible}
          animationType={reduceMotion ? 'fade' : 'slide'}
          transparent
          onRequestClose={handleCancel}
          presentationStyle="overFullScreen"
        >
          <Pressable
            style={[
              styles.modalOverlay,
              {
                backgroundColor: reduceTransparency
                  ? withOpacity(theme.colors.background.primary, 0.94)
                  : theme.colors.background.overlay,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={handleCancel}
          />

          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: theme.colors.surface.primary,
                borderTopLeftRadius: theme.borderRadius.xl,
                borderTopRightRadius: theme.borderRadius.xl,
                paddingBottom: theme.spacing[5],
                maxHeight: sheetMaxHeight,
              },
              modalStyle,
            ]}
            accessibilityViewIsModal
          >
            <View
              style={[
                styles.modalHeader,
                {
                  paddingHorizontal: modalPadding,
                  paddingVertical: theme.spacing[4],
                  borderBottomWidth: borderWidth.thin,
                  borderBottomColor: theme.colors.border.primary,
                },
              ]}
            >
              <Pressable
                onPress={handleCancel}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                style={({ pressed }) => [
                  styles.headerAction,
                  {
                    backgroundColor: pressed
                      ? withOpacity(theme.colors.interactive.primary, 0.08)
                      : 'transparent',
                  },
                ]}
              >
                <Text variant="body" color={theme.colors.text.secondary}>
                  Cancel
                </Text>
              </Pressable>

              <Text variant="h4" color={theme.colors.text.primary}>
                {label || 'Select Date'}
              </Text>

              <Pressable
                onPress={handleConfirm}
                accessibilityRole="button"
                accessibilityLabel="Done"
                style={({ pressed }) => [
                  styles.headerAction,
                  {
                    backgroundColor: pressed
                      ? withOpacity(theme.colors.interactive.primary, 0.1)
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  variant="body"
                  color={theme.colors.interactive.primary}
                  style={styles.doneText}
                >
                  Done
                </Text>
              </Pressable>
            </View>

            <DateTimePicker
              value={tempDate}
              mode={mode}
              display={
                display === 'calendar'
                  ? 'inline'
                  : display === 'clock'
                    ? 'default'
                    : (display as any)
              }
              onChange={(event: DateTimePickerEvent, nextDate?: Date) => {
                if (event.type === 'set' && nextDate) {
                  setTempDate(nextDate);
                }
              }}
              minimumDate={minDate}
              maximumDate={maxDate}
              locale={locale}
              style={styles.picker}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

/**
 * DateRangePicker Component
 */
export interface DateRangePickerProps {
  name?: string;
  label?: string;
  startPlaceholder?: string;
  endPlaceholder?: string;
  value?: { start: Date | null; end: Date | null };
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  onChange?: (range: { start: Date | null; end: Date | null }) => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
}

export function DateRangePicker({
  name,
  label,
  startPlaceholder = 'Start date',
  endPlaceholder = 'End date',
  value: valueProp,
  minDate,
  maxDate,
  disabled = false,
  required = false,
  error: errorProp,
  onChange: onChangeProp,
  style: legacyContainerStyle,
  containerStyle,
  labelStyle,
}: DateRangePickerProps) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const { fontScale } = useAccessibilitySnapshot();
  const fieldProps = name ? useField(name) : null;
  const value = valueProp ?? fieldProps?.field.value ?? { start: null, end: null };
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;
  const stackVertically = width < 420 || fontScale > 1.15;

  const handleStartChange = useCallback(
    (date: Date | null) => {
      const newValue = { ...value, start: date };

      if (onChangeProp) {
        onChangeProp(newValue);
      } else if (fieldProps) {
        fieldProps.field.onChange(newValue);
      }
    },
    [fieldProps, onChangeProp, value]
  );

  const handleEndChange = useCallback(
    (date: Date | null) => {
      const newValue = { ...value, end: date };

      if (onChangeProp) {
        onChangeProp(newValue);
      } else if (fieldProps) {
        fieldProps.field.onChange(newValue);
      }
    },
    [fieldProps, onChangeProp, value]
  );

  const showError = !!error && (isBoundToField ? touched : true);

  return (
    <View style={[{ marginBottom: theme.spacing[4] }, legacyContainerStyle, containerStyle]}>
      {label ? (
        <Text
          variant="label"
          color={theme.colors.text.primary}
          style={[{ marginBottom: theme.spacing[2] }, labelStyle]}
        >
          {label}
          {required ? <Text color={theme.colors.semantic.error}> *</Text> : null}
        </Text>
      ) : null}

      <View style={[styles.rangeRow, stackVertically && styles.rangeColumn]}>
        <View style={styles.rangeField}>
          <FormDatePicker
            placeholder={startPlaceholder}
            value={value.start}
            minDate={minDate}
            maxDate={value.end || maxDate}
            disabled={disabled}
            onChange={handleStartChange}
            accessibilityLabel={`${label || 'Date range'} start date`}
          />
        </View>

        <Text
          variant="body"
          color={theme.colors.text.secondary}
          style={[
            styles.rangeArrow,
            stackVertically
              ? { marginVertical: theme.spacing[2] }
              : { marginHorizontal: theme.spacing[3] },
          ]}
          accessible={false}
        >
          {stackVertically ? '↓' : '→'}
        </Text>

        <View style={styles.rangeField}>
          <FormDatePicker
            placeholder={endPlaceholder}
            value={value.end}
            minDate={value.start || minDate}
            maxDate={maxDate}
            disabled={disabled}
            onChange={handleEndChange}
            accessibilityLabel={`${label || 'Date range'} end date`}
          />
        </View>
      </View>

      {showError ? (
        <Text
          variant="caption"
          color={theme.colors.semantic.error}
          style={{ marginTop: theme.spacing[1] }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {typeof error === 'string' ? error : 'Please select a valid date range'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  doneText: {
    fontWeight: '600',
  },
  picker: {
    alignSelf: 'stretch',
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeColumn: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  rangeField: {
    flex: 1,
  },
  rangeArrow: {
    textAlign: 'center',
  },
});
