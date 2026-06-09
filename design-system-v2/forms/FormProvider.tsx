// audit-ignore PERF-ASYNC-004: fan-out is bounded by feature-owned collections or fixed worker windows.
/**
 * FormProvider - Form context and state management
 *
 * Provides form state management including values, errors, touched fields,
 * submission handling, validation integration, and field registration.
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useMemo,
  ReactNode,
  useEffect,
} from 'react';
import { announceAccessibility, useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { validateForm, validateField, ValidationSchema } from './utils/validation';

type FieldValidator = (
  value: any,
  values: FormValues
) => string | undefined | Promise<string | undefined>;

// Types
export interface FormErrors {
  [key: string]: string | undefined;
}

export interface FormTouched {
  [key: string]: boolean;
}

export interface FormValues {
  [key: string]: any;
}

export interface FormFieldMeta {
  error?: string;
  touched: boolean;
  dirty: boolean;
  validating: boolean;
}

export interface FormState<T extends FormValues = FormValues> {
  values: T;
  errors: FormErrors;
  touched: FormTouched;
  isSubmitting: boolean;
  isValidating: boolean;
  submitCount: number;
  isValid: boolean;
  isDirty: boolean;
  dirtyFields: Set<string>;
}

export interface FormContextValue<T extends FormValues = FormValues> {
  values: T;
  errors: FormErrors;
  touched: FormTouched;
  isSubmitting: boolean;
  isValidating: boolean;
  submitCount: number;
  isValid: boolean;
  isDirty: boolean;

  setFieldValue: (name: string, value: any) => void;
  setFieldError: (name: string, error: string | undefined) => void;
  setFieldTouched: (name: string, touched?: boolean) => void;
  setValues: (values: Partial<T>) => void;
  setErrors: (errors: FormErrors) => void;
  setTouched: (touched: FormTouched) => void;
  validateField: (name: string, value?: any) => Promise<string | undefined>;
  validateForm: () => Promise<FormErrors>;
  submitForm: () => Promise<void>;
  resetForm: (values?: Partial<T>) => void;
  registerField: (name: string, validator?: FieldValidator) => () => void;
  getFieldMeta: (name: string) => FormFieldMeta;
  getFieldHelpers: (name: string) => {
    setValue: (value: any) => void;
    setError: (error: string | undefined) => void;
    setTouched: (touched?: boolean) => void;
  };
}

export interface FormProviderProps<T extends FormValues = FormValues> {
  children: ReactNode;
  initialValues: T;
  onSubmit: (values: T, formHelpers: FormContextValue<T>) => void | Promise<void>;
  validationSchema?: ValidationSchema;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  validateOnMount?: boolean;
  enableReinitialize?: boolean;
  preserveValues?: boolean;
  onValuesChange?: (values: T) => void;
}

const FormContext = createContext<FormContextValue<FormValues> | undefined>(undefined);

const getFirstErrorMessage = (errors: FormErrors): string | undefined =>
  Object.values(errors).find((value): value is string => Boolean(value));

/**
 * Form Provider Component
 */
