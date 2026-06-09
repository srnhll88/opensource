/**
 * useFocusTrap - Focus Trap Hook for Modals and Dialogs
 */

import { useEffect } from 'react';
import { Platform, type View } from 'react-native';
import { setAccessibilityFocus } from './accessibilityShared';

export const useFocusTrap = (isActive: boolean, ref: React.RefObject<View | null>) => {
  useEffect(() => {
    if (!isActive || !ref.current || Platform.OS === 'web') {
      return;
    }

    const timer = setTimeout(() => {
      setAccessibilityFocus(ref.current);
    }, 100);

    return () => clearTimeout(timer);
  }, [isActive, ref]);
};

export default useFocusTrap;
