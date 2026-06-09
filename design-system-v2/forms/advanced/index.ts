/**
 * @fileoverview Advanced Form Components Exports
 * @module forms/advanced
 *
 * Enterprise-level form components providing advanced functionality
 * including multi-step wizards, conditional logic, dynamic arrays,
 * auto-save, and complex validation patterns.
 */

// Multi-Step Form Wizard
export {
  FormWizard,
  type FormWizardProps,
  type WizardStep,
  type WizardStepProps,
  type WizardState,
} from './FormWizard';

// Conditional Field Logic
export {
  ConditionalFields,
  ConditionalFieldWrapper,
  createCondition,
  and,
  or,
  not,
  xor,
  useConditionalValidation,
  type ConditionalFieldsProps,
  type ConditionRule,
  type ConditionGroup,
  type ComparisonOperator,
  type LogicalOperator,
  type FieldDependency,
  type ValidationRule,
} from './ConditionalFields';

// Dynamic Field Arrays
export {
  FieldArray,
  type FieldArrayProps,
  type FieldArrayItem,
  type FieldArrayHelpers,
} from './FieldArray';

// Auto-save Functionality
export {
  FormAutosave,
  type FormAutosaveProps,
  type SaveStatus,
  type SaveHistory,
} from './FormAutosave';

// Async Validation
export {
  AsyncValidation,
  useAsyncValidation,
  type AsyncValidationProps,
  type AsyncValidationRef,
  type AsyncValidator,
  type ValidationResult,
} from './AsyncValidation';

// Cross-field Validation
export {
  CrossFieldValidation,
  useCrossFieldValidation,
  presetRules,
  type CrossFieldValidationProps,
  type CrossFieldValidationRef,
  type CrossFieldRule,
  type FieldComparison,
  type ValidationError,
  type ValidationOperator,
} from './CrossFieldValidation';

// Re-export commonly used types
export type { ComparisonOperator as FieldComparisonOperator } from './ConditionalFields';
export type { ValidationOperator as FieldValidationOperator } from './CrossFieldValidation';
