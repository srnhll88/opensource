import React, { useEffect, useMemo } from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';
import { Text } from '../Text';
import { VStack } from '../Stack';
import { useTheme } from '../../theme';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import {
  getCardVisualRecipe,
  componentTokens,
  type VisualVariant,
  type VisualSize,
} from '../../tokens';

export interface FieldShellProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  disabled?: boolean;
  size?: VisualSize;
  variant?: VisualVariant;
  style?: StyleProp<ViewStyle>;
  inputWrapperStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  testID?: string;
}

let fieldShellIdCounter = 0;

export const FieldShell: React.FC<FieldShellProps> = ({
  label,
  helperText,
  errorText,
  disabled = false,
  size = 'md',
  variant = 'soft',
  style,
  inputWrapperStyle,
  children,
  testID,
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const visualRecipe = getCardVisualRecipe(theme, {
    size,
    variant: errorText ? 'outline' : variant,
    tone: errorText ? 'error' : 'primary',
    state: disabled ? 'disabled' : 'default',
    elevation: 'none',
  });
  const fieldIdBase = useMemo(() => {
    fieldShellIdCounter += 1;
    return `ds-field-shell-${fieldShellIdCounter}`;
  }, []);
  const labelId = `${fieldIdBase}-label`;
  const helperId = `${fieldIdBase}-helper`;
  const errorId = `${fieldIdBase}-error`;

  useEffect(() => {
    if (!screenReader || !errorText) {
      return;
    }

    announceAccessibility(errorText, { queue: true });
  }, [errorText, screenReader]);

  const resolvedHint = errorText || helperText;
  const enhancedChild = useMemo(() => {
    if (!React.isValidElement(children)) {
      return children;
    }

    const childElement = children as React.ReactElement<Record<string, unknown>>;
    const childProps = childElement.props as Record<string, unknown>;
    const mergedAccessibilityState =
      typeof childProps.accessibilityState === 'object' && childProps.accessibilityState !== null
        ? {
            ...(childProps.accessibilityState as Record<string, unknown>),
            disabled,
          }
        : { disabled };

    return React.cloneElement(childElement, {
      accessibilityLabel: childProps.accessibilityLabel ?? label,
      accessibilityHint: childProps.accessibilityHint ?? resolvedHint,
      accessibilityState: mergedAccessibilityState,
      testID: childProps.testID ?? (testID ? `${testID}-control` : undefined),
    });
  }, [children, disabled, label, resolvedHint, testID]);

  return (
    <VStack spacing={0} style={style} testID={testID}>
      {label ? (
        <Text
          nativeID={labelId}
          variant="caption"
          style={{ marginBottom: componentTokens.form.fieldGap }}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={[
          visualRecipe.containerStyle,
          { minHeight: componentTokens.form.inputMinHeight, justifyContent: 'center' },
          inputWrapperStyle,
        ]}
      >
        {enhancedChild}
      </View>
      {errorText ? (
        <Text
          nativeID={errorId}
          variant="caption"
          color={theme.colors.semantic.error}
          accessibilityLiveRegion="polite"
          style={{ marginTop: componentTokens.form.helperGap }}
        >
          {errorText}
        </Text>
      ) : helperText ? (
        <Text
          nativeID={helperId}
          variant="caption"
          color={theme.colors.text.tertiary}
          style={{ marginTop: componentTokens.form.helperGap }}
        >
          {helperText}
        </Text>
      ) : null}
    </VStack>
  );
};

export default FieldShell;
