/**
 * Design System V2 - TagInput Component
 *
 * Tag entry with chips, autocomplete suggestions, and keyboard support.
 *
 * Features:
 * - Inline chip display with remove buttons
 * - Autocomplete dropdown from suggestions
 * - Comma/Enter to add tags
 * - Backspace to remove last tag
 * - Max tags limit
 * - Duplicate prevention
 * - Custom tag validation
 * - Theme-aware colors
 * - Accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Pressable,
  FlatList,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface TagInputProps {
  /** Current tags */
  value?: string[];
  tags?: string[]; // Legacy alias
  /** Called when tags change */
  onValueChange?: (tags: string[]) => void;
  onTagsChange?: (tags: string[]) => void; // Legacy alias
  /** Autocomplete suggestions */
  suggestions?: string[];
  /** Placeholder text */
  placeholder?: string;
  /** Maximum number of tags */
  maxTags?: number;
  /** Custom validation for new tags */
  validate?: (tag: string) => boolean | string;
  /** Whether to allow duplicates */
  allowDuplicates?: boolean;
  /** Whether tags are case-sensitive */
  caseSensitive?: boolean;
  /** Label */
  label?: string;
  /** Helper text */
  helperText?: string;
  /** Error message */
  error?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Style override */
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TagInput: React.FC<TagInputProps> = ({
  value,
  tags,
  onValueChange,
  onTagsChange,
  suggestions = [],
  placeholder = 'Add tag...',
  maxTags,
  validate,
  allowDuplicates = false,
  caseSensitive = false,
  label,
  helperText,
  error,
  disabled = false,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic, notification: triggerHapticNotification } = useHaptic();
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const resolvedTags = value ?? tags ?? [];
  const emitTagsChange = onValueChange ?? onTagsChange ?? (() => {});

  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const canAddMore = !maxTags || resolvedTags.length < maxTags;

  // Filter suggestions
  const filteredSuggestions = useMemo(() => {
    if (!inputValue.trim()) return [];

    const query = caseSensitive ? inputValue.trim() : inputValue.trim().toLowerCase();

    return suggestions
      .filter((s) => {
        const suggestion = caseSensitive ? s : s.toLowerCase();
        // Match and exclude already added
        if (!suggestion.includes(query)) return false;
        if (!allowDuplicates) {
          const existing = caseSensitive ? resolvedTags : resolvedTags.map((v) => v.toLowerCase());
          if (existing.includes(suggestion)) return false;
        }
        return true;
      })
      .slice(0, 5); // Max 5 suggestions
  }, [inputValue, suggestions, resolvedTags, allowDuplicates, caseSensitive]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const addTag = useCallback(
    (tag: string) => {
      const trimmed = tag.trim();
      if (!trimmed) return;
      if (!canAddMore) {
        triggerHapticNotification('warning');
        return;
      }

      // Duplicate check
      if (!allowDuplicates) {
        const exists = caseSensitive
          ? resolvedTags.includes(trimmed)
          : resolvedTags.some((v) => v.toLowerCase() === trimmed.toLowerCase());
        if (exists) {
          triggerHapticNotification('warning');
          return;
        }
      }

      // Validation
      if (validate) {
        const result = validate(trimmed);
        if (result === false || typeof result === 'string') {
          triggerHapticNotification('warning');
          return;
        }
      }

      triggerHaptic('light');
      emitTagsChange([...resolvedTags, trimmed]);
      setInputValue('');
      setShowSuggestions(false);
    },
    [
      resolvedTags,
      emitTagsChange,
      canAddMore,
      allowDuplicates,
      caseSensitive,
      validate,
      triggerHaptic,
      triggerHapticNotification,
    ]
  );

  const removeTag = useCallback(
    (index: number) => {
      triggerHaptic('light');
      emitTagsChange(resolvedTags.filter((_, i) => i !== index));
    },
    [resolvedTags, emitTagsChange, triggerHaptic]
  );

  const handleKeyPress = useCallback(
    (e: any) => {
      // Backspace on empty input removes last tag
      if (e.nativeEvent.key === 'Backspace' && inputValue === '' && resolvedTags.length > 0) {
        removeTag(resolvedTags.length - 1);
      }
    },
    [inputValue, resolvedTags, removeTag]
  );

  const handleSubmitEditing = useCallback(() => {
    addTag(inputValue);
  }, [inputValue, addTag]);

  const handleChangeText = useCallback(
    (text: string) => {
      // Check for comma separator
      if (text.includes(',')) {
        const parts = text.split(',');
        parts.forEach((part, i) => {
          if (i < parts.length - 1) {
            addTag(part);
          } else {
            setInputValue(part);
          }
        });
        return;
      }

      setInputValue(text);
      setShowSuggestions(text.trim().length > 0);
    },
    [addTag]
  );

  const handleSuggestionPress = useCallback(
    (suggestion: string) => {
      addTag(suggestion);
      inputRef.current?.focus();
    },
    [addTag]
  );

  // ============================================================================
  // STYLES
  // ============================================================================

  const containerStyle = useMemo(
    (): ViewStyle => ({
      borderWidth: 1,
      borderColor: error ? theme.colors.semantic.error : theme.colors.border.primary,
      borderRadius: borderRadius.md,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
      opacity: disabled ? 0.5 : 1,
    }),
    [error, disabled, theme]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <View style={[styles.wrapper, style]}>
      {/* Label */}
      {label && (
        <Text size={14} weight="medium" color={theme.colors.text.primary} style={styles.label}>
          {label}
        </Text>
      )}

      {/* Input container */}
      <View style={containerStyle}>
        <View style={styles.tagsContainer}>
          {/* Tags */}
          {resolvedTags.map((tag, index) => (
            <View
              key={`${tag}-${index}`}
              style={[
                styles.tag,
                { backgroundColor: withOpacity(theme.colors.interactive.primary, 0.18) },
              ]}
            >
              <Text size={13} color={theme.colors.interactive.primary} weight="medium">
                {tag}
              </Text>
              {!disabled && (
                <Pressable
                  onPress={() => removeTag(index)}
                  hitSlop={8}
                  accessible
                  accessibilityLabel={`Remove ${tag}`}
                  accessibilityRole="button"
                >
                  <Icon name="x" size={14} color={theme.colors.interactive.primary} />
                </Pressable>
              )}
            </View>
          ))}

          {/* Text input */}
          {canAddMore && !disabled && (
            <TextInput
              ref={inputRef}
              accessible
              accessibilityLabel={label ? `${label} tag input` : 'Add tag'}
              value={inputValue}
              onChangeText={handleChangeText}
              onSubmitEditing={handleSubmitEditing}
              onKeyPress={handleKeyPress}
              onFocus={() => setShowSuggestions(inputValue.trim().length > 0)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder={resolvedTags.length === 0 ? placeholder : ''}
              placeholderTextColor={theme.colors.text.tertiary}
              style={[
                styles.input,
                {
                  color: theme.colors.text.primary,
                  fontSize: 14,
                  lineHeight: 20,
                  paddingVertical: Platform.OS === 'ios' ? spacing[1.5] : spacing[1],
                  textAlignVertical: 'center',
                  minWidth: spacing[20],
                },
              ]}
              autoCapitalize="none"
              autoCorrect={false}
              blurOnSubmit={false}
              returnKeyType="done"
              accessibilityHint={`${error || helperText || 'Type and press enter to add a tag.'} ${resolvedTags.length} tags added${maxTags ? ` out of ${maxTags}` : ''}.`}
              accessibilityState={{ disabled }}
            />
          )}
        </View>
      </View>

      {/* Suggestions */}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <View
          style={[
            styles.suggestions,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderColor: theme.colors.border.primary,
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                },
                android: { elevation: 4 },
              }),
            },
          ]}
        >
          {filteredSuggestions.map((suggestion) => (
            <Pressable
              key={suggestion}
              onPress={() => handleSuggestionPress(suggestion)}
              style={({ pressed }) => [
                styles.suggestionItem,
                pressed && { backgroundColor: theme.colors.surface.secondary },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Add tag ${suggestion}`}
            >
              <Icon name="hash" size={14} color={theme.colors.text.tertiary} />
              <Text size={14} color={theme.colors.text.primary}>
                {suggestion}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Helper/Error text */}
      {(helperText || error) && (
        <Text
          size={12}
          color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
          style={styles.helperText}
          accessibilityLiveRegion={error ? 'assertive' : 'polite'}
        >
          {error || helperText}
        </Text>
      )}

      {/* Counter */}
      {maxTags && (
        <Text
          size={11}
          color={
            resolvedTags.length >= maxTags
              ? theme.colors.semantic.warning
              : theme.colors.text.tertiary
          }
          style={styles.counter}
        >
          {resolvedTags.length}/{maxTags}
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    position: 'relative',
  },
  label: {
    marginBottom: spacing[1.5],
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[1.5],
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? spacing[1] : spacing[1],
    minHeight: spacing[7],
  },
  suggestions: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: spacing[1],
    borderWidth: 1,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    zIndex: 20,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2.5],
    paddingHorizontal: spacing[3],
  },
  helperText: {
    marginTop: spacing[1],
  },
  counter: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
});

export default TagInput;
