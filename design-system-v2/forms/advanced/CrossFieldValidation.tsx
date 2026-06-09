/**
 * @fileoverview Cross-field Validation Component
 * @module CrossFieldValidation
 *
 * Provides validation across multiple fields with complex rules,
 * field dependencies, and real-time validation.
 *
 * @example
 * ```tsx
 * <CrossFieldValidation
 *   fields={['password', 'confirmPassword']}
 *   rules={[
 *     {
 *       name: 'passwordMatch',
 *       fields: ['password', 'confirmPassword'],
 *       validate: (values) => {
 *         return values.password === values.confirmPassword
 *           ? null
 *           : 'Passwords do not match';
 *       }
 *     }
 *   ]}
 *   formData={formData}
 * />
 * ```
 */

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useImperativeHandle,
  useRef,
} from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from '../../components/Text';
import { Icon } from '../../components/Icon';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { withOpacity } from '../../utils/colorUtils';

import { parseDateInput } from '../../../localization';

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ValidationOperator =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'contains'
  | 'notContains'
  | 'matches'
  | 'custom';

export interface CrossFieldRule {
  name: string;
  fields: string[];
  validate: (values: Record<string, any>, formData: Record<string, any>) => string | null;
  dependsOn?: string[];
  condition?: (formData: Record<string, any>) => boolean;
  severity?: 'error' | 'warning' | 'info';
  debounce?: number;
  trigger?: 'change' | 'blur' | 'submit';
  message?: string;
}

export interface FieldComparison {
  field1: string;
  field2: string;
  operator: ValidationOperator;
  message?: string;
  transform?: (value: any) => any;
}

export interface ValidationError {
  rule: string;
  fields: string[];
  message: string;
  severity: 'error' | 'warning' | 'info';
  timestamp: Date;
}

export interface CrossFieldValidationProps {
  rules: CrossFieldRule[];
  formData: Record<string, any>;
  comparisons?: FieldComparison[];
  onValidation?: (errors: ValidationError[]) => void;
  onFieldError?: (field: string, error: string | null) => void;
  validateOnMount?: boolean;
  validateOnChange?: boolean;
  showErrors?: boolean;
  errorPlacement?: 'inline' | 'grouped' | 'field';
  enabled?: boolean;
  style?: any;
}

export interface CrossFieldValidationRef {
  validate: () => ValidationError[];
  clearValidation: () => void;
  errors: ValidationError[];
}

// ============================================================================
// Validation Engine
// ============================================================================

class CrossFieldValidator {
  private debounceTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  /**
   * Validate a single rule
   */
  validateRule(rule: CrossFieldRule, formData: Record<string, any>): ValidationError | null {
    // Check condition
    if (rule.condition && !rule.condition(formData)) {
      return null;
    }

    // Extract field values
    const fieldValues: Record<string, any> = {};
    for (const field of rule.fields) {
      fieldValues[field] = this.getFieldValue(field, formData);
    }

    // Run validation
    const error = rule.validate(fieldValues, formData);
    if (!error) return null;

    return {
      rule: rule.name,
      fields: rule.fields,
      message: rule.message || error,
      severity: rule.severity || 'error',
      timestamp: new Date(),
    };
  }

  /**
   * Validate field comparison
   */
  validateComparison(
    comparison: FieldComparison,
    formData: Record<string, any>
  ): ValidationError | null {
    let value1 = this.getFieldValue(comparison.field1, formData);
    let value2 = this.getFieldValue(comparison.field2, formData);

    if (comparison.transform) {
      value1 = comparison.transform(value1);
      value2 = comparison.transform(value2);
    }

    const isValid = this.compareValues(value1, value2, comparison.operator);
    if (isValid) return null;

    const message =
      comparison.message ||
      this.getDefaultMessage(comparison.field1, comparison.field2, comparison.operator);

    return {
      rule: `comparison_${comparison.field1}_${comparison.field2}`,
      fields: [comparison.field1, comparison.field2],
      message,
      severity: 'error',
      timestamp: new Date(),
    };
  }

