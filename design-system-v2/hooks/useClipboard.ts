/**
 * Clipboard Hook
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as Clipboard from 'expo-clipboard';

export function useClipboard() {
  const [hasCopied, setHasCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const copyToClipboard = useCallback(async (text: string) => {
    await Clipboard.setStringAsync(text);
    setHasCopied(true);

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    resetTimerRef.current = setTimeout(() => {
      setHasCopied(false);
    }, 2000);
  }, []);

  const reset = useCallback(() => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setHasCopied(false);
  }, []);

  const getString = useCallback(async () => Clipboard.getStringAsync(), []);

  return {
    hasCopied,
    copied: hasCopied,
    copy: copyToClipboard,
    copyToClipboard,
    readText: getString,
    getString,
    reset,
  };
}

export default useClipboard;
