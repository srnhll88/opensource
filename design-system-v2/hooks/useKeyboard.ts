/**
 * useKeyboard - Keyboard Handling Hook
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform, type EmitterSubscription, type KeyboardEvent } from 'react-native';

interface KeyboardState {
  isVisible: boolean;
  keyboardHeight: number;
  screenY: number;
  animationDuration: number;
  animationEasing?: string;
}

const INITIAL_STATE: KeyboardState = {
  isVisible: false,
  keyboardHeight: 0,
  screenY: 0,
  animationDuration: 0,
  animationEasing: undefined,
};

export const useKeyboard = () => {
  const [keyboardState, setKeyboardState] = useState<KeyboardState>(INITIAL_STATE);

  const handleShow = useCallback((event: KeyboardEvent) => {
    setKeyboardState({
      isVisible: true,
      keyboardHeight: event.endCoordinates.height,
      screenY: event.endCoordinates.screenY,
      animationDuration: event.duration ?? 0,
      animationEasing: event.easing,
    });
  }, []);

  const handleHide = useCallback((event?: KeyboardEvent) => {
    setKeyboardState({
      isVisible: false,
      keyboardHeight: 0,
      screenY: event?.endCoordinates.screenY ?? 0,
      animationDuration: event?.duration ?? 0,
      animationEasing: event?.easing,
    });
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const frameEvent = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow';

    const subscriptions: EmitterSubscription[] = [
      Keyboard.addListener(showEvent, handleShow),
      Keyboard.addListener(hideEvent, handleHide),
      Keyboard.addListener(frameEvent, handleShow),
    ];

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [handleHide, handleShow]);

  const dismiss = useCallback(() => Keyboard.dismiss(), []);

  return useMemo(
    () => ({
      ...keyboardState,
      dismiss,
    }),
    [dismiss, keyboardState]
  );
};

export default useKeyboard;
