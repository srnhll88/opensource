/**
 * useForm - Main form hook for form management
 *
 * Creates and manages form instances with full TypeScript support,
 * field registration, validation, and submission handling.
 */

import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { validateField, validateForm, ValidationSchema } from './utils/validation';

// Types
export interface FormValues {
  [key: string]: any;
}

export type FormErrors<T = any> = Partial<Record<keyof T, string>>;
export type FormTouched<T = any> = Partial<Record<keyof T, boolean>>;

export interface FormConfig<T extends FormValues = FormValues> {
  initialValues: T;
  validationSchema?: ValidationSchema;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  validateOnMount?: boolean;
  onSubmit?: (values: T, formHelpers: FormHelpers<T>) => void | Promise<void>;
  onValuesChange?: (values: T) => void;
  onReset?: () => void;
}

export interface FormField<T = any> {
  name: keyof T;
  value: T[keyof T];
  error?: string;
  touched?: boolean;
  onChange: (value: any) => void;
  onBlur: () => void;
  onFocus: () => void;
}

export interface FormHelpers<T extends FormValues = FormValues> {
  setFieldValue: <K extends keyof T>(field: K, value: T[K]) => void;
  setFieldError: <K extends keyof T>(field: K, error: string | undefined) => void;
  setFieldTouched: <K extends keyof T>(field: K, touched?: boolean) => void;
  setValues: (values: Partial<T>) => void;
  setErrors: (errors: FormErrors<T>) => void;
  setTouched: (touched: FormTouched<T>) => void;
  setSubmitting: (isSubmitting: boolean) => void;
  resetForm: (values?: Partial<T>) => void;
  validateField: <K extends keyof T>(field: K) => Promise<string | undefined>;
  validateForm: () => Promise<FormErrors<T>>;
}

export interface FormState<T extends FormValues = FormValues> {
  values: T;
  errors: FormErrors<T>;
  touched: FormTouched<T>;
  isSubmitting: boolean;
  isValidating: boolean;
  submitCount: number;
  isValid: boolean;
  isDirty: boolean;
  dirtyFields: Set<keyof T>;
}

export interface FormReturn<T extends FormValues = FormValues>
  extends FormState<T>, FormHelpers<T> {
  register: <K extends keyof T>(name: K) => FormField<T>;
  getFieldProps: <K extends keyof T>(name: K) => FormField<T>;
  getFieldMeta: <K extends keyof T>(
    name: K
  ) => {
    value: T[K];
    error?: string;
    touched?: boolean;
    dirty: boolean;
    validating: boolean;
  };
  handleSubmit: (e?: any) => Promise<void>;
  handleReset: (e?: any) => void;
  fieldArray: <K extends keyof T>(
    name: K
  ) => {
    fields: T[K];
    push: (value: any) => void;
    remove: (index: number) => void;
    insert: (index: number, value: any) => void;
    swap: (indexA: number, indexB: number) => void;
    move: (from: number, to: number) => void;
    replace: (index: number, value: any) => void;
  };
}

/**
 * Main form hook
 */
