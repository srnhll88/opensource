/**
 * Design System V2 - PinInput (OTP) Component
 *
 * Secure, accessible input for one-time passwords and PIN codes.
 *
 * Features:
 * - Auto-focus navigation
 * - Paste handling
 * - Error states
 * - Haptic feedback
 * - Obscure text option
 *
 * @version 1.1.0
 */

import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing } from '../tokens';
import { Text } from './Text';

export interface PinInputProps {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  secure?: boolean;
  autoFocus?: boolean;
  error?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  inputStyle?: TextStyle;
  boxStyle?: ViewStyle;
}

interface PinDigitBoxProps {
  boxStyle?: ViewStyle;
  char: string;
  digitCount: number;
  disabled: boolean;
  error: boolean;
  focused: boolean;
  index: number;
  inputStyle?: TextStyle;
  secure: boolean;
  shakeX: Reanimated.SharedValue<number>;
}

const AnimatedView = Reanimated.createAnimatedComponent(View);

const PinDigitBox = memo<PinDigitBoxProps>(
  ({ boxStyle, char, digitCount, disabled, error, focused, index, inputStyle, secure, shakeX }) => {
    const { theme } = useTheme();
    const isFocusedBox = index === digitCount && focused && !disabled;
    const isFilled = char !== '';

    const animatedStyle = useAnimatedStyle<ViewStyle>(() => {
      return {
        transform: [{ translateX: shakeX.value }],
        borderColor: error
          ? theme.colors.semantic.error
          : isFocusedBox
            ? theme.colors.interactive.primary
            : isFilled
              ? theme.colors.border.primary
              : theme.colors.border.secondary,
        backgroundColor: isFocusedBox
          ? theme.colors.surface.primary
          : theme.colors.surface.secondary,
      };
    }, [error, isFilled, isFocusedBox, theme]);

    return (
      <AnimatedView
        style={[
          styles.box,
          {
            width: digitCount > 6 ? 40 : 50,
            height: digitCount > 6 ? 48 : 56,
            borderRadius: theme.borderRadius.md,
            borderWidth: isFocusedBox ? 2 : 1,
          },
          boxStyle,
          animatedStyle,
        ]}
        accessible={false}
      >
        <Text
          style={[
            styles.text,
            {
              fontSize: digitCount > 6 ? 20 : 24,
              color: theme.colors.text.primary,
            },
            inputStyle,
          ]}
        >
          {secure && char ? '\u2022' : char}
        </Text>
        {isFocusedBox ? (
          <View style={[styles.cursor, { backgroundColor: theme.colors.interactive.primary }]} />
        ) : null}
      </AnimatedView>
    );
  }
);

PinDigitBox.displayName = 'PinDigitBox';

export const PinInput: React.FC<PinInputProps> = ({
  length = 4,
  value = '',
  onChange,
  onComplete,
  secure = false,
  autoFocus = true,
  error = false,
  disabled = false,
  style,
  inputStyle,
  boxStyle,
}) => {
  const { trigger } = useHaptic();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (!error) {
      return;
    }

    trigger('error');
    shakeX.value = shouldAnimateVisuals
      ? withSequence(
          withTiming(10, { duration: 50 }),
          withTiming(-10, { duration: 50 }),
          withTiming(10, { duration: 50 }),
          withTiming(0, { duration: 50 })
        )
      : 0;
  }, [error, shakeX, shouldAnimateVisuals, trigger]);

  const handleChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    const truncated = cleaned.slice(0, length);

    onChange?.(truncated);

    if (truncated.length === length) {
      trigger('success');
      Keyboard.dismiss();
      onComplete?.(truncated);
      return;
    }

    if (truncated.length > value.length) {
      trigger('selection');
    }
  };

  const handleFocusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={handleFocusInput}
        accessibilityRole="button"
        accessibilityLabel="Focus PIN input"
        style={styles.touchable}
        disabled={disabled}
        accessible={false}
      >
        <View style={styles.boxContainer}>
          {Array.from({ length }).map((_, index) => (
            <PinDigitBox
              key={`pin-${index}`}
              boxStyle={boxStyle}
              char={value[index] || ''}
              digitCount={length}
              disabled={disabled}
              error={error}
              focused={focused}
              index={index}
              inputStyle={inputStyle}
              secure={secure}
              shakeX={shakeX}
            />
          ))}
        </View>
      </TouchableOpacity>

      <TextInput
        ref={inputRef}
        accessibilityLabel="PIN code"
        accessibilityHint={`Enter ${length} digits`}
        accessibilityState={{ disabled }}
        accessibilityValue={{ text: `${value.length} of ${length} digits entered` }}
        value={value}
        onChangeText={handleChange}
        maxLength={length}
        keyboardType={Platform.OS === 'ios' ? 'number-pad' : 'numeric'}
        style={styles.hiddenInput}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        editable={!disabled}
        textContentType="oneTimeCode"
        selectionColor="transparent"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
  touchable: {
    alignSelf: 'center',
  },
  boxContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: spacing[2],
    alignSelf: 'center',
    maxWidth: '100%',
  },
  box: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  text: {
    fontWeight: '600',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  cursor: {
    position: 'absolute',
    bottom: 10,
    width: '40%',
    height: 2,
    borderRadius: 1,
  },
});

export default PinInput;
