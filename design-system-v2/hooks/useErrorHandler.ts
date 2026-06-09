/**
 * useErrorHandler Hook
 */

import { useCallback, useRef, useState } from 'react';
import { haptics } from '../utils/haptics';
import { alert } from '../utils/alert';

export interface ErrorState {
  hasError: boolean;
  error: Error | null;
  errorCode: string | null;
  errorMessage: string;
  retryCount: number;
  canRetry: boolean;
}

export interface UseErrorHandlerOptions {
  maxRetries?: number;
  hapticFeedback?: boolean;
  showAlert?: boolean;
  errorMessages?: Record<string, string>;
  onError?: (error: Error, code: string | null) => void;
  onRetrySuccess?: () => void;
}

export interface UseErrorHandlerReturn {
  errorState: ErrorState;
  isLoading: boolean;
  canRetry: boolean;
  execute: <T>(operation: () => Promise<T>) => Promise<T | null>;
  retry: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
  setError: (error: Error, code?: string) => void;
}

function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === 'string' ? error : 'Unknown error');
}

function classifyError(error: Error): { code: string; userMessage: string } {
  const message = error.message.toLowerCase();

  if (message.includes('network') || message.includes('fetch') || message.includes('timeout')) {
    return { code: 'NETWORK_ERROR', userMessage: 'Connection failed. Please check your internet.' };
  }

  if (
    message.includes('unauthorized') ||
    message.includes('unauthenticated') ||
    message.includes('auth')
  ) {
    return { code: 'AUTH_ERROR', userMessage: 'Please sign in again.' };
  }

  if (message.includes('validation') || message.includes('invalid')) {
    return { code: 'VALIDATION_ERROR', userMessage: error.message };
  }

  if (message.includes('not found') || message.includes('404')) {
    return { code: 'NOT_FOUND', userMessage: 'The requested item was not found.' };
  }

  if (message.includes('conflict') || message.includes('modified') || message.includes('version')) {
    return {
      code: 'CONFLICT_ERROR',
      userMessage: 'This item was modified. Please refresh and try again.',
    };
  }

  if (
    message.includes('permission') ||
    message.includes('forbidden') ||
    message.includes('access denied')
  ) {
    return { code: 'PERMISSION_ERROR', userMessage: "You don't have permission to do this." };
  }

  if (message.includes('database') || message.includes('sql') || message.includes('powersync')) {
    return { code: 'DATABASE_ERROR', userMessage: 'A database error occurred. Please try again.' };
  }

  return { code: 'UNKNOWN_ERROR', userMessage: 'Something went wrong. Please try again.' };
}

const DEFAULT_ERROR_MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Connection failed. Please check your internet.',
  AUTH_ERROR: 'Please sign in again.',
  VALIDATION_ERROR: 'Please check your input.',
  NOT_FOUND: 'The requested item was not found.',
  CONFLICT_ERROR: 'This item was modified. Please refresh and try again.',
  PERMISSION_ERROR: "You don't have permission to do this.",
  DATABASE_ERROR: 'A database error occurred. Please try again.',
  UNKNOWN_ERROR: 'Something went wrong. Please try again.',
};

const RETRYABLE_ERRORS = ['NETWORK_ERROR', 'DATABASE_ERROR', 'UNKNOWN_ERROR'] as const;

const INITIAL_ERROR_STATE: ErrorState = {
  hasError: false,
  error: null,
  errorCode: null,
  errorMessage: '',
  retryCount: 0,
  canRetry: false,
};

export function useErrorHandler(options: UseErrorHandlerOptions = {}): UseErrorHandlerReturn {
  const {
    maxRetries = 3,
    hapticFeedback = true,
    showAlert = false,
    errorMessages = {},
    onError,
    onRetrySuccess,
  } = options;

  const [errorState, setErrorState] = useState<ErrorState>(INITIAL_ERROR_STATE);
  const [isLoading, setIsLoading] = useState(false);
  const lastOperationRef = useRef<(() => Promise<unknown>) | null>(null);
  const retryCountRef = useRef(0);

  const handleError = useCallback(
    (incomingError: unknown, baseRetryCount = retryCountRef.current) => {
      const error = toError(incomingError);
      const { code, userMessage } = classifyError(error);
      const customMessage = errorMessages[code] || DEFAULT_ERROR_MESSAGES[code] || userMessage;
      const nextRetryCount = baseRetryCount + 1;
      const isRetryable = RETRYABLE_ERRORS.includes(code as (typeof RETRYABLE_ERRORS)[number]);
      const canRetry = isRetryable && nextRetryCount <= maxRetries;

      retryCountRef.current = nextRetryCount;

      if (hapticFeedback) {
        haptics.error();
      }

      if (showAlert) {
        alert.error({ title: 'Error', message: customMessage, haptic: false });
      }

      setErrorState({
        hasError: true,
        error,
        errorCode: code,
        errorMessage: customMessage,
        retryCount: nextRetryCount,
        canRetry,
      });

      onError?.(error, code);
    },
    [errorMessages, hapticFeedback, maxRetries, onError, showAlert]
  );

  const execute = useCallback(
    async <T>(operation: () => Promise<T>): Promise<T | null> => {
      lastOperationRef.current = operation as () => Promise<unknown>;
      retryCountRef.current = 0;
      setIsLoading(true);
      setErrorState(INITIAL_ERROR_STATE);

      try {
        const result = await operation();
        retryCountRef.current = 0;
        setErrorState(INITIAL_ERROR_STATE);
        return result;
      } catch (error) {
        handleError(error, 0);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [handleError]
  );

  const retry = useCallback(async () => {
    if (!lastOperationRef.current || !errorState.canRetry) {
      return;
    }

    setIsLoading(true);

    try {
      await lastOperationRef.current();
      retryCountRef.current = 0;
      setErrorState(INITIAL_ERROR_STATE);

      if (hapticFeedback) {
        haptics.success();
      }

      onRetrySuccess?.();
    } catch (error) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  }, [errorState.canRetry, handleError, hapticFeedback, onRetrySuccess]);

  const clearError = useCallback(() => {
    retryCountRef.current = 0;
    setErrorState(INITIAL_ERROR_STATE);
  }, []);

  const reset = useCallback(() => {
    retryCountRef.current = 0;
    setErrorState(INITIAL_ERROR_STATE);
    setIsLoading(false);
    lastOperationRef.current = null;
  }, []);

  const setError = useCallback(
    (incomingError: Error, code?: string) => {
      const error = toError(incomingError);
      const classified = classifyError(error);
      const finalCode = code || classified.code;
      const isRetryable = RETRYABLE_ERRORS.includes(finalCode as (typeof RETRYABLE_ERRORS)[number]);
      const customMessage =
        errorMessages[finalCode] || DEFAULT_ERROR_MESSAGES[finalCode] || classified.userMessage;

      retryCountRef.current = 0;

      setErrorState({
        hasError: true,
        error,
        errorCode: finalCode,
        errorMessage: customMessage,
        retryCount: 0,
        canRetry: isRetryable && maxRetries > 0,
      });
    },
    [errorMessages, maxRetries]
  );

  return {
    errorState,
    isLoading,
    canRetry: errorState.canRetry,
    execute,
    retry,
    clearError,
    reset,
    setError,
  };
}

export default useErrorHandler;
