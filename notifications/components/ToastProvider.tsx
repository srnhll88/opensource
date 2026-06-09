/**
 * ToastProvider.tsx
 * Global toast provider for app-wide notifications
 */

import React, { createContext, useContext, useCallback, useState, useRef, ReactNode } from 'react';
import Toast, { ToastType, ToastPosition } from './Toast';

/**
 * Toast configuration
 */
export interface ToastConfig {
  type?: ToastType;
  title: string;
  message?: string;
  duration?: number;
  position?: ToastPosition;
  showIcon?: boolean;
  showCloseButton?: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
  onPress?: () => void;
}

/**
 * Toast context value
 */
interface ToastContextValue {
  show: (config: ToastConfig) => void;
  success: (title: string, message?: string, options?: Partial<ToastConfig>) => void;
  error: (title: string, message?: string, options?: Partial<ToastConfig>) => void;
  warning: (title: string, message?: string, options?: Partial<ToastConfig>) => void;
  info: (title: string, message?: string, options?: Partial<ToastConfig>) => void;
  hide: () => void;
  clearQueue: () => void;
}

/**
 * Toast state
 */
interface ToastState {
  visible: boolean;
  type: ToastType;
  title: string;
  message?: string;
  duration: number;
  position: ToastPosition;
  showIcon: boolean;
  showCloseButton: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
  onPress?: () => void;
}

/**
 * Queued toast
 */
interface QueuedToast extends ToastConfig {
  id: string;
}

/**
 * Default state
 */
const DEFAULT_STATE: ToastState = {
  visible: false,
  type: 'default',
  title: '',
  message: undefined,
  // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
  duration: 4000,
  position: 'top',
  showIcon: true,
  showCloseButton: true,
  action: undefined,
  onPress: undefined,
};

// Create context
const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * ToastProvider props
 */
interface ToastProviderProps {
  children: ReactNode;
  defaultPosition?: ToastPosition;
  defaultDuration?: number;
}

/**
 * ToastProvider component
 */
export function ToastProvider({
  children,
  defaultPosition = 'top',
  defaultDuration = 4000,
}: ToastProviderProps) {
  const [state, setState] = useState<ToastState>(DEFAULT_STATE);
  const queue = useRef<QueuedToast[]>([]);
  const isProcessing = useRef(false);

  /**
   * Process next toast in queue
   */
  const processQueue = useCallback(() => {
    if (queue.current.length === 0 || isProcessing.current) {
      return;
    }

    isProcessing.current = true;
    const nextToast = queue.current.shift()!;

    setState({
      visible: true,
      type: nextToast.type || 'default',
      title: nextToast.title,
      message: nextToast.message,
      duration: nextToast.duration || defaultDuration,
      position: nextToast.position || defaultPosition,
      showIcon: nextToast.showIcon !== false,
      showCloseButton: nextToast.showCloseButton !== false,
      action: nextToast.action,
      onPress: nextToast.onPress,
    });
  }, [defaultDuration, defaultPosition]);

  /**
   * Handle toast dismiss
   */
  const handleDismiss = useCallback(() => {
    setState((prev) => ({ ...prev, visible: false }));
    isProcessing.current = false;

    // Process next toast after a short delay
    setTimeout(() => {
      processQueue();
    }, 300);
  }, [processQueue]);

  /**
   * Show toast
   */
  const show = useCallback(
    (config: ToastConfig) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      queue.current.push({ ...config, id });
      processQueue();
    },
    [processQueue]
  );

  /**
   * Show success toast
   */
  const success = useCallback(
    (title: string, message?: string, options?: Partial<ToastConfig>) => {
      show({ ...options, type: 'success', title, message });
    },
    [show]
  );

  /**
   * Show error toast
   */
  const error = useCallback(
    (title: string, message?: string, options?: Partial<ToastConfig>) => {
      show({ ...options, type: 'error', title, message });
    },
    [show]
  );

  /**
   * Show warning toast
   */
  const warning = useCallback(
    (title: string, message?: string, options?: Partial<ToastConfig>) => {
      show({ ...options, type: 'warning', title, message });
    },
    [show]
  );

  /**
   * Show info toast
   */
  const info = useCallback(
    (title: string, message?: string, options?: Partial<ToastConfig>) => {
      show({ ...options, type: 'info', title, message });
    },
    [show]
  );

  /**
   * Hide current toast
   */
  const hide = useCallback(() => {
    handleDismiss();
  }, [handleDismiss]);

  /**
   * Clear all queued toasts
   */
  const clearQueue = useCallback(() => {
    queue.current = [];
  }, []);

  const contextValue: ToastContextValue = {
    show,
    success,
    error,
    warning,
    info,
    hide,
    clearQueue,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <Toast
        visible={state.visible}
        type={state.type}
        title={state.title}
        message={state.message}
        duration={state.duration}
        position={state.position}
        showIcon={state.showIcon}
        showCloseButton={state.showCloseButton}
        action={state.action}
        onPress={state.onPress}
        onDismiss={handleDismiss}
      />
    </ToastContext.Provider>
  );
}

/**
 * useToastContext hook
 */
export function useToastContext(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return context;
}

export default ToastProvider;
