/**
 * FormSelect - Form select/dropdown component
 *
 * Single and multi-select dropdown with search, validation, and accessibility.
 * Uses design system theme tokens for all styling.
 *
 * @version 2.2.0
 * @updated 2026-03-08
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Pressable,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  Platform,
  ViewStyle,
  TextStyle,
  KeyboardAvoidingView,
  SafeAreaView,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { useField } from './FormField';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { borderWidth, touchTargets } from '../tokens';
import { semanticOpacity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// Types
export interface SelectOption<T = any> {
  label: string;
  value: T;
  disabled?: boolean;
  icon?: React.ReactNode;
  description?: string;
}

export interface FormSelectProps<T = any> {
  name?: string;
  label?: string;
  placeholder?: string;
  options: SelectOption<T>[];
  value?: T | T[] | null;
  multiple?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean | string;
  clearable?: boolean;
  maxHeight?: number;
  renderOption?: (option: SelectOption<T>, isSelected: boolean) => React.ReactNode;
  renderValue?: (value: T | T[]) => string;
  onChange?: (value: T | T[]) => void;
  onBlur?: () => void;
  /** Backward-compatible alias for containerStyle */
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  valueStyle?: TextStyle;
  optionStyle?: TextStyle;
  modalStyle?: ViewStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const buildSelectedSet = <T,>(multiple: boolean, value: T | T[] | null | undefined) => {
  if (!multiple) {
    return new Set<T>(value != null ? [value as T] : []);
  }

  if (Array.isArray(value)) {
    return new Set<T>(value);
  }

  return new Set<T>();
};

/**
 * FormSelect Component
 */
