/**
 * Design System V2 - Table Cell Component
 *
 * Reusable table cell component with support for editing,
 * custom rendering, and various data types.
 *
 * @version 3.0.0
 * @updated 2025-11-18
 */

import React, { useState, useCallback, useEffect, memo, ReactNode } from 'react';
import { View, Pressable, TextInput, StyleSheet, ViewStyle, TextStyle, Switch } from 'react-native';
import { Text } from '../Text';
import { Checkbox } from '../Checkbox';
import { useTheme } from '../../theme';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { touchTargets, spacing, typography } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';
import { parseDateInput } from '../../../localization';

export interface TableCellProps {
  value: any;
  type?: 'text' | 'number' | 'boolean' | 'date' | 'select' | 'custom';
  editable?: boolean;
  editing?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: ViewStyle['width'];
  minWidth?: ViewStyle['minWidth'];
  maxWidth?: ViewStyle['maxWidth'];

  // Callbacks
  onChange?: (value: any) => void;
  onEditStart?: () => void;
  onEditEnd?: (save: boolean) => void;
  onClick?: () => void;
  onDoubleClick?: () => void;

  // Custom rendering
  renderCell?: (value: any, editing: boolean) => ReactNode;
  renderEditCell?: (value: any, onChange: (val: any) => void) => ReactNode;
  formatter?: (value: any) => string;
  parser?: (value: string) => any;

  // Validation
  validator?: (value: any) => boolean | string;
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;

  // Appearance
  style?: ViewStyle;
  textStyle?: TextStyle;
  editStyle?: ViewStyle;
  errorStyle?: ViewStyle;

