/**
 * @fileoverview Conditional Fields Component for Dynamic Form Logic
 * @module ConditionalFields
 *
 * Provides advanced conditional field rendering based on complex logic,
 * supporting AND, OR, NOT operators and nested conditions.
 *
 * @example
 * ```tsx
 * <ConditionalFields
 *   conditions={{
 *     showAddress: {
 *       type: 'AND',
 *       rules: [
 *         { field: 'country', operator: 'equals', value: 'US' },
 *         { field: 'age', operator: 'greaterThan', value: 18 }
 *       ]
 *     }
 *   }}
 *   formData={formData}
 * >
 *   {(show) => show.showAddress && <AddressFields />}
 * </ConditionalFields>
 * ```
 */

import { logger } from '../../../shared/logger';

const log = logger.child('ConditionalFields');

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { useFormContext } from '../FormProvider';
import { useAccessibilitySnapshot } from '../../hooks/accessibilityShared';

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ComparisonOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'in'
  | 'notIn'
  | 'between'
  | 'regex'
  | 'empty'
  | 'notEmpty'
  | 'truthy'
  | 'falsy';

export type LogicalOperator = 'AND' | 'OR' | 'NOT' | 'XOR';

export interface ConditionRule {
  field: string;
  operator: ComparisonOperator;
  value?: any;
  transform?: (value: any) => any;
  caseSensitive?: boolean;
}

export interface ConditionGroup {
  type: LogicalOperator;
  rules: (ConditionRule | ConditionGroup)[];
  name?: string;
}

export interface ConditionalFieldsProps {
  conditions: Record<string, ConditionGroup | ConditionRule>;
  formData?: Record<string, any>;
  children: (
    visibility: Record<string, boolean>,
    dependencies: Record<string, any>
  ) => React.ReactNode;
  onConditionChange?: (conditions: Record<string, boolean>) => void;
  animateChanges?: boolean;
  animationDuration?: number;
  validateDependencies?: boolean;
  debug?: boolean;
}

export interface FieldDependency {
  source: string;
  target: string;
  type: 'value' | 'visibility' | 'validation';
  transform?: (value: any) => any;
}

export interface ValidationRule {
  condition: ConditionGroup | ConditionRule;
  validator: (value: any, formData: Record<string, any>) => string | undefined;
  message?: string;
}

function useOptionalFormValues(): Record<string, any> | undefined {
  try {
    return useFormContext().values;
  } catch {
    return undefined;
  }
}

// ============================================================================
// Condition Evaluator
// ============================================================================

class ConditionEvaluator {
  private cache = new Map<string, boolean>();
  private debug: boolean;

  constructor(debug = false) {
    this.debug = debug;
  }

  /**
   * Evaluate a condition against form data
   */
  evaluate(condition: ConditionGroup | ConditionRule, formData: Record<string, any>): boolean {
    const cacheKey = JSON.stringify({ condition, formData });

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    let result: boolean;

    if (this.isConditionGroup(condition)) {
      result = this.evaluateGroup(condition, formData);
    } else {
      result = this.evaluateRule(condition, formData);
    }

    this.cache.set(cacheKey, result);

    if (this.debug) {
      log.info('Condition evaluation:', {
        condition,
        formData,
        result,
      });
    }

    return result;
  }

  /**
   * Clear evaluation cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Check if condition is a group
   */
  private isConditionGroup(condition: ConditionGroup | ConditionRule): condition is ConditionGroup {
    return 'type' in condition && 'rules' in condition;
  }

  /**
   * Evaluate a condition group
   */
  private evaluateGroup(group: ConditionGroup, formData: Record<string, any>): boolean {
    const results = group.rules.map((rule) => this.evaluate(rule, formData));

    switch (group.type) {
      case 'AND':
        return results.every((r) => r);
      case 'OR':
        return results.some((r) => r);
      case 'NOT':
        return !results[0];
      case 'XOR':
        return results.filter((r) => r).length === 1;
      default:
        return false;
    }
  }

