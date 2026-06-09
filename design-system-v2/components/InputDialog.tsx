/**
 * Input Dialog Component
 * Modal dialog for text input
 */

import React, { useState } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Text as RNText,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';

interface InputDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  placeholder?: string;
  defaultValue?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export const InputDialog: React.FC<InputDialogProps> = ({
  visible,
  title,
  message,
  placeholder,
  defaultValue = '',
  onConfirm,
  onCancel,
}) => {
  const { theme } = useTheme();
  const { reduceMotion } = useAccessibilitySnapshot();
  const [inputValue, setInputValue] = useState(defaultValue);

  const handleConfirm = () => {
    onConfirm(inputValue.trim());
    setInputValue('');
  };

  const handleCancel = () => {
    setInputValue('');
    onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.backdrop, { backgroundColor: theme.colors.background.overlay }]}
      >
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={handleCancel}
          accessibilityRole="button"
          accessibilityLabel="Dismiss dialog"
        />

        <View
          style={[
            styles.dialog,
            {
              backgroundColor: theme.colors.surface.primary,
              borderRadius: theme.borderRadius.lg,
              ...theme.shadows.lg,
            },
          ]}
          accessibilityViewIsModal
          accessibilityRole="alert"
        >
          {/* Title */}
          <RNText
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: theme.colors.text.primary,
              marginBottom: 8,
            }}
          >
            {title}
          </RNText>

          {/* Message */}
          {message && (
            <RNText
              style={{
                fontSize: 14,
                color: theme.colors.text.secondary,
                marginBottom: 16,
              }}
            >
              {message}
            </RNText>
          )}

          {/* Input */}
          <TextInput
            style={{
              backgroundColor: theme.colors.surface.secondary,
              borderColor: theme.colors.border.primary,
              borderWidth: 1,
              borderRadius: theme.borderRadius.md,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 16,
              color: theme.colors.text.primary,
              marginBottom: 24,
            }}
            placeholder={placeholder}
            placeholderTextColor={theme.colors.text.tertiary}
            value={inputValue}
            onChangeText={setInputValue}
            autoFocus
            onSubmitEditing={handleConfirm}
            accessibilityLabel={title}
            accessibilityHint={message || placeholder}
          />

          {/* Buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity
              onPress={handleCancel}
              style={[
                styles.button,
                {
                  backgroundColor: theme.colors.surface.secondary,
                  borderRadius: theme.borderRadius.md,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cancel input dialog"
            >
              <RNText
                style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: theme.colors.text.secondary,
                }}
              >
                Cancel
              </RNText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirm}
              style={[
                styles.button,
                {
                  backgroundColor: theme.colors.interactive.primary,
                  borderRadius: theme.borderRadius.md,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Confirm input dialog"
            >
              <RNText
                style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: theme.colors.primary.contrast,
                }}
              >
                Add
              </RNText>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdropTouch: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dialog: {
    width: '85%',
    maxWidth: 400,
    padding: 24,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