export function FormProvider<T extends FormValues = FormValues>({
  children,
  initialValues,
  onSubmit,
  validationSchema,
  validateOnChange = true,
  validateOnBlur = true,
  validateOnMount = false,
  enableReinitialize = false,
  preserveValues = false,
  onValuesChange,
}: FormProviderProps<T>) {
  const { screenReader } = useAccessibilitySnapshot();
  const { success, warning } = useHaptic();

  const [values, setValuesState] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<FormTouched>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const [dirtyFields, setDirtyFields] = useState<Set<string>>(new Set());
  const [validatingFields, setValidatingFields] = useState<Set<string>>(new Set());

  const fieldValidators = useRef<Map<string, FieldValidator>>(new Map());
  const validationRunRef = useRef(0);
  const fieldValidationVersionRef = useRef<Map<string, number>>(new Map());
  const initialValuesRef = useRef(initialValues);
  const valuesRef = useRef(values);

  const isValid = useMemo(() => Object.keys(errors).every((key) => !errors[key]), [errors]);
  const isDirty = useMemo(() => dirtyFields.size > 0, [dirtyFields]);
  const isValidating = validatingFields.size > 0;

  useEffect(() => {
    valuesRef.current = values;
    onValuesChange?.(values);
  }, [onValuesChange, values]);

  useEffect(() => {
    if (enableReinitialize && initialValues !== initialValuesRef.current) {
      initialValuesRef.current = initialValues;
      if (!preserveValues) {
        valuesRef.current = initialValues;
        setValuesState(initialValues);
        setErrors({});
        setTouched({});
        setDirtyFields(new Set());
        setValidatingFields(new Set());
      }
    }
  }, [enableReinitialize, initialValues, preserveValues]);

  const setDirtyStateForField = useCallback((name: string, nextValue: any) => {
    const initialValue = initialValuesRef.current?.[name];
    setDirtyFields((prev) => {
      const next = new Set(prev);
      if (nextValue !== initialValue) {
        next.add(name);
      } else {
        next.delete(name);
      }
      return next;
    });
  }, []);

  const registerField = useCallback((name: string, validator?: FieldValidator) => {
    if (validator) {
      fieldValidators.current.set(name, validator);
    }

    return () => {
      fieldValidators.current.delete(name);
      fieldValidationVersionRef.current.delete(name);
    };
  }, []);

  const setFieldError = useCallback((name: string, error: string | undefined) => {
    setErrors((prev) => ({
      ...prev,
      [name]: error,
    }));
  }, []);

  const validateFieldInternal = useCallback(
    async (name: string, value?: any, nextValues?: T) => {
      const resolvedValues = nextValues ?? valuesRef.current;
      const resolvedValue = value !== undefined ? value : resolvedValues?.[name];
      const customValidator = fieldValidators.current.get(name);

      if (!validationSchema && !customValidator) {
        return undefined;
      }

      const validationId = ++validationRunRef.current;
      fieldValidationVersionRef.current.set(name, validationId);
      setValidatingFields((prev) => new Set(prev).add(name));

      try {
        let error: string | undefined;

        if (customValidator) {
          error = await customValidator(resolvedValue, resolvedValues);
        }

        if (!error && validationSchema) {
          error = await validateField(name, resolvedValue, validationSchema, resolvedValues);
        }

        if (fieldValidationVersionRef.current.get(name) === validationId) {
          setFieldError(name, error);
        }

        return error;
      } finally {
        if (fieldValidationVersionRef.current.get(name) === validationId) {
          setValidatingFields((prev) => {
            const next = new Set(prev);
            next.delete(name);
            return next;
          });
        }
      }
    },
    [setFieldError, validationSchema]
  );

  const validateFormInternal = useCallback(async () => {
    const nextValues = valuesRef.current;
    const schemaFields = validationSchema ? Object.keys(validationSchema) : [];
    const customFields = [...fieldValidators.current.keys()];
    const allFields = Array.from(new Set([...schemaFields, ...customFields]));

    if (allFields.length === 0) {
      setErrors({});
      return {};
    }

    setValidatingFields(new Set(allFields));

    try {
      const nextErrors: FormErrors = validationSchema
        ? await validateForm(nextValues, validationSchema)
        : {};

      await Promise.all(
        customFields.map(async (fieldName) => {
          const validator = fieldValidators.current.get(fieldName);
          if (!validator) return;
          const customError = await validator(nextValues[fieldName], nextValues);
          if (customError) {
            nextErrors[fieldName] = customError;
          } else if (!validationSchema) {
            nextErrors[fieldName] = undefined;
          }
        })
      );

      setErrors(nextErrors);
      return nextErrors;
    } finally {
      setValidatingFields(new Set());
    }
  }, [validationSchema]);

  useEffect(() => {
    if (validateOnMount) {
      void validateFormInternal();
    }
  }, [validateOnMount, validateFormInternal]);

  const setFieldValue = useCallback(
    (name: string, value: any) => {
      const nextValues = {
        ...valuesRef.current,
        [name]: value,
      } as T;

      valuesRef.current = nextValues;
      setValuesState(nextValues);
      setDirtyStateForField(name, value);

      if (validateOnChange) {
        void validateFieldInternal(name, value, nextValues);
      }
    },
    [setDirtyStateForField, validateFieldInternal, validateOnChange]
  );

  const setFieldTouched = useCallback(
    (name: string, touchedValue: boolean = true) => {
      setTouched((prev) => ({
        ...prev,
        [name]: touchedValue,
      }));

      if (validateOnBlur && touchedValue) {
        void validateFieldInternal(name, valuesRef.current[name], valuesRef.current);
      }
    },
    [validateFieldInternal, validateOnBlur]
  );

  const setValues = useCallback(
    (newValues: Partial<T>) => {
      const nextValues = {
        ...valuesRef.current,
        ...newValues,
      } as T;

      valuesRef.current = nextValues;
      setValuesState(nextValues);

      Object.keys(newValues).forEach((key) => {
        setDirtyStateForField(key, newValues[key]);
      });

      if (validateOnChange) {
        Object.keys(newValues).forEach((key) => {
          void validateFieldInternal(key, nextValues[key], nextValues);
        });
      }
    },
    [setDirtyStateForField, validateFieldInternal, validateOnChange]
  );

  const submitFormCallback = useCallback(
    async (ctx: FormContextValue<T>) => {
      const allTouched = Object.keys(valuesRef.current).reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {} as FormTouched);
      setTouched(allTouched);

      const formErrors = await validateFormInternal();
      const firstError = getFirstErrorMessage(formErrors);

      if (firstError) {
        setSubmitCount((prev) => prev + 1);
        if (!screenReader) {
          warning();
        }
        announceAccessibility(firstError, { queue: true });
        return;
      }

      setIsSubmitting(true);
      setSubmitCount((prev) => prev + 1);

      try {
        await onSubmit(valuesRef.current, ctx);
        if (!screenReader) {
          success();
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [onSubmit, screenReader, success, validateFormInternal, warning]
  );

  const resetForm = useCallback((newValues?: Partial<T>) => {
    const resetValues = (
      newValues ? { ...initialValuesRef.current, ...newValues } : initialValuesRef.current
    ) as T;

    valuesRef.current = resetValues;
    setValuesState(resetValues);
    setErrors({});
    setTouched({});
    setSubmitCount(0);
    setDirtyFields(new Set());
    setIsSubmitting(false);
    setValidatingFields(new Set());
  }, []);

  const getFieldMeta = useCallback(
    (name: string): FormFieldMeta => ({
      error: errors?.[name],
      touched: touched?.[name] || false,
      dirty: dirtyFields.has(name),
      validating: validatingFields.has(name),
    }),
    [dirtyFields, errors, touched, validatingFields]
  );

  const getFieldHelpers = useCallback(
    (name: string) => ({
      setValue: (value: any) => setFieldValue(name, value),
      setError: (error: string | undefined) => setFieldError(name, error),
      setTouched: (touched?: boolean) => setFieldTouched(name, touched),
    }),
    [setFieldError, setFieldTouched, setFieldValue]
  );

  const contextValue: FormContextValue<T> = useMemo(() => {
    const ctx: FormContextValue<T> = {
      values,
      errors,
      touched,
      isSubmitting,
      isValidating,
      submitCount,
      isValid,
      isDirty,
      setFieldValue,
      setFieldError,
      setFieldTouched,
      setValues,
      setErrors,
      setTouched,
      validateField: (name: string, value?: any) =>
        validateFieldInternal(name, value, valuesRef.current),
      validateForm: validateFormInternal,
      submitForm: () => submitFormCallback(ctx),
      resetForm,
      registerField,
      getFieldMeta,
      getFieldHelpers,
    };

    return ctx;
  }, [
    errors,
    getFieldHelpers,
    getFieldMeta,
    isDirty,
    isSubmitting,
    isValid,
    isValidating,
    registerField,
    resetForm,
    setFieldError,
    setFieldTouched,
    setFieldValue,
    setValues,
    submitCount,
    submitFormCallback,
    touched,
    validateFieldInternal,
    validateFormInternal,
    values,
  ]);

  return (
    <FormContext.Provider value={contextValue as unknown as FormContextValue<FormValues>}>
      {children}
    </FormContext.Provider>
  );
}

/**
 * Hook to access form context
 */
export function useFormContext<T extends FormValues = FormValues>(): FormContextValue<T> {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error('useFormContext must be used within a FormProvider');
  }
  return context as unknown as FormContextValue<T>;
}