  /**
   * Evaluate a single rule
   */
  private evaluateRule(rule: ConditionRule, formData: Record<string, any>): boolean {
    let fieldValue = this.getFieldValue(rule.field, formData);

    if (rule.transform) {
      fieldValue = rule.transform(fieldValue);
    }

    return this.compareValues(fieldValue, rule.operator, rule.value, rule.caseSensitive);
  }

  /**
   * Get nested field value from form data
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
   * Compare values based on operator
   */
  private compareValues(
    fieldValue: any,
    operator: ComparisonOperator,
    compareValue: any,
    caseSensitive = true
  ): boolean {
    // Handle string comparisons
    if (!caseSensitive && typeof fieldValue === 'string' && typeof compareValue === 'string') {
      fieldValue = fieldValue.toLowerCase();
      compareValue = compareValue.toLowerCase();
    }

    switch (operator) {
      case 'equals':
        return fieldValue === compareValue;
      case 'notEquals':
        return fieldValue !== compareValue;
      case 'contains':
        return String(fieldValue).includes(String(compareValue));
      case 'notContains':
        return !String(fieldValue).includes(String(compareValue));
      case 'startsWith':
        return String(fieldValue).startsWith(String(compareValue));
      case 'endsWith':
        return String(fieldValue).endsWith(String(compareValue));
      case 'greaterThan':
        return Number(fieldValue) > Number(compareValue);
      case 'lessThan':
        return Number(fieldValue) < Number(compareValue);
      case 'greaterThanOrEqual':
        return Number(fieldValue) >= Number(compareValue);
      case 'lessThanOrEqual':
        return Number(fieldValue) <= Number(compareValue);
      case 'in':
        return Array.isArray(compareValue) && compareValue.includes(fieldValue);
      case 'notIn':
        return Array.isArray(compareValue) && !compareValue.includes(fieldValue);
      case 'between':
        if (Array.isArray(compareValue) && compareValue.length === 2) {
          const [min, max] = compareValue;
          const num = Number(fieldValue);
          return num >= Number(min) && num <= Number(max);
        }
        return false;
      case 'regex':
        try {
          const regex = new RegExp(compareValue);
          return regex.test(String(fieldValue));
        } catch {
          return false;
        }
      case 'empty':
        return (
          fieldValue == null ||
          fieldValue === '' ||
          (Array.isArray(fieldValue) && fieldValue.length === 0) ||
          (typeof fieldValue === 'object' && Object.keys(fieldValue).length === 0)
        );
      case 'notEmpty':
        return !(
          fieldValue == null ||
          fieldValue === '' ||
          (Array.isArray(fieldValue) && fieldValue.length === 0) ||
          (typeof fieldValue === 'object' && Object.keys(fieldValue).length === 0)
        );
      case 'truthy':
        return !!fieldValue;
      case 'falsy':
        return !fieldValue;
      default:
        return false;
    }
  }
}

// ============================================================================
// Conditional Fields Component
// ============================================================================

export const ConditionalFields: React.FC<ConditionalFieldsProps> = ({
  conditions,
  formData,
  children,
  onConditionChange,
  validateDependencies = true,
  debug = false,
}) => {
  const contextValues = useOptionalFormValues();
  const effectiveFormData = formData ?? contextValues ?? {};
  const evaluator = useMemo(() => new ConditionEvaluator(debug), [debug]);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});

  /**
   * Evaluate all conditions
   */
  const evaluateConditions = useCallback(() => {
    const newVisibility: Record<string, boolean> = {};

    for (const [name, condition] of Object.entries(conditions)) {
      newVisibility[name] = evaluator.evaluate(condition, effectiveFormData);
    }

    return newVisibility;
  }, [conditions, effectiveFormData, evaluator]);

  /**
   * Extract field dependencies
   */
  const extractDependencies = useCallback((): Record<string, any> => {
    const dependencies: Record<string, any> = {};

    const extractFields = (condition: ConditionGroup | ConditionRule): string[] => {
      if ('field' in condition) {
        return [condition.field];
      }
      if ('rules' in condition) {
        return condition.rules.flatMap(extractFields);
      }
      return [];
    };

    for (const condition of Object.values(conditions)) {
      const fields = extractFields(condition);
      for (const field of fields) {
        const keys = field.split('.');
        let value: any = effectiveFormData;
        for (const key of keys) {
          if (value != null) {
            value = value[key];
          }
        }
        dependencies[field] = value;
      }
    }

    return dependencies;
  }, [conditions, effectiveFormData]);

  /**
   * Handle visibility changes
   */
  useEffect(() => {
    const newVisibility = evaluateConditions();
    setVisibility((prev) => {
      const hasChanges = Object.keys(newVisibility).some((key) => newVisibility[key] !== prev[key]);
      if (hasChanges) {
        onConditionChange?.(newVisibility);
        return newVisibility;
      }
      return prev;
    });
  }, [evaluateConditions, onConditionChange]);

  const dependencies = validateDependencies ? extractDependencies() : {};

  return <>{children(visibility, dependencies)}</>;
};