  /**
   * Get nested field value
   */
  private getFieldValue(field: string, formData: Record<string, any>): any {
    const keys = field.split('.');
    let value: any = formData;

    for (const key of keys) {
      if (value == null) return undefined;
      value = value[key];
    }

    return value;
  }

  /**
   * Compare two values based on operator
   */
  private compareValues(value1: any, value2: any, operator: ValidationOperator): boolean {
    switch (operator) {
      case 'equals':
        return value1 === value2;
      case 'notEquals':
        return value1 !== value2;
      case 'greaterThan':
        return Number(value1) > Number(value2);
      case 'lessThan':
        return Number(value1) < Number(value2);
      case 'greaterThanOrEqual':
        return Number(value1) >= Number(value2);
      case 'lessThanOrEqual':
        return Number(value1) <= Number(value2);
      case 'contains':
        return String(value1).includes(String(value2));
      case 'notContains':
        return !String(value1).includes(String(value2));
      case 'matches':
        try {
          const regex = new RegExp(String(value2));
          return regex.test(String(value1));
        } catch {
          return false;
        }
      case 'custom':
        // Custom validation should be handled in the validate function
        return true;
      default:
        return false;
    }
  }

  /**
   * Get default error message for comparison
   */
  private getDefaultMessage(field1: string, field2: string, operator: ValidationOperator): string {
    const field1Name = this.formatFieldName(field1);
    const field2Name = this.formatFieldName(field2);

    switch (operator) {
      case 'equals':
        return `${field1Name} must equal ${field2Name}`;
      case 'notEquals':
        return `${field1Name} must not equal ${field2Name}`;
      case 'greaterThan':
        return `${field1Name} must be greater than ${field2Name}`;
      case 'lessThan':
        return `${field1Name} must be less than ${field2Name}`;
      case 'greaterThanOrEqual':
        return `${field1Name} must be greater than or equal to ${field2Name}`;
      case 'lessThanOrEqual':
        return `${field1Name} must be less than or equal to ${field2Name}`;
      case 'contains':
        return `${field1Name} must contain ${field2Name}`;
      case 'notContains':
        return `${field1Name} must not contain ${field2Name}`;
      case 'matches':
        return `${field1Name} must match pattern in ${field2Name}`;
      default:
        return `Validation failed for ${field1Name} and ${field2Name}`;
    }
  }

