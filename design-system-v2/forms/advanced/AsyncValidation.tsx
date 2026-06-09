/**
 * @fileoverview Async Validation Component
 * @module AsyncValidation
 *
 * Provides asynchronous validation functionality with server-side checks,
 * debouncing, caching, and retry mechanisms.
 *
 * @example
 * ```tsx
 * <AsyncValidation
 *   value={email}
 *   validators={[
 *     {
 *       name: 'emailAvailable',
 *       validate: async (value) => {
 *         const available = await api.checkEmailAvailability(value);
 *         return available ? null : 'Email already taken';
 *       },
 *       debounce: 500
 *     }
 *   ]}
 *   onValidationComplete={(results) => log.info(results)}
 * />
 * ```
 */

import { logger } from '../../../shared/logger';

const log = logger.child('AsyncValidation');

import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
  useMemo,
  useImperativeHandle,
} from 'react';
import { View, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from '../../components/Text';
import { Icon } from '../../components/Icon';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { withOpacity } from '../../utils/colorUtils';

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface AsyncValidator {
  name: string;
  validate: (value: any, context?: any) => Promise<string | null>;
  debounce?: number;
  cache?: boolean;
  cacheTimeout?: number;
  retries?: number;
  retryDelay?: number;
  abortOnChange?: boolean;
  showLoading?: boolean;
  showError?: boolean;
  priority?: number;
  condition?: (value: any, context?: any) => boolean;
}

export interface ValidationResult {
  name: string;
  status: 'pending' | 'validating' | 'success' | 'error' | 'cancelled';
  error?: string;
  timestamp: Date;
  duration?: number;
  cached?: boolean;
}

export interface AsyncValidationProps {
  value: any;
  validators: AsyncValidator[];
  context?: any;
  onChange?: (value: any) => void;
  onValidationStart?: () => void;
  onValidationComplete?: (results: ValidationResult[]) => void;
  onError?: (errors: string[]) => void;
  trigger?: 'change' | 'blur' | 'submit' | 'manual';
  enabled?: boolean;
  showStatus?: boolean;
  showAllErrors?: boolean;
  validateOnMount?: boolean;
  clearErrorsOnChange?: boolean;
  successMessage?: string;
  loadingMessage?: string;
  style?: any;
}

export interface AsyncValidationRef {
  validate: () => Promise<void>;
  clearValidation: () => void;
  isValidating: boolean;
  results: ValidationResult[];
}

export interface ValidationCache {
  key: string;
  result: string | null;
  timestamp: Date;
}

// ============================================================================
// Validation Queue Manager
// ============================================================================

class ValidationQueue {
  private queue: Map<string, AbortController> = new Map();
  private cache: Map<string, ValidationCache> = new Map();
  private retryTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  /**
   * Add validation to queue
   */
  add(name: string, controller: AbortController): void {
    // Abort existing validation for this validator
    const existing = this.queue.get(name);
    if (existing) {
      existing.abort();
    }
    this.queue.set(name, controller);
  }

  /**
   * Remove validation from queue
   */
  remove(name: string): void {
    this.queue.delete(name);
    this.clearRetryTimer(name);
  }

  /**
   * Abort validation
   */
  abort(name: string): void {
    const controller = this.queue.get(name);
    if (controller) {
      controller.abort();
      this.remove(name);
    }
  }

  /**
   * Abort all validations
   */
  abortAll(): void {
    this.queue.forEach((controller) => controller.abort());
    this.queue.clear();
    this.retryTimers.forEach((timer) => clearTimeout(timer));
    this.retryTimers.clear();
  }

  /**
   * Get cached result
   */
  getCached(key: string, timeout: number): string | null | undefined {
    const cached = this.cache.get(key);
    if (!cached) return undefined;

    const age = Date.now() - cached.timestamp.getTime();
    if (age > timeout) {
      this.cache.delete(key);
      return undefined;
    }

    return cached.result;
  }

  /**
   * Set cached result
   */
  setCached(key: string, result: string | null): void {
    this.cache.set(key, {
      key,
      result,
      timestamp: new Date(),
    });
  }

  /**
   * Set retry timer
   */
  setRetryTimer(name: string, timer: ReturnType<typeof setTimeout>): void {
    this.clearRetryTimer(name);
    this.retryTimers.set(name, timer);
  }

  /**
   * Clear retry timer
   */
  clearRetryTimer(name: string): void {
    const timer = this.retryTimers.get(name);
    if (timer) {
      clearTimeout(timer);
      this.retryTimers.delete(name);
    }
  }

  /**
   * Clear all
   */
  clear(): void {
    this.abortAll();
    this.cache.clear();
  }
}

// ============================================================================
// Validation Status Component
// ============================================================================

interface ValidationStatusProps {
  results: ValidationResult[];
  showAllErrors: boolean;
  successMessage?: string;
  loadingMessage?: string;
  theme: any;
}

const ValidationStatus: React.FC<ValidationStatusProps> = ({
  results,
  showAllErrors,
  successMessage,
  loadingMessage,
  theme,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [results]);

  const validatingCount = results.filter((r) => r.status === 'validating').length;
  const errorResults = results.filter((r) => r.status === 'error' && r.error);
  const hasErrors = errorResults.length > 0;
  const allSuccess = results.length > 0 && results.every((r) => r.status === 'success');

  if (validatingCount > 0) {
    return (
      <Animated.View
        style={[
          styles.statusContainer,
          {
            opacity: fadeAnim,
            backgroundColor: withOpacity(theme.colors.interactive.primary, 0.06),
          },
        ]}
      >
        <ActivityIndicator size="small" color={theme.colors.interactive.primary} />
        <Text variant="caption" style={[styles.statusText, { color: theme.colors.text.secondary }]}>
          {loadingMessage || `Validating... (${validatingCount} checks)`}
        </Text>
      </Animated.View>
    );
  }

  if (hasErrors) {
    const errors = showAllErrors ? errorResults : errorResults.slice(0, 1);
    return (
      <Animated.View
        style={[
          styles.statusContainer,
          {
            opacity: fadeAnim,
            backgroundColor: withOpacity(theme.colors.semantic.error, 0.08),
          },
        ]}
      >
        <Icon name="alert-circle" size={16} color={theme.colors.semantic.error} />
        {errors.map((result, index) => (
          <Text
            key={`${result.name}-${index}`}
            variant="caption"
            style={[styles.errorText, { color: theme.colors.semantic.error }]}
          >
            {result.error}
          </Text>
        ))}
      </Animated.View>
    );
  }

  if (allSuccess && successMessage) {
    return (
      <Animated.View
        style={[
          styles.statusContainer,
          {
            opacity: fadeAnim,
            backgroundColor: withOpacity(theme.colors.semantic.success, 0.08),
          },
        ]}
      >
        <Icon name="check-circle" size={16} color={theme.colors.semantic.success} />
        <Text
          variant="caption"
          style={[styles.successText, { color: theme.colors.semantic.success }]}
        >
          {successMessage}
        </Text>
      </Animated.View>
    );
  }

  return null;
};

// ============================================================================
// Main AsyncValidation Component
// ============================================================================

export const AsyncValidation = React.forwardRef<AsyncValidationRef, AsyncValidationProps>(
  (
    {
      value,
      validators,
      context,
      onChange,
      onValidationStart,
      onValidationComplete,
      onError,
      trigger = 'change',
      enabled = true,
      showStatus = true,
      showAllErrors = false,
      validateOnMount = false,
      clearErrorsOnChange = true,
      successMessage,
      loadingMessage,
      style,
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { screenReader } = useAccessibilitySnapshot();
    const { success, warning } = useHaptic();
    const [results, setResults] = useState<ValidationResult[]>([]);
    const [isValidating, setIsValidating] = useState(false);

    const queue = useRef(new ValidationQueue()).current;
    const debounceTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
    const lastValue = useRef(value);
    const isMounted = useRef(true);
    const lastAnnouncement = useRef('');

    /**
     * Sort validators by priority
     */
    const sortedValidators = useMemo(() => {
      return [...validators].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    }, [validators]);

    /**
     * Generate cache key
     */
    const getCacheKey = useCallback((validator: AsyncValidator, value: any): string => {
      return `${validator.name}:${JSON.stringify(value)}`;
    }, []);

    /**
     * Perform single validation
     */
    const performValidation = useCallback(
      async (validator: AsyncValidator, validationValue: any): Promise<ValidationResult> => {
        const startTime = Date.now();
        const cacheKey = getCacheKey(validator, validationValue);

        // Check cache
        if (validator.cache) {
          const cached = queue.getCached(cacheKey, validator.cacheTimeout || 60000);
          if (cached !== undefined) {
            return {
              name: validator.name,
              status: cached ? 'error' : 'success',
              error: cached || undefined,
              timestamp: new Date(),
              cached: true,
            };
          }
        }

        // Check condition
        if (validator.condition && !validator.condition(validationValue, context)) {
          return {
            name: validator.name,
            status: 'success',
            timestamp: new Date(),
          };
        }

        // Create abort controller
        const controller = new AbortController();
        queue.add(validator.name, controller);

        // Update status to validating
        setResults((prev) => {
          const updated = [...prev];
          const index = updated.findIndex((r) => r.name === validator.name);
          const newResult: ValidationResult = {
            name: validator.name,
            status: 'validating',
            timestamp: new Date(),
          };
          if (index >= 0) {
            updated[index] = newResult;
          } else {
            updated.push(newResult);
          }
          return updated;
        });

        let attempts = 0;
        const maxAttempts = validator.retries || 0;

        const attemptValidation = async (): Promise<string | null> => {
          try {
            const result = await validator.validate(validationValue, context);

            // Cache result
            if (validator.cache) {
              queue.setCached(cacheKey, result);
            }

            return result;
          } catch (error) {
            if ((error as any).name === 'AbortError') {
              throw error;
            }

            attempts++;
            if (attempts <= maxAttempts) {
              await new Promise((resolve) => {
                const timer = setTimeout(resolve, validator.retryDelay || 1000);
                queue.setRetryTimer(validator.name, timer);
              });
              return attemptValidation();
            }

            throw error;
          }
        };

        try {
          const error = await attemptValidation();
          queue.remove(validator.name);

          return {
            name: validator.name,
            status: error ? 'error' : 'success',
            error: error || undefined,
            timestamp: new Date(),
            duration: Date.now() - startTime,
          };
        } catch (error) {
          queue.remove(validator.name);

          if ((error as any).name === 'AbortError') {
            return {
              name: validator.name,
              status: 'cancelled',
              timestamp: new Date(),
              duration: Date.now() - startTime,
            };
          }

          return {
            name: validator.name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Validation failed',
            timestamp: new Date(),
            duration: Date.now() - startTime,
          };
        }
      },
      [context, getCacheKey, queue]
    );

    /**
     * Run validations
     */
    const runValidations = useCallback(
      async (validationValue: any) => {
        if (!enabled || !isMounted.current) return;

        setIsValidating(true);
        onValidationStart?.();

        const validationResults: ValidationResult[] = [];

        // Run validators in sequence (respecting priority)
        for (const validator of sortedValidators) {
          if (!isMounted.current) break;

          // Check if value changed during validation
          if (validator.abortOnChange && validationValue !== lastValue.current) {
            queue.abort(validator.name);
            validationResults.push({
              name: validator.name,
              status: 'cancelled',
              timestamp: new Date(),
            });
            continue;
          }

          const result = await performValidation(validator, validationValue);
          validationResults.push(result);

          // Update results incrementally
          if (isMounted.current) {
            setResults((prev) => {
              const updated = [...prev];
              const index = updated.findIndex((r) => r.name === result.name);
              if (index >= 0) {
                updated[index] = result;
              } else {
                updated.push(result);
              }
              return updated;
            });
          }
        }

        if (isMounted.current) {
          setIsValidating(false);
          setResults(validationResults);
          onValidationComplete?.(validationResults);

          // Call onError if there are errors
          const errors = validationResults
            .filter((r) => r.status === 'error' && r.error)
            .map((r) => r.error!);
          if (errors.length > 0) {
            onError?.(errors);
            const message = errors.join('. ');
            if (message !== lastAnnouncement.current) {
              if (!screenReader) {
                warning();
              }
              announceAccessibility(message, { queue: true });
              lastAnnouncement.current = message;
            }
          } else if (successMessage) {
            if (successMessage !== lastAnnouncement.current) {
              if (!screenReader) {
                success();
              }
              announceAccessibility(successMessage, { queue: true });
              lastAnnouncement.current = successMessage;
            }
          }
        }
      },
      [
        enabled,
        sortedValidators,
        performValidation,
        onValidationStart,
        onValidationComplete,
        onError,
        screenReader,
        success,
        successMessage,
        warning,
        queue,
      ]
    );

    /**
     * Debounced validation for specific validator
     */
    const debouncedValidation = useCallback(
      (validationValue: any) => {
        // Clear existing timers
        debounceTimers.current.forEach((timer) => clearTimeout(timer));
        debounceTimers.current.clear();

        // Abort in-flight validations if configured
        sortedValidators.forEach((validator) => {
          if (validator.abortOnChange) {
            queue.abort(validator.name);
          }
        });

        // Run once using the largest validator debounce to avoid duplicate full runs.
        const debounceDelay = sortedValidators.reduce(
          (max, validator) => Math.max(max, validator.debounce || 0),
          0
        );

        const timer = setTimeout(() => {
          runValidations(validationValue);
        }, debounceDelay);
        debounceTimers.current.set('validation', timer);
      },
      [sortedValidators, runValidations, queue]
    );

    /**
     * Handle value change
     */
    useEffect(() => {
      if (trigger !== 'change' || !enabled) return;

      if (clearErrorsOnChange && value !== lastValue.current) {
        setResults((prev) =>
          prev.map((r) => ({
            ...r,
            status: 'pending' as const,
            error: undefined,
          }))
        );
      }

      lastValue.current = value;
      onChange?.(value);
      debouncedValidation(value);

      return () => {
        debounceTimers.current.forEach((timer) => clearTimeout(timer));
        debounceTimers.current.clear();
      };
    }, [value, trigger, enabled, clearErrorsOnChange, debouncedValidation]);

    /**
     * Validate on mount
     */
    useEffect(() => {
      if (validateOnMount && enabled) {
        runValidations(value);
      }

      return () => {
        isMounted.current = false;
        queue.clear();
        debounceTimers.current.forEach((timer) => clearTimeout(timer));
        debounceTimers.current.clear();
      };
    }, []);

    /**
     * Manual validation trigger
     */
    const validate = useCallback(() => {
      return runValidations(value);
    }, [runValidations, value]);

    /**
     * Clear validation results
     */
    const clearValidation = useCallback(() => {
      queue.abortAll();
      setResults([]);
      setIsValidating(false);
      lastAnnouncement.current = '';
    }, [queue]);

    // Expose methods via ref if needed
    useImperativeHandle(
      ref,
      () => ({
        validate,
        clearValidation,
        isValidating,
        results,
      }),
      [validate, clearValidation, isValidating, results]
    );

    return (
      <View style={[styles.container, style]}>
        {showStatus && (
          <ValidationStatus
            results={results}
            showAllErrors={showAllErrors}
            successMessage={successMessage}
            loadingMessage={loadingMessage}
            theme={theme}
          />
        )}
      </View>
    );
  }
);

AsyncValidation.displayName = 'AsyncValidation';

// ============================================================================
// Hook for Async Validation
// ============================================================================

export const useAsyncValidation = (
  validators: AsyncValidator[],
  options?: Partial<AsyncValidationProps>
) => {
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const queue = useRef(new ValidationQueue()).current;

  const validate = useCallback(
    async (value: any, context?: any) => {
      setIsValidating(true);
      const validationResults: ValidationResult[] = [];

      for (const validator of validators) {
        const controller = new AbortController();
        queue.add(validator.name, controller);

        try {
          const error = await validator.validate(value, context);
          validationResults.push({
            name: validator.name,
            status: error ? 'error' : 'success',
            error: error || undefined,
            timestamp: new Date(),
          });
        } catch (error) {
          validationResults.push({
            name: validator.name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Validation failed',
            timestamp: new Date(),
          });
        }

        queue.remove(validator.name);
      }

      setResults(validationResults);
      setIsValidating(false);
      return validationResults;
    },
    [validators, queue]
  );

  const clearValidation = useCallback(() => {
    queue.clear();
    setResults([]);
    setIsValidating(false);
  }, [queue]);

  useEffect(() => {
    return () => {
      queue.clear();
    };
  }, [queue]);

  return {
    validate,
    clearValidation,
    results,
    isValidating,
    hasErrors: results.some((r) => r.status === 'error'),
    errors: results.filter((r) => r.status === 'error' && r.error).map((r) => r.error!),
  };
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
  },
  statusText: {
    marginLeft: 8,
    flex: 1,
  },
  errorText: {
    marginLeft: 8,
    flex: 1,
  },
  successText: {
    marginLeft: 8,
    flex: 1,
  },
});

export default AsyncValidation;
