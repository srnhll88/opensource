/**
 * Design System V2 - Form System Export
 *
 * Comprehensive form system with animations, validation, and React Native components.
 *
 * Features:
 * - Form state management (FormProvider, useForm)
 * - Animated validation feedback (shake, glow, pulse)
 * - Form progress tracking
 * - Multi-step wizard with spring physics
 * - Auto-save with indicators
 * - Advanced validation (async, cross-field)
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

// ============================================================================
// CORE FORM MANAGEMENT
// ============================================================================
export {
  FormProvider,
  useFormContext,
  type FormContextValue,
  type FormFieldMeta,
  type FormProviderProps,
  type FormErrors as FormProviderErrors,
  type FormTouched as FormProviderTouched,
  type FormValues as FormProviderValues,
  type FormState as FormProviderState,
} from './FormProvider';
export {
  useForm,
  type FormConfig,
  type FormField as UseFormField,
  type FormHelpers,
  type FormReturn,
  type FormErrors,
  type FormTouched,
  type FormValues,
  type FormState,
} from './useForm';

// ============================================================================
// VALIDATION
// ============================================================================
export * from './validators';
export * as validatorUtils from './validators';

// ============================================================================
// FORM COMPONENTS
// ============================================================================
export * from './FormField';
export {
  FormBuilder,
  type FormBuilderProps,
  type FormField as FormBuilderField,
  type FieldType,
} from './FormBuilder';
export * from './FormInput';
export * from './FormSelect';
export * from './FormCheckbox';
export * from './FormRadio';
export * from './FormSwitch';
export * from './FormTextArea';
export * from './FormDatePicker';
export * from './FormError';
export * from './FormProgress';
export {
  FormWizard as LegacyFormWizard,
  type FormWizardProps as LegacyFormWizardProps,
  type WizardStep as LegacyWizardStep,
} from './FormWizard';

// ============================================================================
// ANIMATIONS
// ============================================================================
export {
  // Animation Components
  ShakeAnimation,
  GlowAnimation,
  PulseAnimation,
  ValidationBorder,
  SuccessCheckmark,
  ErrorX,
  ValidationIcon,
  AnimatedFormField,
  // Hooks
  useFormAnimation,
  // Types
  type ValidationState,
  type ShakeAnimationProps,
  type GlowAnimationProps,
  type PulseAnimationProps,
  type ValidationIconProps,
  type AnimatedFormFieldProps,
  type FormAnimationRef,
  type UseFormAnimationOptions,
} from './animations';

// ============================================================================
// UTILITIES
// ============================================================================
export * from './utils/validation';
export * from './utils/formatters';
export * from './utils/parsers';
export * as validationUtils from './utils/validation';
export * as formatters from './utils/formatters';
export * as parsers from './utils/parsers';

// ============================================================================
// ADVANCED FORM FEATURES
// ============================================================================
export {
  // Components
  FormWizard,
  ConditionalFields,
  ConditionalFieldWrapper,
  FieldArray,
  FormAutosave,
  AsyncValidation,
  CrossFieldValidation,
  // Hooks
  useAsyncValidation,
  useCrossFieldValidation,
  useConditionalValidation,
  // Conditional helpers
  createCondition,
  and,
  or,
  not,
  xor,
  // Presets
  presetRules,
  // Types from wizard
  type WizardStep,
  type WizardStepProps,
  type WizardState,
  type FormWizardProps,
  // Types from autosave
  type SaveStatus,
  type SaveHistory,
  type FormAutosaveProps,
  // Async validation types
  type ValidationResult,
  type AsyncValidator as AsyncFieldValidator,
  type AsyncValidationProps,
  // Ref types
  type AsyncValidationRef,
  type CrossFieldValidationRef,
  // Conditional types
  type ConditionalFieldsProps,
  type ConditionRule,
  type ConditionGroup,
  type ComparisonOperator,
  type LogicalOperator,
  type FieldDependency,
  type ValidationRule,
  // Field array types
  type FieldArrayProps,
  type FieldArrayItem,
  type FieldArrayHelpers,
  // Cross-field validation types
  type CrossFieldValidationProps,
  type CrossFieldRule,
  type FieldComparison,
  type ValidationError,
  type ValidationOperator,
} from './advanced';
export type { FieldComparisonOperator, FieldValidationOperator } from './advanced';

// ============================================================================
// PROGRESS TRACKING
// ============================================================================
export {
  FormProgress,
  useFormProgress,
  type FormField,
  type FormSection,
  type FormProgressProps,
  type UseFormProgressOptions,
} from './FormProgress';
