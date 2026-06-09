// audit-ignore PERF-INLINE-001: callback is bounded to custom visual/game surfaces or staged legacy UI.
/**
 * Design System V2 - FormBuilder Component
 *
 * Schema-driven form generation with automatic field rendering,
 * validation (Zod or custom), and responsive layout.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * import { z } from 'zod';
 *
 * const schema = z.object({
 *   name: z.string().min(1, 'Name is required'),
 *   email: z.string().email('Invalid email'),
 *   age: z.number().min(18, 'Must be 18+').optional(),
 *   bio: z.string().max(500).optional(),
 *   role: z.enum(['admin', 'user', 'guest']),
 *   notify: z.boolean().default(false),
 * });
 *
 * <FormBuilder
 *   schema={schema}
 *   fields={[
 *     { name: 'name', label: 'Full Name', icon: 'user' },
 *     { name: 'email', label: 'Email', keyboard: 'email-address' },
 *     { name: 'age', label: 'Age', type: 'number' },
 *     { name: 'bio', label: 'Bio', type: 'textarea' },
 *     { name: 'role', label: 'Role', type: 'select', options: ['admin', 'user', 'guest'] },
 *     { name: 'notify', label: 'Enable Notifications', type: 'switch' },
 *   ]}
 *   onSubmit={(data) => log.info(data)}
 *   submitLabel="Create Account"
 * />
 * ```
 */

import { logger } from '../../shared/logger';

const log = logger.child('FormBuilder');

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  KeyboardTypeOptions,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { Icon } from '../components/Icon';
import { VStack } from '../components/Stack';
import { FormInput } from './FormInput';
import { FormSummaryError } from './FormError';
import { FormTextArea } from './FormTextArea';
import { FormSelect } from './FormSelect';
import { FormSwitch } from './FormSwitch';
import { FormDatePicker } from './FormDatePicker';
import { useTheme } from '../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'textarea'
  | 'select'
  | 'switch'
  | 'date';

export interface FormField {
  /** Field name (matches schema key) */
  name: string;
  /** Display label */
  label: string;
  /** Field type */
  type?: FieldType;
  /** Placeholder text */
  placeholder?: string;
  /** Leading icon */
  icon?: string;
  /** Keyboard type override */
  keyboard?: KeyboardTypeOptions;
  /** Options for select fields */
  options?: string[] | Array<{ label: string; value: string }>;
  /** Help text shown below field */
  helpText?: string;
  /** Whether field spans full width (default: true) */
  fullWidth?: boolean;
  /** Hide this field conditionally */
  hidden?: boolean;
  /** Custom render function */
  render?: (props: { value: any; onChange: (val: any) => void; error?: string }) => React.ReactNode;
}

export interface FormBuilderProps<T extends Record<string, any> = Record<string, any>> {
  /** Zod schema or custom validator */
  schema?: {
    parse?: (data: any) => T;
    safeParse: (data: any) => {
      success: boolean;
      data?: T;
      error?: { issues: Array<{ path: (string | number)[]; message: string }> };
    };
  };
  /** Field configurations */
  fields: FormField[];
  /** Initial form values */
  initialValues?: Partial<T>;
  /** Called on successful submission */
  onSubmit: (data: T) => void | Promise<void>;
  /** Submit button label */
  submitLabel?: string;
  /** Submit button loading state */
  loading?: boolean;
  /** Show reset button */
  showReset?: boolean;
  /** Reset button label */
  resetLabel?: string;
  /** Spacing between fields */
  fieldSpacing?: number;
  /** Style override */
  style?: ViewStyle;
  /** Validate on change (vs only on submit) */
  validateOnChange?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function FormBuilder<T extends Record<string, any> = Record<string, any>>({
  schema,
  fields,
  initialValues = {} as Partial<T>,
  onSubmit,
  submitLabel = 'Submit',
  loading = false,
  showReset = false,
  resetLabel = 'Reset',
  fieldSpacing = 4,
  style,
  validateOnChange = false,
}: FormBuilderProps<T>) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const { fontScale, screenReader } = useAccessibilitySnapshot();
  const { success, warning, selection } = useHaptic();

  const [values, setValues] = useState<Record<string, any>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const stackActions = width < 420 || fontScale > 1.15;

  const updateValue = useCallback(
    (name: string, value: any) => {
      setValues((prev) => ({ ...prev, [name]: value }));
      setTouched((prev) => ({ ...prev, [name]: true }));

      if (validateOnChange && schema) {
        const result = schema.safeParse({ ...values, [name]: value });
        if (!result.success && result.error) {
          const fieldError = result.error.issues.find((issue) => issue.path[0] === name);
          setErrors((prev) => ({
            ...prev,
            [name]: fieldError?.message || '',
          }));
        } else {
          setErrors((prev) => {
            const next = { ...prev };
            delete next[name];
            return next;
          });
        }
      }
    },
    [values, validateOnChange, schema]
  );

