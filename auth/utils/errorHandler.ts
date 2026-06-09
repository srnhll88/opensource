/**
 * Auth Error Handler
 *
 * Centralized error handling for authentication operations
 * Maps auth errors to user-friendly messages with localization support
 *
 * @version 2.0.0 - Supabase Migration
 */

import { AuthErrorCode, type AuthError } from '../types/auth.types';
import { ERROR_MESSAGES, getErrorMessage } from '../constants/errorMessages';

import { logger as baseLogger } from '../../shared/logger';

const logger = baseLogger.child('AuthError');

/**
 * Parse Auth Error
 */
export function parseAuthError(error: any): AuthError {
  // If it's already an AuthError, return it
  if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
    return {
      code: error.code || AuthErrorCode.UNKNOWN,
      message: error.message || 'An unknown error occurred',
      originalError: error,
    };
  }

  // Handle string errors
  if (typeof error === 'string') {
    return {
      code: AuthErrorCode.UNKNOWN,
      message: error,
      originalError: error,
    };
  }

  // Handle Error objects
  if (error instanceof Error) {
    // Check if it's a Supabase error with a code
    const authError = error as any;
    if (authError.code) {
      return {
        code: authError.code,
        message: getErrorMessage(authError.code),
        originalError: error,
      };
    }

    return {
      code: AuthErrorCode.UNKNOWN,
      message: error.message || 'An unknown error occurred',
      originalError: error,
    };
  }

  // Default unknown error
  return {
    code: AuthErrorCode.UNKNOWN,
    message: 'An unknown error occurred',
    originalError: error,
  };
}

/**
 * Get localized error message
 */
export function getLocalizedErrorMessage(error: any, t?: (key: string) => string): string {
  const authError = parseAuthError(error);

  // If translation function provided, try to get localized message
  if (t) {
    // Map error codes to translation keys
    const errorKeyMap: Record<string, string> = {
      [AuthErrorCode.INVALID_EMAIL]: 'auth.errors.invalidEmail',
      [AuthErrorCode.USER_DISABLED]: 'auth.errors.userDisabled',
      [AuthErrorCode.USER_NOT_FOUND]: 'auth.errors.userNotFound',
      [AuthErrorCode.WRONG_PASSWORD]: 'auth.errors.wrongPassword',
      [AuthErrorCode.INVALID_CREDENTIAL]: 'auth.errors.invalidCredential',
      [AuthErrorCode.EMAIL_ALREADY_IN_USE]: 'auth.errors.emailAlreadyInUse',
      [AuthErrorCode.WEAK_PASSWORD]: 'auth.errors.weakPassword',
      [AuthErrorCode.OPERATION_NOT_ALLOWED]: 'auth.errors.operationNotAllowed',
      [AuthErrorCode.EMAIL_NOT_VERIFIED]: 'auth.errors.emailNotVerified',
      [AuthErrorCode.TOO_MANY_REQUESTS]: 'auth.errors.tooManyRequests',
      [AuthErrorCode.EXPIRED_ACTION_CODE]: 'auth.errors.expiredActionCode',
      [AuthErrorCode.INVALID_ACTION_CODE]: 'auth.errors.invalidActionCode',
      [AuthErrorCode.TOKEN_EXPIRED]: 'auth.errors.tokenExpired',
      [AuthErrorCode.TOKEN_REVOKED]: 'auth.errors.tokenRevoked',
      [AuthErrorCode.NETWORK_REQUEST_FAILED]: 'auth.errors.networkError',
      [AuthErrorCode.TIMEOUT]: 'auth.errors.timeout',
      [AuthErrorCode.UNKNOWN]: 'auth.errors.unknown',
      [AuthErrorCode.REQUIRES_RECENT_LOGIN]: 'auth.errors.requiresRecentLogin',
    };

    const translationKey = errorKeyMap[authError.code];
    if (translationKey) {
      try {
        const localizedMessage = t(translationKey);
        // If translation exists and is not the key itself
        if (localizedMessage && localizedMessage !== translationKey) {
          return localizedMessage;
        }
      } catch (e) {
        logger.warn('Translation failed', { key: translationKey, error: e });
      }
    }
  }

  // Fallback to error message or default
  return authError.message;
}

/**
 * Handle auth error and log it
 */
export function handleAuthError(
  error: any,
  context: string,
  t?: (key: string) => string
): AuthError {
  const authError = parseAuthError(error);

  // Log the error
  logger.error(`${context} failed`, {
    code: authError.code,
    message: authError.message,
  });

  // Get user-friendly message
  const userMessage = getLocalizedErrorMessage(error, t);

  return {
    ...authError,
    message: userMessage,
  };
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
  const authError = parseAuthError(error);
  return (
    authError.code === AuthErrorCode.NETWORK_REQUEST_FAILED ||
    authError.code === AuthErrorCode.TIMEOUT
  );
}

/**
 * Check if error requires re-authentication
 */
export function requiresRecentLogin(error: any): boolean {
  const authError = parseAuthError(error);
  return authError.code === AuthErrorCode.REQUIRES_RECENT_LOGIN;
}

/**
 * Check if error is related to email verification
 */
export function isEmailVerificationError(error: any): boolean {
  const authError = parseAuthError(error);
  return authError.code === AuthErrorCode.EMAIL_NOT_VERIFIED;
}

/**
 * Check if error is rate limiting
 */
export function isRateLimitError(error: any): boolean {
  const authError = parseAuthError(error);
  return authError.code === AuthErrorCode.TOO_MANY_REQUESTS;
}

/**
 * Should retry the operation?
 */
export function shouldRetry(error: any, attemptNumber: number, maxRetries: number = 3): boolean {
  if (attemptNumber >= maxRetries) {
    return false;
  }

  const authError = parseAuthError(error);

  // Retry on network errors
  if (isNetworkError(authError)) {
    return true;
  }

  // Don't retry on user errors
  const nonRetryableCodes = [
    AuthErrorCode.INVALID_EMAIL,
    AuthErrorCode.USER_DISABLED,
    AuthErrorCode.USER_NOT_FOUND,
    AuthErrorCode.WRONG_PASSWORD,
    AuthErrorCode.INVALID_CREDENTIAL,
    AuthErrorCode.EMAIL_ALREADY_IN_USE,
    AuthErrorCode.WEAK_PASSWORD,
    AuthErrorCode.INVALID_ACTION_CODE,
    AuthErrorCode.EXPIRED_ACTION_CODE,
    AuthErrorCode.REQUIRES_RECENT_LOGIN,
  ];

  return !nonRetryableCodes.includes(authError.code as AuthErrorCode);
}

/**
 * Get retry delay in milliseconds (exponential backoff)
 */
export function getRetryDelay(attemptNumber: number): number {
  const baseDelay = 1000; // 1 second
  const maxDelay = 30000; // 30 seconds
  const delay = baseDelay * Math.pow(2, attemptNumber);
  return Math.min(delay, maxDelay);
}

/**
 * Create auth error from message
 */
export function createAuthError(
  message: string,
  code: AuthErrorCode = AuthErrorCode.UNKNOWN
): AuthError {
  return {
    code,
    message,
  };
}