// ============================================================================
// Conditional Field Wrapper Component
// ============================================================================

interface ConditionalFieldWrapperProps {
  condition: ConditionGroup | ConditionRule;
  formData: Record<string, any>;
  children: React.ReactNode;
  animate?: boolean;
  duration?: number;
  fallback?: React.ReactNode;
}

export const ConditionalFieldWrapper: React.FC<ConditionalFieldWrapperProps> = ({
  condition,
  formData,
  children,
  animate = true,
  duration = 300,
  fallback = null,
}) => {
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const evaluator = useMemo(() => new ConditionEvaluator(), []);
  const isVisible = evaluator.evaluate(condition, formData);
  const animation = useState(new Animated.Value(isVisible ? 1 : 0))[0];
  const shouldAnimate = animate && !reduceMotion && !screenReader;

  useEffect(() => {
    if (shouldAnimate) {
      Animated.timing(animation, {
        toValue: isVisible ? 1 : 0,
        duration,
        useNativeDriver: true,
      }).start();
    } else {
      animation.setValue(isVisible ? 1 : 0);
    }
  }, [isVisible, shouldAnimate, duration, animation]);

  if (!isVisible && !shouldAnimate) {
    return <>{fallback}</>;
  }

  if (shouldAnimate) {
    return (
      <Animated.View
        style={{
          opacity: animation,
          transform: [
            {
              scale: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
          ],
        }}
        pointerEvents={isVisible ? 'auto' : 'none'}
        accessibilityElementsHidden={!isVisible}
        importantForAccessibility={isVisible ? 'auto' : 'no-hide-descendants'}
      >
        {children}
      </Animated.View>
    );
  }

  return <>{isVisible ? children : fallback}</>;
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Create a simple condition
 */
export const createCondition = (
  field: string,
  operator: ComparisonOperator,
  value?: any
): ConditionRule => ({
  field,
  operator,
  value,
});

/**
 * Create an AND condition group
 */
export const and = (...rules: (ConditionRule | ConditionGroup)[]): ConditionGroup => ({
  type: 'AND',
  rules,
});

/**
 * Create an OR condition group
 */
export const or = (...rules: (ConditionRule | ConditionGroup)[]): ConditionGroup => ({
  type: 'OR',
  rules,
});

/**
 * Create a NOT condition group
 */
export const not = (rule: ConditionRule | ConditionGroup): ConditionGroup => ({
  type: 'NOT',
  rules: [rule],
});

/**
 * Create an XOR condition group
 */
export const xor = (...rules: (ConditionRule | ConditionGroup)[]): ConditionGroup => ({
  type: 'XOR',
  rules,
});

// ============================================================================
// Conditional Validation Hook
// ============================================================================

export const useConditionalValidation = (
  rules: ValidationRule[],
  formData: Record<string, any>
) => {
  const evaluator = useMemo(() => new ConditionEvaluator(), []);

  const validate = useCallback(
    (fieldName: string, value: any): string | undefined => {
      for (const rule of rules) {
        if (evaluator.evaluate(rule.condition, formData)) {
          const error = rule.validator(value, formData);
          if (error) {
            return rule.message || error;
          }
        }
      }
      return undefined;
    },
    [rules, formData, evaluator]
  );

  return { validate };
};

export default ConditionalFields;
