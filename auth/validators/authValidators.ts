/**
 * Auth Validators
 *
 * Validation helpers used by auth screens and tests.
 * - Legacy validator functions (for compatibility)
 * - Zod schemas for react-hook-form + zodResolver
 */

import { z } from 'zod';
import { PASSWORD_REQUIREMENTS } from '../constants/authConstants';

export type Validator = (value: unknown, allValues?: Record<string, unknown>) => string | undefined;
type Translate = (key: string) => string;

function message(t: Translate | undefined, key: string, fallback: string): string {
  const translated = t?.(key);
  if (!translated || translated === key) return fallback;
  return translated;
}

function required(errorMessage: string): Validator {
  return (value) => {
    if (value == null) return errorMessage;
    if (typeof value === 'string' && value.trim().length === 0) return errorMessage;
    return undefined;
  };
}

function email(errorMessage: string): Validator {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return (value) => {
    const raw = String(value ?? '').trim();
    if (!raw) return undefined;
    return emailRegex.test(raw) ? undefined : errorMessage;
  };
}

function minLength(min: number, errorMessage: string): Validator {
  return (value) => {
    const raw = String(value ?? '');
    return raw.length >= min ? undefined : errorMessage;
  };
}

function maxLength(max: number, errorMessage: string): Validator {
  return (value) => {
    const raw = String(value ?? '');
    return raw.length <= max ? undefined : errorMessage;
  };
}

function pattern(regex: RegExp, errorMessage: string): Validator {
  return (value) => {
    const raw = String(value ?? '');
    if (!raw) return undefined;
    return regex.test(raw) ? undefined : errorMessage;
  };
}

function match(fieldName: string, errorMessage: string): Validator {
  return (value, allValues) => {
    const fieldValue = allValues?.[fieldName];
    return value === fieldValue ? undefined : errorMessage;
  };
}

function compose(...validators: Validator[]): Validator {
  return (value, allValues) => {
    for (const validate of validators) {
      const error = validate(value, allValues);
      if (error) return error;
    }
    return undefined;
  };
}

/**
 * Email Validator with localization support
 */
export const validateEmail = (t?: Translate): Validator =>
  compose(
    required(message(t, 'auth.validation.emailRequired', 'Email is required')),
    email(message(t, 'auth.validation.emailInvalid', 'Please enter a valid email address'))
  );

/**
 * Password Validator (basic)
 */
export const validatePassword = (t?: Translate): Validator =>
  required(message(t, 'auth.validation.passwordRequired', 'Password is required'));

/**
 * Strong Password Validator
 */
