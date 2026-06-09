/**
 * useToast.ts
 * Hook for managing in-app toast notifications
 */

import { useState, useCallback, useRef } from 'react';
import { ToastType, ToastPosition } from '../components/Toast';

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
 * Toast state
 */
export interface ToastState {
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
 * Toast queue item
 */
interface QueuedToast extends ToastConfig {
  id: string;
}

/**
 * Default toast state
 */
const DEFAULT_STATE: ToastState = {
  visible: false,
  type: 'default',
  title: '',
  message: undefined,
  duration: 4000,
  position: 'top',
  showIcon: true,
  showCloseButton: true,
  action: undefined,
  onPress: undefined,
};

/**
 * useToast hook
 */
export function useToast() {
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
      duration: nextToast.duration || 4000,
      position: nextToast.position || 'top',
      showIcon: nextToast.showIcon !== false,
      showCloseButton: nextToast.showCloseButton !== false,
      action: nextToast.action,
      onPress: nextToast.onPress,
    });
  }, []);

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

  return {
    // State
    ...state,

    // Methods
    show,
    success,
    error,
    warning,
    info,
    hide,
    clearQueue,
    onDismiss: handleDismiss,
  };
}

export default useToast;
