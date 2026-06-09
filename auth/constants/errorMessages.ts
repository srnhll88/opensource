/**
 * Auth Error Messages
 *
 * User-friendly error messages mapped to auth error codes
 * These are fallbacks - prefer using localization system
 *
 * @version 1.0.0
 */

import { AuthErrorCode } from '../types/auth.types';

/**
 * Error Message Map
 * Maps Firebase auth error codes to user-friendly messages
 */
export const ERROR_MESSAGES: Record<string, string> = {
  // Sign In Errors
  [AuthErrorCode.INVALID_EMAIL]: 'Please enter a valid email address',
  [AuthErrorCode.USER_DISABLED]: 'This account has been disabled. Please contact support',
  [AuthErrorCode.USER_NOT_FOUND]: 'No account found with this email',
  [AuthErrorCode.WRONG_PASSWORD]: 'Incorrect password. Please try again',
  [AuthErrorCode.INVALID_CREDENTIAL]: 'Invalid email or password',

  // Sign Up Errors
  [AuthErrorCode.EMAIL_ALREADY_IN_USE]: 'An account with this email already exists',
  [AuthErrorCode.WEAK_PASSWORD]: 'Password is too weak. Please use a stronger password',
  [AuthErrorCode.OPERATION_NOT_ALLOWED]: 'This sign-in method is not enabled',

  // Email Verification
  [AuthErrorCode.EMAIL_NOT_VERIFIED]: 'Please verify your email address',
  [AuthErrorCode.TOO_MANY_REQUESTS]: 'Too many attempts. Please try again later',

  // Password Reset
  [AuthErrorCode.EXPIRED_ACTION_CODE]: 'This link has expired. Please request a new one',
  [AuthErrorCode.INVALID_ACTION_CODE]: 'This link is invalid or has already been used',

  // Token Errors
  [AuthErrorCode.TOKEN_EXPIRED]: 'Your session has expired. Please sign in again',
  [AuthErrorCode.TOKEN_REVOKED]: 'Your session is no longer valid. Please sign in again',

  // Network Errors
  [AuthErrorCode.NETWORK_REQUEST_FAILED]: 'Network error. Please check your connection',
  [AuthErrorCode.TIMEOUT]: 'Request timed out. Please try again',

  // Biometric Errors
  [AuthErrorCode.BIOMETRIC_NOT_AVAILABLE]:
    'Biometric authentication is not available on this device',
  [AuthErrorCode.BIOMETRIC_NOT_ENROLLED]:
    'No biometric credentials enrolled. Please set up biometric authentication in your device settings',
  [AuthErrorCode.BIOMETRIC_FAILED]: 'Biometric authentication failed',

  // General
  [AuthErrorCode.UNKNOWN]: 'An unexpected error occurred. Please try again',
  [AuthErrorCode.REQUIRES_RECENT_LOGIN]:
    'For security, please sign in again to complete this action',
};

/**
 * Get user-friendly error message
 */
export function getErrorMessage(errorCode: string): string {
  return (
    ERROR_MESSAGES[errorCode] ||
    ERROR_MESSAGES[AuthErrorCode.UNKNOWN] ||
    'An unexpected error occurred'
  );
}

/**
 * Validation Error Messages
 */
export const VALIDATION_MESSAGES = {
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Please enter a valid email address',
  PASSWORD_REQUIRED: 'Password is required',
  PASSWORD_TOO_SHORT: 'Password must be at least 8 characters',
  PASSWORD_NO_UPPERCASE: 'Password must contain at least one uppercase letter',
  PASSWORD_NO_LOWERCASE: 'Password must contain at least one lowercase letter',
  PASSWORD_NO_NUMBER: 'Password must contain at least one number',
  PASSWORD_NO_SPECIAL: 'Password must contain at least one special character',
  PASSWORDS_DONT_MATCH: 'Passwords do not match',
  DISPLAY_NAME_REQUIRED: 'Display name is required',
  DISPLAY_NAME_TOO_SHORT: 'Display name must be at least 2 characters',
  PHONE_INVALID: 'Please enter a valid phone number',
  CURRENT_PASSWORD_REQUIRED: 'Current password is required',
  NEW_PASSWORD_REQUIRED: 'New password is required',
  CODE_REQUIRED: 'Verification code is required',
  CODE_INVALID: 'Invalid verification code',
} as const;
