/**
 * Validators - Common validation functions for form fields
 *
 * Provides a comprehensive set of validators for form validation including
 * required, email, pattern matching, length validation, and custom validators.
 */

export type ValidatorResult = string | undefined | Promise<string | undefined>;

export type Validator = (value: any, allValues?: any) => ValidatorResult;

export type AsyncValidator = (value: any, allValues?: any) => Promise<string | undefined>;

export interface ValidatorConfig {
  message?: string;
}

interface FileLike {
  name?: string;
  size?: number;
  type?: string;
}

function isPromiseLike<T>(value: unknown): value is Promise<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'then' in value &&
    typeof (value as Promise<T>).then === 'function'
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isEmptyValue(value: any): boolean {
  if (value === null || value === undefined) {
    return true;
  }

  if (typeof value === 'string') {
    return value.trim() === '';
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length === 0;
  }

  return false;
}

function isUnset(value: any): boolean {
  return (
    value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
  );
}

function normalizeRegex(regex: RegExp): RegExp {
  return new RegExp(regex.source, regex.flags.replace(/[gy]/g, ''));
}

function parseDateInput(value: any): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number') {
    const fromNumber = new Date(value);
    return Number.isNaN(fromNumber.getTime()) ? null : fromNumber;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function runSequentialValidators(
  validators: Validator[],
  value: any,
  allValues?: any
): ValidatorResult {
  for (let index = 0; index < validators.length; index += 1) {
    const validator = validators[index];
    if (!validator) {
      continue;
    }

    const result = validator(value, allValues);

    if (isPromiseLike<string | undefined>(result)) {
      return (async () => {
        const firstResolved = await result;
        if (firstResolved !== undefined) {
          return firstResolved;
        }

        for (
          let remainingIndex = index + 1;
          remainingIndex < validators.length;
          remainingIndex += 1
        ) {
          const nextValidator = validators[remainingIndex];
          if (!nextValidator) {
            continue;
          }

          const nextResult = nextValidator(value, allValues);
          const resolved = isPromiseLike<string | undefined>(nextResult)
            ? await nextResult
            : nextResult;

          if (resolved !== undefined) {
            return resolved;
          }
        }

        return undefined;
      })();
    }

    if (result !== undefined) {
      return result;
    }
  }

  return undefined;
}

/**
 * Compose multiple validators into a single validator.
 * Runs validators in order and stops at the first error.
 * Async validators are supported without changing the public API shape.
 */
export function compose(...validators: Validator[]): Validator {
  return (value: any, allValues?: any) => runSequentialValidators(validators, value, allValues);
}

/**
 * Compose async validators into a single validator and short-circuit on first error.
 */
export function composeAsync(...validators: AsyncValidator[]): AsyncValidator {
  return async (value: any, allValues?: any) => {
    for (const validator of validators) {
      const result = await validator(value, allValues);
      if (result !== undefined) {
        return result;
      }
    }

    return undefined;
  };
}

/**
 * Required field validator
 */
export function required(message?: string): Validator {
  return (value: any) => {
    if (isEmptyValue(value)) {
      return message || 'This field is required';
    }

    return undefined;
  };
}

/**
 * Email validator
 */
export function email(message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
    const normalized = String(value).trim();

    if (!emailRegex.test(normalized)) {
      return message || 'Please enter a valid email address';
    }

    return undefined;
  };
}

/**
 * Minimum value validator (for numbers)
 */
export function min(minValue: number, message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const numValue = Number(value);
    if (Number.isNaN(numValue)) {
      return 'Must be a number';
    }

    if (numValue < minValue) {
      return message || `Must be at least ${minValue}`;
    }

    return undefined;
  };
}

/**
 * Maximum value validator (for numbers)
 */
export function max(maxValue: number, message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const numValue = Number(value);
    if (Number.isNaN(numValue)) {
      return 'Must be a number';
    }

    if (numValue > maxValue) {
      return message || `Must be at most ${maxValue}`;
    }

    return undefined;
  };
}

/**
 * Minimum length validator (for strings and arrays)
 */
export function minLength(minimum: number, message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const length = Array.isArray(value) ? value.length : String(value).length;

    if (length < minimum) {
      return message || `Must be at least ${minimum} characters`;
    }

    return undefined;
  };
}

/**
 * Maximum length validator (for strings and arrays)
 */
export function maxLength(maximum: number, message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const length = Array.isArray(value) ? value.length : String(value).length;

    if (length > maximum) {
      return message || `Must be at most ${maximum} characters`;
    }

    return undefined;
  };
}

/**
 * Pattern validator (regex matching)
 */
export function pattern(regex: RegExp, message?: string): Validator {
  const safeRegex = normalizeRegex(regex);

  return (value: any) => {
    if (isUnset(value)) return undefined;

    if (!safeRegex.test(String(value))) {
      return message || 'Invalid format';
    }

    return undefined;
  };
}

/**
 * URL validator
 */
export function url(message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    try {
      const urlObj = new URL(String(value).trim());
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return message || 'Please enter a valid URL';
      }
    } catch {
      return message || 'Please enter a valid URL';
    }

    return undefined;
  };
}

/**
 * Phone number validator with country support
 */
export function phoneNumber(country: 'US' | 'UK' | 'INTL' = 'INTL', message?: string): Validator {
  const patterns: Record<'US' | 'UK' | 'INTL', RegExp> = {
    US: /^(?:\+?1)?\d{10}$/,
    UK: /^(?:\+?44|0)\d{10}$/,
    INTL: /^\+?[1-9]\d{6,14}$/,
  };

  return (value: any) => {
    if (isUnset(value)) return undefined;

    const cleanValue = String(value).replace(/[^\d+]/g, '');
    const regex = patterns[country];

    if (!regex.test(cleanValue)) {
      return message || 'Please enter a valid phone number';
    }

    return undefined;
  };
}

