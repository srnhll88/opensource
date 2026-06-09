/**
 * Validation utilities for the form runtime.
 *
 * Supports field-level and form-level validation, nested schemas,
 * conditional rules, and async-safe validator execution.
 */

import type { Validator } from '../validators';

export interface ValidationSchema {
  [key: string]: Validator | Validator[] | ValidationSchema;
}

export interface ValidationErrors {
  [key: string]: string | undefined;
}

export interface ValidationOptions {
  abortEarly?: boolean;
  recursive?: boolean;
  context?: any;
}

function isPromiseLike<T>(value: unknown): value is Promise<T> {
  return Boolean(
    value &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as Promise<T>).then === 'function'
  );
}

function isValidator(value: unknown): value is Validator {
  return typeof value === 'function';
}

function getNestedValue(obj: any, path: string): any {
  const parts = path.split('.');
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = current[part];
  }

  return current;
}

function getFieldValidation(
  fieldPath: string,
  schema: ValidationSchema
): Validator | Validator[] | undefined {
  const parts = fieldPath.split('.');
  let current: unknown = schema;

  for (const part of parts) {
    if (!current || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  if (isValidator(current) || Array.isArray(current)) {
    return current as Validator | Validator[];
  }

  return undefined;
}

function isValidationSchema(value: unknown): value is ValidationSchema {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  return Object.values(value as Record<string, unknown>).some(
    (entry) =>
      isValidator(entry) ||
      Array.isArray(entry) ||
      (entry && typeof entry === 'object' && !Array.isArray(entry))
  );
}

async function runValidator(
  validator: Validator,
  value: any,
  allValues: any
): Promise<string | undefined> {
  try {
    const result = validator(value, allValues);
    return isPromiseLike<string | undefined>(result) ? await result : result;
  } catch (error) {
    return error instanceof Error ? error.message : 'Validation failed';
  }
}

export async function validateField(
  name: string,
  value: any,
  schema: ValidationSchema,
  allValues?: any,
  _options?: ValidationOptions
): Promise<string | undefined> {
  const fieldValidation = getFieldValidation(name, schema);

  if (!fieldValidation) {
    return undefined;
  }

  const validators = Array.isArray(fieldValidation) ? fieldValidation : [fieldValidation];

  for (const validator of validators) {
    const result = await runValidator(validator, value, allValues || {});
    if (result) {
      return result;
    }
  }

  return undefined;
}

export async function validateForm(
  values: any,
  schema: ValidationSchema,
  options: ValidationOptions = {}
): Promise<ValidationErrors> {
  const errors: ValidationErrors = {};
  const { abortEarly = false, recursive = true } = options;

  for (const [fieldName, fieldValidation] of Object.entries(schema)) {
    const fieldValue = getNestedValue(values, fieldName);

    if (recursive && isValidationSchema(fieldValidation) && !isValidator(fieldValidation)) {
      const nestedErrors = await validateForm(fieldValue || {}, fieldValidation, options);

      for (const [nestedKey, nestedError] of Object.entries(nestedErrors)) {
        if (!nestedError) continue;
        errors[`${fieldName}.${nestedKey}`] = nestedError;
      }

      if (abortEarly && Object.keys(errors).length > 0) {
        return errors;
      }

      continue;
    }

    const error = await validateField(fieldName, fieldValue, schema, values, options);
    if (error) {
      errors[fieldName] = error;
      if (abortEarly) {
        return errors;
      }
    }
  }

  return errors;
}

export class ValidationTiming {
  private debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

  debounceValidation(
    fieldName: string,
    validator: () => Promise<unknown>,
    delay: number = 300
  ): void {
    const existingTimer = this.debounceTimers.get(fieldName);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      void validator();
      this.debounceTimers.delete(fieldName);
    }, delay);

    this.debounceTimers.set(fieldName, timer);
  }

  clearAll(): void {
    this.debounceTimers.forEach((timer) => clearTimeout(timer));
    this.debounceTimers.clear();
  }

  clearField(fieldName: string): void {
    const timer = this.debounceTimers.get(fieldName);
    if (timer) {
      clearTimeout(timer);
      this.debounceTimers.delete(fieldName);
    }
  }
}

export async function validateFormLevel(
  values: any,
  validate?: (values: any) => any | Promise<any>
): Promise<ValidationErrors> {
  if (!validate) {
    return {};
  }

  try {
    const result = await validate(values);

    if (!result) {
      return {};
    }

    if (typeof result === 'string') {
      return { _form: result };
    }

    if (typeof result === 'object') {
      return result as ValidationErrors;
    }

    return {};
  } catch (error) {
    return {
      _form: error instanceof Error ? error.message : 'Validation failed',
    };
  }
}

export function when(
  condition: (values: any) => boolean,
  validators: Validator | Validator[]
): Validator {
  return async (value: any, allValues?: any) => {
    if (!condition(allValues || {})) {
      return undefined;
    }

    const validatorArray = Array.isArray(validators) ? validators : [validators];

    for (const validator of validatorArray) {
      const result = await runValidator(validator, value, allValues || {});
      if (result) {
        return result;
      }
    }

    return undefined;
  };
}

export function crossField(
  fieldNames: string[],
  validator: (fields: any) => string | undefined | Promise<string | undefined>
): Validator {
  return async (_value: any, allValues?: any) => {
    const fieldValues: Record<string, any> = {};

    fieldNames.forEach((fieldName) => {
      fieldValues[fieldName] = getNestedValue(allValues || {}, fieldName);
    });

    const result = validator(fieldValues);
    return isPromiseLike<string | undefined>(result) ? await result : result;
  };
}

export function arrayOf(itemValidator: Validator | Validator[]): Validator {
  return async (value: any, allValues?: any) => {
    if (!Array.isArray(value)) {
      return 'Must be an array';
    }

    const validators = Array.isArray(itemValidator) ? itemValidator : [itemValidator];

    for (let index = 0; index < value.length; index += 1) {
      for (const validator of validators) {
        const result = await runValidator(validator, value[index], allValues);
        if (result) {
          return `Item ${index + 1}: ${result}`;
        }
      }
    }

    return undefined;
  };
}

export function shape(shapeSchema: ValidationSchema): Validator {
  return async (value: any) => {
    if (!value || typeof value !== 'object') {
      return 'Must be an object';
    }

    const errors = await validateForm(value, shapeSchema);
    const firstError = Object.values(errors).find((message): message is string => Boolean(message));

    return firstError;
  };
}