  const handleSubmit = useCallback(async () => {
    if (schema) {
      const result = schema.safeParse(values);
      if (!result.success && result.error) {
        const newErrors: Record<string, string> = {};
        result.error.issues.forEach((issue) => {
          const fieldName = String(issue.path[0]);
          if (!newErrors[fieldName]) {
            newErrors[fieldName] = issue.message;
          }
        });
        setErrors(newErrors);
        // Mark all fields as touched
        const allTouched: Record<string, boolean> = {};
        fields.forEach((f) => {
          allTouched[f.name] = true;
        });
        setTouched(allTouched);
        const firstError = Object.values(newErrors)[0];
        if (firstError) {
          if (!screenReader) {
            warning();
          }
          announceAccessibility(firstError, { queue: true });
        }
        return;
      }
      if (result.data) {
        setErrors({});
        await onSubmit(result.data);
        if (!screenReader) {
          success();
        }
        announceAccessibility('Form submitted successfully.', { queue: true });
        return;
      }
    }

    // No schema - submit raw values
    await onSubmit(values as T);
    if (!screenReader) {
      success();
    }
    announceAccessibility('Form submitted successfully.', { queue: true });
  }, [fields, onSubmit, schema, screenReader, success, values, warning]);

  const handleReset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    announceAccessibility('Form reset.', { queue: true });
  }, [initialValues]);

  const getKeyboardType = (field: FormField): KeyboardTypeOptions => {
    if (field.keyboard) return field.keyboard;
    switch (field.type) {
      case 'email':
        return 'email-address';
      case 'number':
        return 'numeric';
      default:
        return 'default';
    }
  };

  const visibleFields = useMemo(() => fields.filter((f) => !f.hidden), [fields]);

  return (
    <VStack spacing={fieldSpacing} style={style}>
      <FormSummaryError errors={errors} onFieldPress={undefined} />

      {visibleFields.map((field) => {
        const value = values[field.name];
        const error = touched[field.name] ? errors[field.name] : undefined;

        // Custom render
        if (field.render) {
          return (
            <View key={field.name}>
              {field.render({ value, onChange: (v) => updateValue(field.name, v), error })}
            </View>
          );
        }

        // Switch field
        if (field.type === 'switch') {
          const switchLabel = field.icon ? (
            <View style={styles.switchLabelInline}>
              <Icon name={field.icon} size={18} color={theme.colors.text.secondary} />
              <Text variant="body" color={theme.colors.text.primary}>
                {field.label}
              </Text>
            </View>
          ) : (
            field.label
          );

          return (
            <FormSwitch
              key={field.name}
              label={switchLabel}
              description={field.helpText}
              value={!!value}
              onChange={(nextValue) => updateValue(field.name, nextValue)}
              error={error}
            />
          );
        }

        // Select/dropdown field
        if (field.type === 'select' && field.options) {
          const selectOptions = field.options.map((opt) =>
            typeof opt === 'string' ? { label: opt, value: opt } : opt
          );
          return (
            <View key={field.name}>
              <FormSelect
                label={field.label}
                value={value}
                options={selectOptions}
                onChange={(nextValue) => updateValue(field.name, nextValue)}
                error={error}
                placeholder={field.placeholder || 'Select...'}
              />
              {field.helpText && !error && (
                <Text
                  variant="caption"
                  color={theme.colors.text.tertiary}
                  style={{ marginTop: spacing[1] }}
                >
                  {field.helpText}
                </Text>
              )}
            </View>
          );
        }

        if (field.type === 'date') {
          return (
            <View key={field.name}>
              <FormDatePicker
                label={field.label}
                value={value ?? null}
                onChange={(nextValue) => updateValue(field.name, nextValue)}
                error={error}
                placeholder={field.placeholder || field.label}
              />
              {field.helpText && !error && (
                <Text
                  variant="caption"
                  color={theme.colors.text.tertiary}
                  style={{ marginTop: spacing[1] }}
                >
                  {field.helpText}
                </Text>
              )}
            </View>
          );
        }

        if (field.type === 'textarea') {
          return (
            <FormTextArea
              key={field.name}
              label={field.label}
              value={value !== undefined ? String(value) : ''}
              onChangeText={(text) => updateValue(field.name, text)}
              placeholder={field.placeholder || field.label}
              error={error}
              hint={field.helpText}
            />
          );
        }

        // Text/email/password/number
        return (
          <FormInput
            key={field.name}
            label={field.label}
            value={value !== undefined ? String(value) : ''}
            onChangeText={(text) => {
              if (field.type === 'number') {
                const num = parseFloat(text);
                updateValue(field.name, isNaN(num) ? '' : num);
              } else {
                updateValue(field.name, text);
              }
            }}
            placeholder={field.placeholder || field.label}
            keyboardType={getKeyboardType(field)}
            type={
              field.type === 'email'
                ? 'email'
                : field.type === 'password'
                  ? 'password'
                  : field.type === 'number'
                    ? 'number'
                    : 'text'
            }
            secureTextEntry={field.type === 'password'}
            showPasswordToggle={field.type === 'password'}
            error={error}
            hint={field.helpText}
            leftIcon={
              field.icon ? (
                <Icon name={field.icon} size="sm" color={theme.colors.text.tertiary} />
              ) : undefined
            }
          />
        );
      })}

      {/* Buttons */}
      <View style={[styles.buttonRow, stackActions && styles.buttonColumn]}>
        {showReset && (
          <Button
            variant="outline"
            onPress={handleReset}
            style={{ flex: stackActions ? undefined : 1 }}
          >
            {resetLabel}
          </Button>
        )}
        <Button
          onPress={() => {
            if (!screenReader) {
              selection();
            }
            handleSubmit();
          }}
          loading={loading}
          style={{ flex: stackActions ? undefined : showReset ? 2 : 1 }}
        >
          {submitLabel}
        </Button>
      </View>
    </VStack>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  switchLabelInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[2],
  },
  buttonColumn: {
    flexDirection: 'column',
  },
});

export default FormBuilder;