/**
 * Match field validator (for confirming passwords, etc.)
 */
export function match(fieldName: string, message?: string): Validator {
  return (value: any, allValues?: any) => {
    const otherValue = allValues?.[fieldName];

    if (isUnset(value) && isUnset(otherValue)) {
      return undefined;
    }

    if (value !== otherValue) {
      return message || `Must match ${fieldName}`;
    }

    return undefined;
  };
}

/**
 * Custom validator wrapper
 */
export function custom(
  validator: (value: any, allValues?: any) => boolean | string | undefined,
  message?: string
): Validator {
  return (value: any, allValues?: any) => {
    const result = validator(value, allValues);

    if (typeof result === 'string') {
      return result;
    }

    if (result === false) {
      return message || 'Validation failed';
    }

    return undefined;
  };
}

/**
 * Async validator wrapper
 */
export function asyncValidator(
  validator: (value: any, allValues?: any) => Promise<boolean | string | undefined>,
  message?: string
): AsyncValidator {
  return async (value: any, allValues?: any) => {
    const result = await validator(value, allValues);

    if (typeof result === 'string') {
      return result;
    }

    if (result === false) {
      return message || 'Validation failed';
    }

    return undefined;
  };
}

/**
 * One of validator (value must be one of the provided options)
 */
export function oneOf<T>(options: readonly T[], message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    if (!options.includes(value)) {
      return message || `Must be one of: ${options.map((option) => String(option)).join(', ')}`;
    }

    return undefined;
  };
}

/**
 * Integer validator
 */
export function integer(message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const numValue = Number(value);
    if (Number.isNaN(numValue) || !Number.isInteger(numValue)) {
      return message || 'Must be an integer';
    }

    return undefined;
  };
}

/**
 * Decimal validator with precision
 */
export function decimal(precision?: number, message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const rawValue = String(value).trim();
    const numValue = Number(rawValue);
    if (Number.isNaN(numValue)) {
      return message || 'Must be a decimal number';
    }

    if (precision !== undefined) {
      const decimalPlaces = (rawValue.split('.')[1] || '').length;
      if (decimalPlaces > precision) {
        return message || `Must have at most ${precision} decimal places`;
      }
    }

    return undefined;
  };
}

/**
 * Date validator
 */
export function date(message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    if (!parseDateInput(value)) {
      return message || 'Please enter a valid date';
    }

    return undefined;
  };
}

/**
 * Date before validator
 */
export function dateBefore(beforeDate: Date | string, message?: string): Validator {
  const before = parseDateInput(beforeDate);

  return (value: any) => {
    if (isUnset(value)) return undefined;

    const parsed = parseDateInput(value);
    if (!parsed || !before) {
      return 'Please enter a valid date';
    }

    if (parsed >= before) {
      return message || `Date must be before ${before.toLocaleDateString()}`;
    }

    return undefined;
  };
}

/**
 * Date after validator
 */
export function dateAfter(afterDate: Date | string, message?: string): Validator {
  const after = parseDateInput(afterDate);

  return (value: any) => {
    if (isUnset(value)) return undefined;

    const parsed = parseDateInput(value);
    if (!parsed || !after) {
      return 'Please enter a valid date';
    }

    if (parsed <= after) {
      return message || `Date must be after ${after.toLocaleDateString()}`;
    }

    return undefined;
  };
}

/**
 * Credit card validator
 */
export function creditCard(message?: string): Validator {
  return (value: any) => {
    if (isUnset(value)) return undefined;

    const cardNumber = String(value).replace(/[^\d]/g, '');

    if (!/^\d{13,19}$/.test(cardNumber)) {
      return message || 'Please enter a valid credit card number';
    }

    let sum = 0;
    let isEven = false;

    for (let index = cardNumber.length - 1; index >= 0; index -= 1) {
      let digit = Number.parseInt(cardNumber.charAt(index), 10);

      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }

      sum += digit;
      isEven = !isEven;
    }

    if (sum % 10 !== 0) {
      return message || 'Please enter a valid credit card number';
    }

    return undefined;
  };
}

/**
 * File size validator
 */
export function fileSize(maxSizeInBytes: number, message?: string): Validator {
  return (value: any) => {
    if (!value) return undefined;

    const file = value as FileLike;
    if (typeof file.size !== 'number') {
      return undefined;
    }

    if (file.size > maxSizeInBytes) {
      const sizeInMB = (maxSizeInBytes / (1024 * 1024)).toFixed(2);
      return message || `File size must not exceed ${sizeInMB}MB`;
    }

    return undefined;
  };
}

/**
 * File type validator
 */
export function fileType(allowedTypes: string[], message?: string): Validator {
  const normalizedAllowedTypes = allowedTypes.map((type) => type.toLowerCase());

  return (value: any) => {
    if (!value) return undefined;

    const file = value as FileLike;
    const fileExtension = file.name?.split('.').pop()?.toLowerCase();
    const mimeType = file.type?.toLowerCase();

    const isAllowed =
      (fileExtension ? normalizedAllowedTypes.includes(fileExtension) : false) ||
      (mimeType ? normalizedAllowedTypes.includes(mimeType) : false);

    if (!isAllowed) {
      return message || `File type must be one of: ${allowedTypes.join(', ')}`;
    }

    return undefined;
  };
}
