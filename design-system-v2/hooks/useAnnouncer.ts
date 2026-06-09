/**
 * Design System V2 - useAnnouncer Hook
 */

import { useCallback, useEffect, useRef } from 'react';
import { announceAccessibility } from './accessibilityShared';

export function useAnnouncer() {
  const pendingTimers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearTimers = useCallback(() => {
    pendingTimers.current.forEach((timer) => clearTimeout(timer));
    pendingTimers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const announce = useCallback((message: string) => {
    announceAccessibility(message, { queue: true });
  }, []);

  const announcePolite = useCallback((message: string, delay = 500) => {
    const timer = setTimeout(() => {
      announceAccessibility(message, { queue: true });
    }, delay);
    pendingTimers.current.push(timer);
  }, []);

  const announceAssertive = useCallback((message: string) => {
    announceAccessibility(message, { queue: false });
  }, []);

  const announceScreenChange = useCallback((screenName: string) => {
    const timer = setTimeout(() => {
      announceAccessibility(`${screenName}, screen`, { queue: false });
    }, 300);
    pendingTimers.current.push(timer);
  }, []);

  return {
    announce,
    announcePolite,
    announceAssertive,
    announceScreenChange,
    cancelPending: clearTimers,
  };
}

export default useAnnouncer;