  // State
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  error?: string;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const isEmptyValue = (input: unknown): boolean => {
  return (
    input === null || input === undefined || (typeof input === 'string' && input.trim() === '')
  );
};

export const TableCell = memo(
  ({
    value,
    type = 'text',
    editable = false,
    editing = false,
    align = 'left',
    width,
    minWidth,
    maxWidth,

    onChange,
    onEditStart,
    onEditEnd,
    onClick,
    onDoubleClick,

    renderCell,
    renderEditCell,
    formatter,
    parser,

    validator,
    required,
    min,
    max,
    pattern,

    style,
    textStyle,
    editStyle,
    errorStyle,

    selected,
    highlighted,
    disabled,
    error: externalError,

    accessibilityLabel,
    accessibilityHint,
    testID,
  }: TableCellProps) => {
    const { theme } = useTheme();
    const { screenReader, fontScale } = useAccessibilitySnapshot();
    const { selection } = useHaptic();
    const [internalValue, setInternalValue] = useState(value);
    const [error, setError] = useState(externalError);
    const [isEditing, setIsEditing] = useState(editing);

    useEffect(() => {
      setInternalValue(value);
    }, [value]);

    useEffect(() => {
      setIsEditing(editing);
    }, [editing]);

    useEffect(() => {
      setError(externalError);
    }, [externalError]);

    const handleChange = useCallback(
      (newValue: any) => {
        let parsedValue = newValue;
        if (parser) {
          try {
            parsedValue = parser(newValue);
          } catch {
            setError('Invalid value');
            return;
          }
        }

        // Validate
        if (validator) {
          const result = validator(parsedValue);
          if (typeof result === 'string') {
            setError(result);
            return;
          } else if (!result) {
            setError('Invalid value');
            return;
          }
        }

        if (required && isEmptyValue(parsedValue)) {
          setError('Required');
          return;
        }

        if (type === 'number') {
          const normalizedValue =
            typeof parsedValue === 'string' ? parsedValue.trim() : parsedValue;

          if (!required && isEmptyValue(normalizedValue)) {
            setError(undefined);
            setInternalValue('');
            onChange?.(undefined);
            return;
          }

          const numValue = Number(normalizedValue);
          if (!Number.isFinite(numValue)) {
            setError('Must be a number');
            return;
          }
          if (min !== undefined && numValue < min) {
            setError(`Minimum value is ${min}`);
            return;
          }
          if (max !== undefined && numValue > max) {
            setError(`Maximum value is ${max}`);
            return;
          }
          parsedValue = numValue;
        }

        if (pattern && !isEmptyValue(parsedValue) && !pattern.test(String(parsedValue))) {
          setError('Invalid format');
          return;
        }

        setError(undefined);
        setInternalValue(parsedValue);

        if (onChange) {
          onChange(parsedValue);
        }
      },
      [parser, validator, required, type, min, max, pattern, onChange]
    );

    const handleEditStart = useCallback(() => {
      if (!editable || disabled) return;

      if (!screenReader) {
        selection();
      }
      setIsEditing(true);
      if (onEditStart) onEditStart();
    }, [disabled, editable, onEditStart, screenReader, selection]);

    const handleEditEnd = useCallback(
      (save: boolean) => {
        setIsEditing(false);

        if (save && !error) {
          if (onChange) onChange(internalValue);
        } else {
          setInternalValue(value); // Reset to original
          setError(undefined);
        }

        if (onEditEnd) onEditEnd(save);
      },
      [error, internalValue, value, onChange, onEditEnd]
    );

    const formatValue = useCallback(
      (val: any): string => {
        if (formatter) return formatter(val);

        switch (type) {
          case 'boolean':
            return val ? 'Yes' : 'No';
          case 'date': {
            if (!val) return '';
            const dateValue = val instanceof Date ? val : parseDateInput(val);
            if (Number.isNaN(dateValue.getTime())) {
              return String(val);
            }
            return dateValue.toLocaleDateString();
          }
          case 'number':
            if (isEmptyValue(val)) return '';
            return Number(val).toLocaleString();
          default:
            return String(val || '');
        }
      },
      [formatter, type]
    );

    const renderContent = () => {
      if (isEditing) {
        if (renderEditCell) {
          return renderEditCell(internalValue, handleChange);
        }

        switch (type) {
          case 'boolean':
            return (
              <Switch
                value={Boolean(internalValue)}
                onValueChange={handleChange}
                trackColor={{
                  false: theme.colors.border.secondary,
                  true: theme.colors.interactive.primary,
                }}
                thumbColor={theme.colors.surface.primary}
                disabled={disabled}
              />
            );

          case 'number':
            return (
              <TextInput
                value={String(internalValue ?? '')}
                onChangeText={handleChange}
                keyboardType="numeric"
                style={[
                  styles.input,
                  {
                    color: theme.colors.text.primary,
                    backgroundColor: theme.colors.surface.primary,
                    borderColor: error ? theme.colors.semantic.error : theme.colors.border.primary,
                    fontSize: 14 * Math.min(fontScale, 1.2),
                  },
                  editStyle as any,
                  error && (errorStyle as any),
                ]}
                onBlur={() => handleEditEnd(true)}
                onSubmitEditing={() => handleEditEnd(true)}
                autoFocus
                selectTextOnFocus
                editable={!disabled}
              />
            );

          default:
            return (
              <TextInput
                value={String(internalValue ?? '')}
                onChangeText={handleChange}
                style={[
                  styles.input,
                  {
                    color: theme.colors.text.primary,
                    backgroundColor: theme.colors.surface.primary,
                    borderColor: error ? theme.colors.semantic.error : theme.colors.border.primary,
                    fontSize: 14 * Math.min(fontScale, 1.2),
                  },
                  editStyle as any,
                  error && (errorStyle as any),
                ]}
                onBlur={() => handleEditEnd(true)}
                onSubmitEditing={() => handleEditEnd(true)}
                autoFocus
                selectTextOnFocus
                multiline={type === 'text'}
                editable={!disabled}
              />
            );
        }
      }

      if (renderCell) {
        return renderCell(value, false);
      }

      if (type === 'boolean') {
        return (
          <Checkbox
            checked={Boolean(value)}
            onValueChange={() => editable && !disabled && handleChange(!Boolean(value))}
            disabled={!editable || disabled}
          />
        );
      }

      return (
        <Text
          variant="body"
          color={disabled ? theme.colors.text.disabled : theme.colors.text.primary}
          style={[
            {
              textAlign: align,
            },
            textStyle,
          ]}
          numberOfLines={2}
        >
          {formatValue(value)}
        </Text>
      );
    };

    const cellStyle: ViewStyle = {
      width,
      minWidth,
      maxWidth,
      justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
      backgroundColor: selected
        ? withOpacity(theme.colors.interactive.primary, 0.12)
        : highlighted
          ? theme.colors.surface.secondary
          : 'transparent',
      opacity: disabled ? 0.5 : 1,
    };

    const handleCellPress = useCallback(() => {
      if (!screenReader && (onClick || editable)) {
        selection();
      }
      onClick?.();
      if (editable && !isEditing) handleEditStart();
    }, [editable, handleEditStart, isEditing, onClick, screenReader, selection]);

    return (
      <Pressable
        accessible={true}
        accessibilityRole={editable || onClick || onDoubleClick ? 'button' : 'text'}
        accessibilityLabel={accessibilityLabel || `Cell value: ${formatValue(value)}`}
        accessibilityHint={accessibilityHint}
        accessibilityState={{
          selected,
          disabled,
        }}
        style={({ pressed }) => [
          styles.cell,
          cellStyle,
          style,
          pressed && !disabled && { opacity: 0.82 },
        ]}
        onPress={handleCellPress}
        onLongPress={onDoubleClick}
        disabled={Boolean(disabled)}
        testID={testID}
      >
        {renderContent()}
        {error && (
          <Text
            variant="caption"
            color={theme.colors.semantic.error}
            style={styles.errorText}
            accessibilityLiveRegion="polite"
          >
            {error}
          </Text>
        )}
      </Pressable>
    );
  }
);

TableCell.displayName = 'TableCell';

const styles = StyleSheet.create({
  cell: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    minHeight: touchTargets.minimum,
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: touchTargets.minimum,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 14,
  },
  errorText: {
    marginTop: 2,
    fontSize: typography.fontSize.xs,
  },
});

export default TableCell;