export const validateStrongPassword = (t?: Translate): Validator => {
  const validators: Validator[] = [
    required(message(t, 'auth.validation.passwordRequired', 'Password is required')),
    minLength(
      PASSWORD_REQUIREMENTS.MIN_LENGTH,
      message(
        t,
        'auth.validation.passwordTooShort',
        `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`
      )
    ),
    maxLength(
      PASSWORD_REQUIREMENTS.MAX_LENGTH,
      message(
        t,
        'auth.validation.passwordTooLong',
        `Password must be less than ${PASSWORD_REQUIREMENTS.MAX_LENGTH} characters`
      )
    ),
  ];

  if (PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE) {
    validators.push(
      pattern(
        /[A-Z]/,
        message(
          t,
          'auth.validation.passwordNoUppercase',
          'Password must contain at least one uppercase letter'
        )
      )
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE) {
    validators.push(
      pattern(
        /[a-z]/,
        message(
          t,
          'auth.validation.passwordNoLowercase',
          'Password must contain at least one lowercase letter'
        )
      )
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_NUMBER) {
    validators.push(
      pattern(
        /[0-9]/,
        message(t, 'auth.validation.passwordNoNumber', 'Password must contain at least one number')
      )
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_SPECIAL_CHAR) {
    const escaped = PASSWORD_REQUIREMENTS.SPECIAL_CHARS.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    validators.push(
      pattern(
        new RegExp(`[${escaped}]`),
        message(
          t,
          'auth.validation.passwordNoSpecial',
          'Password must contain at least one special character'
        )
      )
    );
  }

  return compose(...validators);
};

/**
 * Confirm Password Validator
 */
export const validateConfirmPassword = (
  passwordFieldName: string = 'password',
  t?: Translate
): Validator =>
  compose(
    required(message(t, 'auth.validation.passwordRequired', 'Please confirm your password')),
    match(
      passwordFieldName,
      message(t, 'auth.validation.passwordsDontMatch', 'Passwords do not match')
    )
  );

/**
 * Display Name Validator
 */
export const validateDisplayName = (t?: Translate): Validator =>
  compose(
    required(message(t, 'auth.validation.displayNameRequired', 'Display name is required')),
    minLength(
      2,
      message(
        t,
        'auth.validation.displayNameTooShort',
        'Display name must be at least 2 characters'
      )
    ),
    maxLength(50, 'Display name must be less than 50 characters')
  );

/**
 * Phone Number Validator
 */
export const validatePhoneNumber = (t?: Translate): Validator => {
  return (value) => {
    if (!value) return undefined;
    const cleaned = String(value).replace(/[\s\-()]/g, '');
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(cleaned)) {
      return message(t, 'auth.validation.phoneInvalid', 'Please enter a valid phone number');
    }
    return undefined;
  };
};

/**
 * Verification Code Validator
 */
export const validateVerificationCode = (t?: Translate): Validator =>
  compose(
    required(message(t, 'auth.validation.codeRequired', 'Verification code is required')),
    pattern(/^\d{6}$/, message(t, 'auth.validation.codeInvalid', 'Invalid verification code'))
  );

/**
 * Current Password Validator
 */
export const validateCurrentPassword = (t?: Translate): Validator =>
  required(message(t, 'auth.validation.currentPasswordRequired', 'Current password is required'));

/**
 * New Password Validator
 */
export const validateNewPassword = (t?: Translate): Validator =>
  compose(
    required(message(t, 'auth.validation.newPasswordRequired', 'New password is required')),
    validateStrongPassword(t)
  );

/**
 * Password Strength Checker
 */
export function checkPasswordStrength(password: string): { score: number; feedback: string[] } {
  if (!password) return { score: 0, feedback: ['Password is required'] };

  let score = 0;
  const feedback: string[] = [];

  if (password.length >= 8) score += 1;
  else feedback.push('Use at least 8 characters');

  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  else feedback.push('Add uppercase letters');

  if (/[a-z]/.test(password)) score += 1;
  else feedback.push('Add lowercase letters');

  if (/[0-9]/.test(password)) score += 1;
  else feedback.push('Add numbers');

  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  else feedback.push('Add special characters');

  const commonPatterns = [/^12345/, /^password/i, /^qwerty/i, /^abc123/i, /(.)\1{2,}/];
  for (const common of commonPatterns) {
    if (common.test(password)) {
      score = Math.max(0, score - 1);
      feedback.push('Avoid common patterns');
      break;
    }
  }

  const normalizedScore = Math.min(4, Math.max(0, Math.floor(score / 1.5)));
  return { score: normalizedScore, feedback: normalizedScore === 4 ? [] : feedback };
}

/**
 * Password strength label
 */
export function getPasswordStrengthLabel(score: number): { label: string; color: string } {
  switch (score) {
    case 0:
    case 1:
      return { label: 'Weak', color: '#EF4444' };
    case 2:
      return { label: 'Fair', color: '#F59E0B' };
    case 3:
      return { label: 'Good', color: '#10B981' };
    case 4:
      return { label: 'Strong', color: '#059669' };
    default:
      return { label: 'Weak', color: '#EF4444' };
  }
}

/**
 * Legacy schema objects (for compatibility with old validator map shape)
 */
export const signInValidationSchema = (t?: Translate) => ({
  email: validateEmail(t),
  password: validatePassword(t),
});

export const signUpValidationSchema = (t?: Translate) => ({
  email: validateEmail(t),
  password: validateStrongPassword(t),
  confirmPassword: validateConfirmPassword('password', t),
  displayName: validateDisplayName(t),
});

export const forgotPasswordValidationSchema = (t?: Translate) => ({
  email: validateEmail(t),
});

export const resetPasswordValidationSchema = (t?: Translate) => ({
  code: validateVerificationCode(t),
  newPassword: validateStrongPassword(t),
  confirmNewPassword: validateConfirmPassword('newPassword', t),
});

export const changePasswordValidationSchema = (t?: Translate) => ({
  currentPassword: validateCurrentPassword(t),
  newPassword: validateNewPassword(t),
  confirmNewPassword: validateConfirmPassword('newPassword', t),
});

export const updateProfileValidationSchema = (t?: Translate) => ({
  displayName: validateDisplayName(t),
  phoneNumber: validatePhoneNumber(t),
});

function strongPasswordSchema(t?: Translate) {
  let schema = z
    .string()
    .min(1, message(t, 'auth.validation.passwordRequired', 'Password is required'))
    .min(
      PASSWORD_REQUIREMENTS.MIN_LENGTH,
      message(
        t,
        'auth.validation.passwordTooShort',
        `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`
      )
    )
    .max(
      PASSWORD_REQUIREMENTS.MAX_LENGTH,
      message(
        t,
        'auth.validation.passwordTooLong',
        `Password must be less than ${PASSWORD_REQUIREMENTS.MAX_LENGTH} characters`
      )
    );

  if (PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE) {
    schema = schema.regex(
      /[A-Z]/,
      message(
        t,
        'auth.validation.passwordNoUppercase',
        'Password must contain at least one uppercase letter'
      )
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE) {
    schema = schema.regex(
      /[a-z]/,
      message(
        t,
        'auth.validation.passwordNoLowercase',
        'Password must contain at least one lowercase letter'
      )
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_NUMBER) {
    schema = schema.regex(
      /[0-9]/,
      message(t, 'auth.validation.passwordNoNumber', 'Password must contain at least one number')
    );
  }
  if (PASSWORD_REQUIREMENTS.REQUIRE_SPECIAL_CHAR) {
    const escaped = PASSWORD_REQUIREMENTS.SPECIAL_CHARS.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    schema = schema.regex(
      new RegExp(`[${escaped}]`),
      message(
        t,
        'auth.validation.passwordNoSpecial',
        'Password must contain at least one special character'
      )
    );
  }

  return schema;
}

/**
 * Zod Schemas for react-hook-form
 */
export const createSignInSchema = (t?: Translate) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, message(t, 'auth.validation.emailRequired', 'Email is required'))
      .email(message(t, 'auth.validation.emailInvalid', 'Please enter a valid email address')),
    password: z
      .string()
      .min(1, message(t, 'auth.validation.passwordRequired', 'Password is required')),
  });

export const createSignUpSchema = (t?: Translate) =>
  z
    .object({
      displayName: z
        .string()
        .trim()
        .min(1, message(t, 'auth.validation.displayNameRequired', 'Display name is required'))
        .min(
          2,
          message(
            t,
            'auth.validation.displayNameTooShort',
            'Display name must be at least 2 characters'
          )
        )
        .max(50, 'Display name must be less than 50 characters'),
      email: z
        .string()
        .trim()
        .min(1, message(t, 'auth.validation.emailRequired', 'Email is required'))
        .email(message(t, 'auth.validation.emailInvalid', 'Please enter a valid email address')),
      password: strongPasswordSchema(t),
      confirmPassword: z
        .string()
        .min(1, message(t, 'auth.validation.passwordRequired', 'Please confirm your password')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: message(t, 'auth.validation.passwordsDontMatch', 'Passwords do not match'),
      path: ['confirmPassword'],
    });

export const createForgotPasswordSchema = (t?: Translate) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, message(t, 'auth.validation.emailRequired', 'Email is required'))
      .email(message(t, 'auth.validation.emailInvalid', 'Please enter a valid email address')),
  });