export function FormSelect<T = any>({
  name,
  label,
  placeholder = 'Select...',
  options,
  value: valueProp,
  multiple = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  disabled = false,
  required = false,
  error: errorProp,
  clearable = false,
  maxHeight = 400,
  renderOption,
  renderValue,
  onChange: onChangeProp,
  onBlur: onBlurProp,
  style: legacyContainerStyle,
  containerStyle,
  labelStyle,
  valueStyle,
  optionStyle,
  modalStyle,
  accessibilityLabel,
  accessibilityHint,
}: FormSelectProps<T>) {
  const { theme } = useTheme();
  const { height: viewportHeight } = useWindowDimensions();
  const { screenReader, reduceMotion, reduceTransparency } = useAccessibilitySnapshot();
  const { light, selection } = useHaptic();

  // Form field integration
  const fieldProps = name ? useField(name) : null;
  const value = valueProp ?? fieldProps?.field.value ?? null;
  const error = errorProp ?? fieldProps?.meta.error;
  const touched = fieldProps?.meta.touched ?? false;
  const isBoundToField = !!fieldProps;

  // State
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedValues, setSelectedValues] = useState<Set<T>>(() =>
    buildSelectedSet(multiple, value)
  );

  useEffect(() => {
    if (!isOpen) {
      setSelectedValues(buildSelectedSet(multiple, value));
    }
  }, [isOpen, multiple, value]);

  const commitValue = useCallback(
    (nextValue: T | T[]) => {
      if (onChangeProp) {
        onChangeProp(nextValue);
      } else if (fieldProps) {
        fieldProps.field.onChange(nextValue);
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

  const dismissModal = useCallback(
    (shouldResetSelection = true) => {
      setIsOpen(false);
      setSearchText('');
      if (shouldResetSelection) {
        setSelectedValues(buildSelectedSet(multiple, value));
      }
      handleBlur();
    },
    [handleBlur, multiple, value]
  );

  const openModal = useCallback(() => {
    if (disabled) {
      return;
    }

    if (!screenReader) {
      light();
    }

    setSelectedValues(buildSelectedSet(multiple, value));
    setIsOpen(true);
  }, [disabled, light, multiple, screenReader, value]);

  // Filtered options
  const filteredOptions = useMemo(() => {
    if (!searchText) return options;

    const searchLower = searchText.toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(searchLower) ||
        (option.description && option.description.toLowerCase().includes(searchLower))
    );
  }, [options, searchText]);

  // Get display value
  const getDisplayValue = useCallback(() => {
    if (value == null || (Array.isArray(value) && value.length === 0)) {
      return placeholder;
    }

    if (renderValue) {
      return renderValue(value);
    }

    if (multiple && Array.isArray(value)) {
      const selectedOptions = options.filter((opt) => value.includes(opt.value));
      return selectedOptions.map((opt) => opt.label).join(', ');
    }

    const selectedOption = options.find((opt) => opt.value === value);
    return selectedOption?.label || placeholder;
  }, [multiple, options, placeholder, renderValue, value]);

  // Handle select
  const handleSelect = useCallback(
    (option: SelectOption<T>) => {
      if (option.disabled) return;

      if (!screenReader) {
        selection();
      }

      if (multiple) {
        setSelectedValues((prev) => {
          const next = new Set(prev);
          if (next.has(option.value)) {
            next.delete(option.value);
          } else {
            next.add(option.value);
          }
          return next;
        });
        return;
      }

      commitValue(option.value);
      dismissModal(false);
    },
    [commitValue, dismissModal, multiple, screenReader, selection]
  );

  // Handle done (for multiple)
  const handleDone = useCallback(() => {
    commitValue(Array.from(selectedValues));
    dismissModal(false);
  }, [commitValue, dismissModal, selectedValues]);

  // Handle clear
  const handleClear = useCallback(() => {
    if (!screenReader) {
      light();
    }

    const clearedValue = multiple ? [] : (null as T | null);

    if (onChangeProp) {
      onChangeProp(clearedValue as T | T[]);
    } else if (fieldProps) {
      fieldProps.field.onChange(clearedValue);
    }

    setSelectedValues(new Set<T>());
    handleBlur();
  }, [fieldProps, handleBlur, light, multiple, onChangeProp, screenReader]);

  // Check if option is selected
  const isSelected = useCallback(
    (optionValue: T) => {
      if (multiple) {
        return selectedValues.has(optionValue);
      }
      return value === optionValue;
    },
    [multiple, selectedValues, value]
  );

  const renderOptionItem = useCallback(
    ({ item }: { item: SelectOption<T> }) => {
      const selected = isSelected(item.value);
      const optionAccessibilityRole = multiple ? 'checkbox' : 'radio';

      if (renderOption) {
        return (
          <Pressable
            onPress={() => handleSelect(item)}
            disabled={item.disabled}
            accessibilityRole={optionAccessibilityRole}
            accessibilityState={{ checked: selected, disabled: item.disabled }}
          >
            {renderOption(item, selected)}
          </Pressable>
        );
      }

      return (
        <Pressable
          style={({ pressed }) => [
            styles.option,
            {
              minHeight: theme.touchTargets.comfortable,
              paddingHorizontal: theme.spacing[4],
              paddingVertical: theme.spacing[3],
              backgroundColor: selected
                ? withOpacity(theme.colors.interactive.primary, 0.1)
                : pressed
                  ? withOpacity(theme.colors.interactive.primary, 0.06)
                  : 'transparent',
            },
            item.disabled && { opacity: semanticOpacity.disabled },
          ]}
          onPress={() => handleSelect(item)}
          disabled={item.disabled}
          accessibilityRole={optionAccessibilityRole}
          accessibilityState={{ checked: selected, disabled: item.disabled }}
          accessibilityLabel={item.label}
          accessibilityHint={item.description}
        >
          {item.icon ? (
            <View style={{ marginRight: theme.spacing[3] }} accessible={false}>
              {item.icon}
            </View>
          ) : null}
          <View style={styles.optionContent}>
            <Text
              variant="body"
              color={selected ? theme.colors.interactive.primary : theme.colors.text.primary}
              style={[selected && styles.selectedLabel, optionStyle]}
            >
              {item.label}
            </Text>
            {item.description ? (
              <Text
                variant="caption"
                color={theme.colors.text.secondary}
                style={{ marginTop: theme.spacing[1] }}
              >
                {item.description}
              </Text>
            ) : null}
          </View>
          {multiple ? (
            <View
              style={[
                styles.checkbox,
                {
                  borderWidth: borderWidth.regular,
                  borderColor: selected
                    ? theme.colors.interactive.primary
                    : theme.colors.border.primary,
                  borderRadius: theme.borderRadius.sm,
                  backgroundColor: selected
                    ? withOpacity(theme.colors.interactive.primary, 0.12)
                    : 'transparent',
                },
              ]}
              accessible={false}
            >
              {selected ? (
                <Icon name="check" size="xs" color={theme.colors.interactive.primary} />
              ) : null}
            </View>
          ) : selected ? (
            <Icon
              name="check"
              size="sm"
              color={theme.colors.interactive.primary}
              accessible={false}
            />
          ) : null}
        </Pressable>
      );
    },
    [handleSelect, isSelected, multiple, optionStyle, renderOption, theme]
  );

  const showError = !!error && (isBoundToField ? touched : true);
  const displayValue = getDisplayValue();
  const hasValue = value != null && (!Array.isArray(value) || value.length > 0);
  const sheetMaxHeight = Math.min(maxHeight, Math.round(viewportHeight * 0.72));
  const selectionCount = multiple && Array.isArray(value) ? value.length : hasValue ? 1 : 0;
  const displayHint =
    accessibilityHint ||
    (multiple
      ? `Opens a list of options. ${selectionCount} selected.`
      : `Opens a list of options${hasValue ? `, current value ${displayValue}` : ''}.`);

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
          styles.selectButton,
          {
            minHeight: theme.touchTargets.comfortable,
            borderWidth: borderWidth.thin,
            borderColor: showError ? theme.colors.border.error : theme.colors.border.primary,
            borderRadius: theme.borderRadius.lg,
            paddingLeft: theme.spacing[4],
            paddingRight: theme.spacing[3],
            paddingVertical: theme.spacing[3],
            backgroundColor: disabled
              ? theme.colors.surface.tertiary
              : pressed
                ? withOpacity(theme.colors.interactive.primary, 0.06)
                : theme.colors.surface.primary,
          },
          disabled && { opacity: semanticOpacity.disabled },
        ]}
        onPress={openModal}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel || label || placeholder}
        accessibilityHint={displayHint}
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: isOpen }}
      >
        <Text
          variant="body"
          color={hasValue ? theme.colors.text.primary : theme.colors.text.tertiary}
          style={[styles.selectValue, valueStyle]}
          numberOfLines={multiple ? 2 : 1}
        >
          {displayValue}
        </Text>

        <View style={styles.selectActions} accessible={false}>
          {clearable && hasValue && !disabled ? (
            <Pressable
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear selection"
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
          <Icon name="chevron-down" size="sm" color={theme.colors.text.secondary} />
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
          {typeof error === 'string' ? error : 'Please select an option'}
        </Text>
      ) : null}

      <Modal
        visible={isOpen}
        animationType={reduceMotion ? 'fade' : 'slide'}
        transparent
        onRequestClose={() => dismissModal(true)}
        presentationStyle="overFullScreen"
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable
            style={[
              styles.modalBackdrop,
              {
                backgroundColor: reduceTransparency
                  ? withOpacity(theme.colors.background.primary, 0.92)
                  : theme.colors.background.overlay,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={() => dismissModal(true)}
          />

          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: theme.colors.surface.primary,
                borderTopLeftRadius: theme.borderRadius.xl,
                borderTopRightRadius: theme.borderRadius.xl,
                maxHeight: sheetMaxHeight,
              },
              modalStyle,
            ]}
            accessibilityViewIsModal
          >
            <SafeAreaView>
              <View
                style={[
                  styles.modalHeader,
                  {
                    padding: theme.spacing[4],
                    borderBottomWidth: borderWidth.hairline,
                    borderBottomColor: theme.colors.border.secondary,
                  },
                ]}
              >
                <Text variant="h4" color={theme.colors.text.primary}>
                  {label || 'Select'}
                </Text>
                {multiple ? (
                  <Pressable
                    onPress={handleDone}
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
                      style={styles.selectedLabel}
                    >
                      Done
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => dismissModal(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    style={({ pressed }) => [
                      styles.headerAction,
                      {
                        backgroundColor: pressed
                          ? withOpacity(theme.colors.interactive.primary, 0.1)
                          : 'transparent',
                      },
                    ]}
                  >
                    <Icon name="x" size="md" color={theme.colors.text.primary} />
                  </Pressable>
                )}
              </View>

              {searchable ? (
                <View
                  style={[
                    styles.searchContainer,
                    {
                      padding: theme.spacing[4],
                      borderBottomWidth: borderWidth.hairline,
                      borderBottomColor: theme.colors.border.secondary,
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.searchInput,
                      {
                        minHeight: theme.touchTargets.comfortable,
                        borderWidth: borderWidth.thin,
                        borderColor: theme.colors.border.primary,
                        borderRadius: theme.borderRadius.md,
                        paddingHorizontal: theme.spacing[3],
                        paddingVertical: theme.spacing[2],
                        fontSize: theme.typography.sizes.base,
                        color: theme.colors.text.primary,
                        backgroundColor: theme.colors.surface.secondary,
                      },
                    ]}
                    placeholder={searchPlaceholder}
                    placeholderTextColor={theme.colors.text.tertiary}
                    value={searchText}
                    onChangeText={setSearchText}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    accessibilityLabel="Search options"
                  />
                </View>
              ) : null}

              <FlatList
                data={filteredOptions}
                renderItem={renderOptionItem}
                keyExtractor={(item, index) => `${String(item.value)}-${index}`}
                keyboardShouldPersistTaps="handled"
                ItemSeparatorComponent={() => (
                  <View
                    style={{
                      height: borderWidth.hairline,
                      backgroundColor: theme.colors.border.secondary,
                    }}
                    accessible={false}
                  />
                )}
                ListEmptyComponent={
                  <Text
                    variant="body"
                    color={theme.colors.text.tertiary}
                    style={{ textAlign: 'center', padding: theme.spacing[5] }}
                  >
                    No options found
                  </Text>
                }
              />
            </SafeAreaView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// Styles - Only layout, no colors or dimensions
const styles = StyleSheet.create({
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    flex: 1,
    paddingRight: 8,
  },
  selectActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContent: {},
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
  searchContainer: {},
  searchInput: {},
  option: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionContent: {
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLabel: {
    fontWeight: '600',
  },
});
