/**
 * Design System V2 - FocusRing (Compatibility Wrapper)
 *
 * @deprecated Prefer `FocusRing` from `design-system-v2/components/primitives`
 * for all new code.
 */

import { logger } from '../../shared/logger';

const log = logger.child('FocusRing');

import React, { useCallback, useEffect, useState } from 'react';
import {
  type AccessibilityActionEvent,
  Pressable,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { borderRadius as borderRadiusTokens } from '../tokens';
import {
  FocusRing as PrimitiveFocusRing,
  type PrimitiveFocusRingProps,
} from './primitives/FocusRing';

let hasWarnedFocusRingDeprecation = false;

export interface FocusRingProps {
  children: React.ReactNode;
  color?: string;
  width?: number;
  offset?: number;
  borderRadius?: number;
  visible?: boolean;
  accessibilityOnly?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const FocusRing: React.FC<FocusRingProps> = ({
  children,
  color,
  width,
  offset,
  borderRadius = borderRadiusTokens.lg,
  visible,
  accessibilityOnly = false,
  style,
  testID,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isAccessibilityFocused, setIsAccessibilityFocused] = useState(false);

  useEffect(() => {
    if (__DEV__ && !hasWarnedFocusRingDeprecation) {
      hasWarnedFocusRingDeprecation = true;
      // eslint-disable-next-line no-console
      log.warn(
        '[design-system-v2] FocusRing from components/FocusRing is deprecated. Use components/primitives/FocusRing.'
      );
    }
  }, []);

  const handleFocus = useCallback(() => {
    if (!accessibilityOnly) {
      setIsFocused(true);
    }
  }, [accessibilityOnly]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    setIsAccessibilityFocused(false);
  }, []);

  const handleAccessibilityAction = useCallback(({ nativeEvent }: AccessibilityActionEvent) => {
    if (nativeEvent.actionName === 'activate') {
      setIsAccessibilityFocused(true);
    }
  }, []);

  const legacyVisible = accessibilityOnly
    ? isAccessibilityFocused
    : isFocused || isAccessibilityFocused;

  const resolvedVisible = visible ?? legacyVisible;
  const primitiveProps: PrimitiveFocusRingProps = {
    visible: resolvedVisible,
    color,
    width,
    offset,
    radius: borderRadius,
    style,
    testID,
    children: (
      <Pressable
        pointerEvents="box-none"
        collapsable={false}
        accessible={false}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onAccessibilityAction={handleAccessibilityAction}
        accessibilityActions={[{ name: 'activate' }]}
      >
        {children}
      </Pressable>
    ),
  };

  return <PrimitiveFocusRing {...primitiveProps} />;
};

export default FocusRing;