export function useForm<T extends FormValues = FormValues>(config: FormConfig<T>): FormReturn<T> {
  const {
    initialValues,
    validationSchema,
    validateOnChange = true,
    validateOnBlur = true,
    validateOnMount = false,
    onSubmit,
    onValuesChange,
    onReset,
  } = config;

  const [values, setValuesState] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});
  const [touched, setTouched] = useState<FormTouched<T>>({});
  const [isSubmitting, setSubmitting] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const [dirtyFields, setDirtyFields] = useState<Set<keyof T>>(new Set());
  const [validatingFields, setValidatingFields] = useState<Set<keyof T>>(new Set());

  const initialValuesRef = useRef(initialValues);
  const valuesRef = useRef(values);
  const validationRunRef = useRef(0);
  const fieldValidationVersionRef = useRef<Map<keyof T, number>>(new Map());

  const isValid = useMemo(
    () => Object.keys(errors).every((key) => !errors[key as keyof T]),
    [errors]
  );
  const isDirty = useMemo(() => dirtyFields.size > 0, [dirtyFields]);
  const isValidating = validatingFields.size > 0;

  useEffect(() => {
    valuesRef.current = values;
    onValuesChange?.(values);
  }, [onValuesChange, values]);

  const updateDirtyField = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    const initialValue = initialValuesRef.current[field];
    setDirtyFields((prev) => {
      const next = new Set(prev);
      if (value !== initialValue) {
        next.add(field);
      } else {
        next.delete(field);
      }
      return next;
    });
  }, []);

  const setFieldError = useCallback(<K extends keyof T>(field: K, error: string | undefined) => {
    setErrors((prev) => ({
      ...prev,
      [field]: error,
    }));
  }, []);

  const validateFieldInternal = useCallback(
    async <K extends keyof T>(
      field: K,
      value: T[K],
      nextValues?: T
    ): Promise<string | undefined> => {
      if (!validationSchema) {
        return undefined;
      }

      const resolvedValues = nextValues ?? valuesRef.current;
      const validationId = ++validationRunRef.current;
      fieldValidationVersionRef.current.set(field, validationId);
      setValidatingFields((prev) => new Set(prev).add(field));

      try {
        const error = await validateField(String(field), value, validationSchema, resolvedValues);
        if (fieldValidationVersionRef.current.get(field) === validationId) {
          setFieldError(field, error);
        }
        return error;
      } finally {
        if (fieldValidationVersionRef.current.get(field) === validationId) {
          setValidatingFields((prev) => {
            const next = new Set(prev);
            next.delete(field);
            return next;
          });
        }
      }
    },
    [setFieldError, validationSchema]
  );

  const validateFormInternal = useCallback(async (): Promise<FormErrors<T>> => {
    if (!validationSchema) return {};

    const schemaFields = Object.keys(validationSchema) as Array<keyof T>;
    setValidatingFields(new Set(schemaFields));

    try {
      const formErrors = (await validateForm(valuesRef.current, validationSchema)) as FormErrors<T>;
      setErrors(formErrors);
      return formErrors;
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
    <K extends keyof T>(field: K, value: T[K]) => {
      const nextValues = {
        ...valuesRef.current,
        [field]: value,
      } as T;

      valuesRef.current = nextValues;
      setValuesState(nextValues);
      updateDirtyField(field, value);

      if (validateOnChange) {
        void validateFieldInternal(field, value, nextValues);
      }
    },
    [updateDirtyField, validateFieldInternal, validateOnChange]
  );

  const setFieldTouched = useCallback(
    <K extends keyof T>(field: K, touchedValue: boolean = true) => {
      setTouched((prev) => ({
        ...prev,
        [field]: touchedValue,
      }));

      if (validateOnBlur && touchedValue) {
        void validateFieldInternal(field, valuesRef.current[field], valuesRef.current);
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

      (Object.keys(newValues) as Array<keyof T>).forEach((field) => {
        updateDirtyField(field, nextValues[field]);
      });

      if (validateOnChange) {
        (Object.keys(newValues) as Array<keyof T>).forEach((field) => {
          void validateFieldInternal(field, nextValues[field], nextValues);
        });
      }
    },
    [updateDirtyField, validateFieldInternal, validateOnChange]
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
    setValidatingFields(new Set());
    setSubmitting(false);
  }, []);

  const handleSubmit = useCallback(
    async (e?: any) => {
      if (e?.preventDefault) {
        e.preventDefault();
      }

      const allTouched = Object.keys(valuesRef.current).reduce((acc, key) => {
        acc[key as keyof T] = true;
        return acc;
      }, {} as FormTouched<T>);
      setTouched(allTouched);

      const formErrors = await validateFormInternal();
      if (Object.keys(formErrors).some((key) => formErrors[key as keyof T])) {
        setSubmitCount((prev) => prev + 1);
        return;
      }

      if (!onSubmit) {
        return;
      }

      setSubmitting(true);
      setSubmitCount((prev) => prev + 1);

      try {
        await onSubmit(valuesRef.current, helpers);
      } finally {
        setSubmitting(false);
      }
    },
    [onSubmit, validateFormInternal]
  );

  const handleReset = useCallback(
    (e?: any) => {
      if (e?.preventDefault) {
        e.preventDefault();
      }

      resetForm();
      onReset?.();
    },
    [onReset, resetForm]
  );

  const register = useCallback(
    <K extends keyof T>(name: K): FormField<T> => ({
      name,
      value: values[name],
      error: errors[name],
      touched: touched[name],
      onChange: (value: any) => setFieldValue(name, value),
      onBlur: () => setFieldTouched(name, true),
      onFocus: () => undefined,
    }),
    [errors, setFieldTouched, setFieldValue, touched, values]
  );

  const getFieldProps = useCallback(
    <K extends keyof T>(name: K): FormField<T> => register(name),
    [register]
  );

  const getFieldMeta = useCallback(
    <K extends keyof T>(name: K) => ({
      value: values[name],
      error: errors[name],
      touched: touched[name],
      dirty: dirtyFields.has(name),
      validating: validatingFields.has(name),
    }),
    [dirtyFields, errors, touched, validatingFields, values]
  );

  const fieldArray = useCallback(
    <K extends keyof T>(name: K) => {
      const fieldValue = (values[name] as unknown as any[]) || [];

      return {
        fields: values[name],
        push: (value: any) => {
          setFieldValue(name, [...fieldValue, value] as T[K]);
        },
        remove: (index: number) => {
          const next = [...fieldValue];
          next.splice(index, 1);
          setFieldValue(name, next as T[K]);
        },
        insert: (index: number, value: any) => {
          const next = [...fieldValue];
          next.splice(index, 0, value);
          setFieldValue(name, next as T[K]);
        },
        swap: (indexA: number, indexB: number) => {
          const next = [...fieldValue];
          [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
          setFieldValue(name, next as T[K]);
        },
        move: (from: number, to: number) => {
          const next = [...fieldValue];
          const [item] = next.splice(from, 1);
          next.splice(to, 0, item);
          setFieldValue(name, next as T[K]);
        },
        replace: (index: number, value: any) => {
          const next = [...fieldValue];
          next[index] = value;
          setFieldValue(name, next as T[K]);
        },
      };
    },
    [setFieldValue, values]
  );

  const helpers: FormHelpers<T> = {
    setFieldValue,
    setFieldError,
    setFieldTouched,
    setValues,
    setErrors,
    setTouched,
    setSubmitting,
    resetForm,
    validateField: ((field: keyof T) =>
      validateFieldInternal(
        field,
        valuesRef.current[field],
        valuesRef.current
      )) as FormHelpers<T>['validateField'],
    validateForm: validateFormInternal,
  };

  return {
    values,
    errors,
    touched,
    isSubmitting,
    isValidating,
    submitCount,
    isValid,
    isDirty,
    dirtyFields,
    ...helpers,
    register,
    getFieldProps,
    getFieldMeta,
    handleSubmit,
    handleReset,
    fieldArray,
  };
}