  /**
   * Format field name for display
   */
  private formatFieldName(field: string): string {
    return field
      .split('.')
      .pop()!
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  /**
   * Clear debounce timer for rule
   */
  clearDebounce(ruleName: string): void {
    const timer = this.debounceTimers.get(ruleName);
    if (timer) {
      clearTimeout(timer);
      this.debounceTimers.delete(ruleName);
    }
  }

  /**
   * Set debounce timer for rule
   */
  setDebounce(ruleName: string, callback: () => void, delay: number): void {
    this.clearDebounce(ruleName);
    const timer = setTimeout(callback, delay);
    this.debounceTimers.set(ruleName, timer);
  }

  /**
   * Clear all timers
   */
  clearAll(): void {
    this.debounceTimers.forEach((timer) => clearTimeout(timer));
    this.debounceTimers.clear();
  }
}

// ============================================================================
// Error Display Component
// ============================================================================

interface ErrorDisplayProps {
  errors: ValidationError[];
  placement: 'inline' | 'grouped' | 'field';
  fieldFilter?: string;
  isDark: boolean;
  theme: any;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  errors,
  placement,
  fieldFilter,
  isDark,
  theme,
}) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: errors.length > 0 ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [errors.length]);

  const filteredErrors = fieldFilter
    ? errors.filter((e) => e.fields.includes(fieldFilter))
    : errors;

  if (filteredErrors.length === 0) return null;

  const groupedErrors =
    placement === 'grouped'
      ? filteredErrors.reduce(
          (acc, error) => {
            const key = error.fields.join(',');
            if (!acc[key]) acc[key] = [];
            acc[key].push(error);
            return acc;
          },
          {} as Record<string, ValidationError[]>
        )
      : { default: filteredErrors };

  const getIcon = (severity: string) => {
    switch (severity) {
      case 'warning':
        return <Icon name="alert-triangle" size={14} color={theme.colors.semantic.warning} />;
      case 'info':
        return <Icon name="info" size={14} color={theme.colors.semantic.info} />;
      default:
        return <Icon name="alert-circle" size={14} color={theme.colors.semantic.error} />;
    }
  };

  const getColor = (severity: string) => {
    switch (severity) {
      case 'warning':
        return theme.colors.semantic.warning;
      case 'info':
        return theme.colors.semantic.info;
      default:
        return theme.colors.semantic.error;
    }
  };

  return (
    <Animated.View style={[styles.errorContainer, { opacity: fadeAnim }]}>
      {Object.entries(groupedErrors).map(([key, groupErrors]) => (
        <View
          key={key}
          style={[
            styles.errorGroup,
            placement === 'grouped' && styles.errorGroupBordered,
            {
              borderColor: withOpacity(theme.colors.border.primary, isDark ? 0.5 : 0.4),
              backgroundColor:
                placement === 'grouped'
                  ? withOpacity(theme.colors.surface.secondary, isDark ? 0.7 : 0.9)
                  : 'transparent',
            },
          ]}
        >
          {placement === 'grouped' && key !== 'default' && (
            <Text
              variant="caption"
              style={[styles.errorGroupTitle, { color: theme.colors.text.secondary }]}
            >
              Fields:{' '}
              {(groupErrors[0]?.fields ?? [])
                .map((f) =>
                  f
                    .split('.')
                    .pop()
                    ?.replace(/([A-Z])/g, ' $1')
                    .trim()
                )
                .join(', ')}
            </Text>
          )}
          {groupErrors.map((error, index) => (
            <View
              key={`${error.rule}-${index}`}
              style={[
                styles.errorItem,
                {
                  backgroundColor: withOpacity(getColor(error.severity), 0.08),
                },
              ]}
            >
              {getIcon(error.severity)}
              <Text
                variant="caption"
                style={[styles.errorText, { color: getColor(error.severity) }]}
              >
                {error.message}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </Animated.View>
  );
};

// ============================================================================
// Main CrossFieldValidation Component
// ============================================================================

export const CrossFieldValidation = React.forwardRef<
  CrossFieldValidationRef,
  CrossFieldValidationProps
>(
  (
    {
      rules,
      formData,
      comparisons = [],
      onValidation,
      onFieldError,
      validateOnMount = false,
      validateOnChange = true,
      showErrors = true,
      errorPlacement = 'inline',
      enabled = true,
      style,
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { warning } = useHaptic();
    const [errors, setErrors] = useState<ValidationError[]>([]);
    const validator = useMemo(() => new CrossFieldValidator(), []);
    const lastAnnouncement = useRef('');
    const isDark = theme.isDark;

    const emitValidation = useCallback(
      (validationErrors: ValidationError[]) => {
        onValidation?.(validationErrors);

        if (!onFieldError) return;

        const fieldErrorMap: Record<string, string[]> = {};
        validationErrors.forEach((validationError) => {
          validationError.fields.forEach((field) => {
            if (!fieldErrorMap[field]) {
              fieldErrorMap[field] = [];
            }
            fieldErrorMap[field].push(validationError.message);
          });
        });

        const allFields = new Set([
          ...rules.flatMap((rule) => rule.fields),
          ...comparisons.flatMap((comparison) => [comparison.field1, comparison.field2]),
        ]);

        allFields.forEach((field) => {
          const fieldErrors = fieldErrorMap[field];
          onFieldError(field, fieldErrors ? fieldErrors.join(', ') : null);
        });
      },
      [onValidation, onFieldError, rules, comparisons]
    );

    /**
     * Validate all rules and comparisons
     */
    const validate = useCallback(() => {
      if (!enabled) return [];

      const validationErrors: ValidationError[] = [];

      // Validate rules
      for (const rule of rules) {
        const error = validator.validateRule(rule, formData);
        if (error) {
          validationErrors.push(error);
        }
      }

      // Validate comparisons
      for (const comparison of comparisons) {
        const error = validator.validateComparison(comparison, formData);
        if (error) {
          validationErrors.push(error);
        }
      }

      setErrors(validationErrors);
      emitValidation(validationErrors);

      return validationErrors;
    }, [enabled, rules, comparisons, formData, validator, emitValidation]);

    /**
     * Validate with debounce
     */
    const validateWithDebounce = useCallback(() => {
      const rulesWithDebounce = rules.filter((r) => r.debounce);
      const rulesWithoutDebounce = rules.filter((r) => !r.debounce);

      // Validate rules without debounce immediately
      const immediateErrors: ValidationError[] = [];
      for (const rule of rulesWithoutDebounce) {
        const error = validator.validateRule(rule, formData);
        if (error) {
          immediateErrors.push(error);
        }
      }

      // Validate comparisons (no debounce)
      for (const comparison of comparisons) {
        const error = validator.validateComparison(comparison, formData);
        if (error) {
          immediateErrors.push(error);
        }
      }

      // Update errors with immediate results
      setErrors((prev) => {
        const debouncedRuleNames = rulesWithDebounce.map((r) => r.name);
        const filteredPrev = prev.filter((e) => debouncedRuleNames.includes(e.rule));
        const nextErrors = [...filteredPrev, ...immediateErrors];
        emitValidation(nextErrors);
        return nextErrors;
      });

      // Schedule debounced validations
      for (const rule of rulesWithDebounce) {
        validator.setDebounce(
          rule.name,
          () => {
            const error = validator.validateRule(rule, formData);
            setErrors((prev) => {
              const filtered = prev.filter((e) => e.rule !== rule.name);
              const nextErrors = error ? [...filtered, error] : filtered;
              emitValidation(nextErrors);
              return nextErrors;
            });
          },
          rule.debounce!
        );
      }
    }, [rules, comparisons, formData, validator, emitValidation]);

    /**
     * Validate on form data change
     */
    useEffect(() => {
      if (validateOnChange && enabled) {
        validateWithDebounce();
      }

      return () => {
        validator.clearAll();
      };
    }, [formData, validateOnChange, enabled, validateWithDebounce]);

    /**
     * Validate on mount
     */
    useEffect(() => {
      if (validateOnMount && enabled) {
        validate();
      }
    }, [validateOnMount, enabled, validate]);

    /**
     * Clear validation
     */
    const clearValidation = useCallback(() => {
      setErrors([]);
      validator.clearAll();
      if (onFieldError) {
        const allFields = new Set([
          ...rules.flatMap((r) => r.fields),
          ...comparisons.flatMap((c) => [c.field1, c.field2]),
        ]);
        allFields.forEach((field) => {
          onFieldError(field, null);
        });
      }
    }, [validator, rules, comparisons, onFieldError]);

    useEffect(() => {
      if (errors.length === 0) {
        lastAnnouncement.current = '';
        return;
      }

      const announcement = errors.map((item) => item.message).join('. ');
      if (announcement !== lastAnnouncement.current) {
        if (!screenReader) {
          warning();
        }
        announceAccessibility(announcement, { queue: true });
        lastAnnouncement.current = announcement;
      }
    }, [errors, screenReader, warning]);

    // Expose methods via ref if needed
    useImperativeHandle(
      ref,
      () => ({
        validate,
        clearValidation,
        errors,
      }),
      [validate, clearValidation, errors]
    );

    if (!showErrors) return null;

    return (
      <View style={[styles.container, style]}>
        <ErrorDisplay errors={errors} placement={errorPlacement} isDark={isDark} theme={theme} />
      </View>
    );
  }
);

CrossFieldValidation.displayName = 'CrossFieldValidation';

// ============================================================================
// Preset Validation Rules
// ============================================================================

export const presetRules = {
  /**
   * Password confirmation rule
   */
  passwordMatch: (
    passwordField = 'password',
    confirmField = 'confirmPassword'
  ): CrossFieldRule => ({
    name: 'passwordMatch',
    fields: [passwordField, confirmField],
    validate: (values) => {
      if (!values[passwordField] || !values[confirmField]) {
        return null; // Don't validate if fields are empty
      }
      return values[passwordField] === values[confirmField] ? null : 'Passwords do not match';
    },
    severity: 'error',
  }),

  /**
   * Date range rule
   */
  dateRange: (startField = 'startDate', endField = 'endDate'): CrossFieldRule => ({
    name: 'dateRange',
    fields: [startField, endField],
    validate: (values) => {
      const start = parseDateInput(values[startField]);
      const end = parseDateInput(values[endField]);

      if (!values[startField] || !values[endField]) {
        return null;
      }

      return start <= end ? null : 'End date must be after start date';
    },
    severity: 'error',
  }),

  /**
   * Number range rule
   */
  numberRange: (minField = 'min', maxField = 'max'): CrossFieldRule => ({
    name: 'numberRange',
    fields: [minField, maxField],
    validate: (values) => {
      const min = Number(values[minField]);
      const max = Number(values[maxField]);

      if (isNaN(min) || isNaN(max)) {
        return null;
      }

      return min <= max ? null : 'Maximum must be greater than minimum';
    },
    severity: 'error',
  }),

  /**
   * Email confirmation rule
   */
  emailMatch: (emailField = 'email', confirmField = 'confirmEmail'): CrossFieldRule => ({
    name: 'emailMatch',
    fields: [emailField, confirmField],
    validate: (values) => {
      if (!values[emailField] || !values[confirmField]) {
        return null;
      }

      const email1 = String(values[emailField]).toLowerCase();
      const email2 = String(values[confirmField]).toLowerCase();

      return email1 === email2 ? null : 'Email addresses do not match';
    },
    severity: 'error',
  }),

  /**
   * Conditional required rule
   */
  conditionalRequired: (
    triggerField: string,
    requiredField: string,
    triggerValue: any
  ): CrossFieldRule => ({
    name: `conditionalRequired_${triggerField}_${requiredField}`,
    fields: [triggerField, requiredField],
    validate: (values) => {
      if (values[triggerField] === triggerValue && !values[requiredField]) {
        return `${requiredField} is required when ${triggerField} is ${triggerValue}`;
      }
      return null;
    },
    severity: 'error',
  }),

  /**
   * Sum validation rule
   */
  sumEquals: (fields: string[], targetValue: number): CrossFieldRule => ({
    name: `sumEquals_${fields.join('_')}`,
    fields,
    validate: (values) => {
      const sum = fields.reduce((acc, field) => {
        const value = Number(values[field]) || 0;
        return acc + value;
      }, 0);

      return sum === targetValue
        ? null
        : `Sum of fields must equal ${targetValue} (current: ${sum})`;
    },
    severity: 'error',
  }),
};

// ============================================================================
// Hook for Cross-field Validation
// ============================================================================

export const useCrossFieldValidation = (
  rules: CrossFieldRule[],
  comparisons?: FieldComparison[]
) => {
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const validator = useMemo(() => new CrossFieldValidator(), []);

  const validate = useCallback(
    (formData: Record<string, any>) => {
      const validationErrors: ValidationError[] = [];

      for (const rule of rules) {
        const error = validator.validateRule(rule, formData);
        if (error) {
          validationErrors.push(error);
        }
      }

      if (comparisons) {
        for (const comparison of comparisons) {
          const error = validator.validateComparison(comparison, formData);
          if (error) {
            validationErrors.push(error);
          }
        }
      }

      setErrors(validationErrors);
      return validationErrors;
    },
    [rules, comparisons, validator]
  );

  const clearValidation = useCallback(() => {
    setErrors([]);
    validator.clearAll();
  }, [validator]);

  useEffect(() => {
    return () => {
      validator.clearAll();
    };
  }, [validator]);

  return {
    validate,
    clearValidation,
    errors,
    hasErrors: errors.length > 0,
    getFieldErrors: (field: string) => errors.filter((e) => e.fields.includes(field)),
  };
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  errorContainer: {
    borderRadius: 8,
  },
  errorGroup: {
    marginBottom: 8,
  },
  errorGroupBordered: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
  },
  errorGroupTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  errorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  errorText: {
    marginLeft: 6,
    flex: 1,
  },
});

export default CrossFieldValidation;