export const createResetPasswordSchema = (t?: Translate) =>
  z
    .object({
      code: z
        .string()
        .min(1, message(t, 'auth.validation.codeRequired', 'Verification code is required'))
        .regex(/^\d{6}$/, message(t, 'auth.validation.codeInvalid', 'Invalid verification code')),
      newPassword: strongPasswordSchema(t),
      confirmNewPassword: z
        .string()
        .min(1, message(t, 'auth.validation.passwordRequired', 'Please confirm your password')),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      message: message(t, 'auth.validation.passwordsDontMatch', 'Passwords do not match'),
      path: ['confirmNewPassword'],
    });

export const createChangePasswordSchema = (t?: Translate) =>
  z
    .object({
      currentPassword: z
        .string()
        .min(
          1,
          message(t, 'auth.validation.currentPasswordRequired', 'Current password is required')
        ),
      newPassword: strongPasswordSchema(t),
      confirmNewPassword: z
        .string()
        .min(1, message(t, 'auth.validation.passwordRequired', 'Please confirm your password')),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      message: message(t, 'auth.validation.passwordsDontMatch', 'Passwords do not match'),
      path: ['confirmNewPassword'],
    });

export const createUpdateProfileSchema = (t?: Translate) =>
  z.object({
    displayName: z
      .string()
      .trim()
      .min(1, message(t, 'auth.validation.displayNameRequired', 'Display name is required'))
      .min(
        2,
        message(
          t,
          'auth.validation.displayNameTooShort',
          'Display name must be at least 2 characters'
        )
      )
      .max(50, 'Display name must be less than 50 characters'),
    phoneNumber: z
      .string()
      .trim()
      .optional()
      .transform((value) => value || '')
      .refine(
        (value) => {
          if (!value) return true;
          const cleaned = value.replace(/[\s\-()]/g, '');
          return /^\+?[1-9]\d{1,14}$/.test(cleaned);
        },
        message(t, 'auth.validation.phoneInvalid', 'Please enter a valid phone number')
      ),
  });
