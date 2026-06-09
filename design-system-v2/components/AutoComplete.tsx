/**
 * Design System V2 - AutoComplete Component
 *
 * Premium autocomplete with visual effects and advanced features.
 *
 * Features:
 * - 4 variants (outlined, filled, underlined, glass)
 * - 3 sizes (sm, md, lg)
 * - Glassmorphism dropdown
 * - Highlight matching text
 * - Animated dropdown
 * - Loading state
 * - Empty state
 * - Haptic feedback
 * - "Create new" option
 * - Multi-select mode
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutUp,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';
import { spacing } from '../tokens';

type GlowColor = keyof typeof coloredShadows;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type AutoCompleteSize = 'sm' | 'md' | 'lg';
export type AutoCompleteVariant = 'outlined' | 'filled' | 'underlined' | 'glass';

export interface AutoCompleteOption {
  label: string;
  value: string;
  icon?: string;
  meta?: string;
  disabled?: boolean;
}

export interface AutoCompleteProps {
  // Data
  options: AutoCompleteOption[];
  value: string;
  onValueChange: (value: string) => void;
  onSelect?: (option: AutoCompleteOption) => void;

  // Display
  label?: string;
  placeholder?: string;
  helperText?: string;
  emptyMessage?: string;

  // Behavior
  minChars?: number;
  debounceMs?: number;
  maxSuggestions?: number;
  filterFn?: (option: AutoCompleteOption, query: string) => boolean;

  // Create new
  allowCreate?: boolean;
  createLabel?: string;
  onCreate?: (value: string) => void;

  // Styling
  size?: AutoCompleteSize;
  variant?: AutoCompleteVariant;
  style?: ViewStyle;
  dropdownStyle?: ViewStyle;

  // Effects
  gradient?: GradientName;
  glow?: boolean;
  glowColor?: GlowColor;
  highlightMatch?: boolean;

  // States
  loading?: boolean;
  disabled?: boolean;
  error?: boolean | string;
  required?: boolean;
  clearable?: boolean;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

const SIZE_CONFIG = {
  sm: {
    height: spacing[10],
    paddingHorizontal: 12,
    fontSize: 14,
    iconSize: 16,
    labelSize: 12,
    borderRadius: 8,
    itemPadding: 10,
  },
  md: {
    height: spacing[12],
    paddingHorizontal: 16,
    fontSize: 16,
    iconSize: 20,
    labelSize: 14,
    borderRadius: 12,
    itemPadding: 14,
  },
  lg: {
    height: spacing[14],
    paddingHorizontal: 20,
    fontSize: 18,
    iconSize: 24,
    labelSize: 16,
    borderRadius: 16,
    itemPadding: 18,
  },
};

// ============================================================================
// HIGHLIGHT TEXT COMPONENT
// ============================================================================

interface HighlightTextProps {
  text: string;
  highlight: string;
  highlightColor: string;
  textColor: string;
  fontSize: number;
}

const HighlightText: React.FC<HighlightTextProps> = ({
  text,
  highlight,
  highlightColor,
  textColor,
  fontSize,
}) => {
  if (!highlight.trim()) {
    return (
      <Text size={fontSize} color={textColor}>
        {text}
      </Text>
    );
  }

  const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);

  return (
    <Text size={fontSize} color={textColor}>
      {parts.map((part, index) =>
        regex.test(part) ? (
          <Text key={`${part}-${index}`} size={fontSize} color={highlightColor} weight="bold">
            {part}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  );
};

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const AutoComplete: React.FC<AutoCompleteProps> = ({
  // Data
  options,
  value,
  onValueChange,
  onSelect,

  // Display
  label,
  placeholder = 'Start typing...',
  helperText,
  emptyMessage = 'No results found',

  // Behavior
  minChars = 1,
  debounceMs = 300,
  maxSuggestions = 10,
  filterFn,

  // Create new
  allowCreate = false,
  createLabel = 'Create',
  onCreate,

  // Styling
  size = 'md',
  variant = 'outlined',
  style,
  dropdownStyle,

  // Effects
  gradient,
  glow = false,
  glowColor = 'primary',
  highlightMatch = true,

  // States
  loading = false,
  disabled = false,
  error,
  required = false,
  clearable = true,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const sizeConfig = SIZE_CONFIG[size];
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // State
  const [isFocused, setIsFocused] = useState(false);
  const [inputValue, setInputValue] = useState(value);

  // Animation values
  const focusAnim = useSharedValue(0);
  const pressScale = useSharedValue(1);

  // Sync input value with prop
  React.useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Gradient colors
  const gradientColors = gradient ? gradients[gradient] : gradients.primary;

  // Filter suggestions
  const suggestions = useMemo(() => {
    if (!inputValue || inputValue.length < minChars) return [];

    const filtered = filterFn
      ? options.filter((opt) => filterFn(opt, inputValue))
      : options.filter((opt) => opt.label.toLowerCase().includes(inputValue.toLowerCase()));

    return filtered.slice(0, maxSuggestions);
  }, [options, inputValue, minChars, filterFn, maxSuggestions]);

  // Check if can create new
  const canCreate =
    allowCreate &&
    inputValue.length >= minChars &&
    !suggestions.some((s) => s.label.toLowerCase() === inputValue.toLowerCase());

  // Handle input change
  const handleInputChange = useCallback(
    (text: string) => {
      setInputValue(text);

      // Debounce the callback
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        onValueChange(text);
      }, debounceMs);
    },
    [onValueChange, debounceMs]
  );

  // Handle option select
  const handleSelect = useCallback(
    (option: AutoCompleteOption) => {
      if (option.disabled) return;

      trigger('selection');
      setInputValue(option.label);
      onValueChange(option.label);
      onSelect?.(option);
      setIsFocused(false);
      inputRef.current?.blur();
    },
    [onValueChange, onSelect, trigger]
  );

  // Handle create new
  const handleCreate = useCallback(() => {
    trigger('success');
    onCreate?.(inputValue);
    setIsFocused(false);
    inputRef.current?.blur();
  }, [inputValue, onCreate, trigger]);

  // Handle clear
  const handleClear = useCallback(() => {
    trigger('light');
    setInputValue('');
    onValueChange('');
    inputRef.current?.focus();
  }, [onValueChange, trigger]);

  // Handle focus
  const handleFocus = useCallback(() => {
    setIsFocused(true);
    focusAnim.value = shouldAnimateVisuals ? withTiming(1, { duration: 200 }) : 1;
  }, [focusAnim, shouldAnimateVisuals]);

  // Handle blur
  const handleBlur = useCallback(() => {
    // Delay to allow option selection
    setTimeout(() => {
      setIsFocused(false);
      focusAnim.value = shouldAnimateVisuals ? withTiming(0, { duration: 200 }) : 0;
    }, 150);
  }, [focusAnim, shouldAnimateVisuals]);

  const handlePressIn = useCallback(() => {
    pressScale.value = shouldAnimateVisuals ? withSpring(0.99, { damping: 15 }) : 1;
  }, [pressScale, shouldAnimateVisuals]);

  const handlePressOut = useCallback(() => {
    pressScale.value = shouldAnimateVisuals ? withSpring(1, { damping: 15 }) : 1;
  }, [pressScale, shouldAnimateVisuals]);

  // Animated styles
  const animatedBorderStyle = useAnimatedStyle(() => {
    return {
      opacity: focusAnim.value,
    };
  });

  const animatedPressStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pressScale.value }],
    };
  });

  // Error handling
  const hasError = Boolean(error);
  const showDropdown =
    isFocused &&
    (suggestions.length > 0 || canCreate || (inputValue.length >= minChars && !loading));

  const renderSuggestion = useCallback(
    ({ item, index }: { item: AutoCompleteOption; index: number }) => (
      <TouchableOpacity
        onPress={() => handleSelect(item)}
        disabled={item.disabled}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        style={[
          styles.option,
          {
            paddingHorizontal: sizeConfig.paddingHorizontal,
            paddingVertical: sizeConfig.itemPadding,
            backgroundColor: item.disabled ? theme.colors.surface.secondary : 'transparent',
            borderBottomWidth: index < suggestions.length - 1 || canCreate ? 1 : 0,
            borderBottomColor: theme.colors.border.secondary,
            opacity: item.disabled ? 0.5 : 1,
          },
        ]}
      >
        {item.icon && (
          <Icon
            name={item.icon as any}
            size={sizeConfig.iconSize}
            color={theme.colors.text.secondary}
            style={{ marginRight: spacing[3] }}
          />
        )}
        <View style={{ flex: 1 }}>
          {highlightMatch ? (
            <HighlightText
              text={item.label}
              highlight={inputValue}
              highlightColor={theme.colors.interactive.primary}
              textColor={theme.colors.text.primary}
              fontSize={sizeConfig.fontSize}
            />
          ) : (
            <Text size={sizeConfig.fontSize} color={theme.colors.text.primary}>
              {item.label}
            </Text>
          )}
          {item.meta && (
            <Text
              size={sizeConfig.fontSize - 2}
              color={theme.colors.text.tertiary}
              style={{ marginTop: 2 }}
            >
              {item.meta}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    ),
    [canCreate, handleSelect, highlightMatch, inputValue, sizeConfig, suggestions.length, theme]
  );

  const renderEmptyState = useCallback(() => {
    if (canCreate || inputValue.length < minChars || loading) {
      return null;
    }

    return (
      <View
        style={[
          styles.emptyState,
          {
            padding: sizeConfig.paddingHorizontal,
            paddingVertical: spacing[4],
          },
        ]}
      >
        <Icon
          name="search"
          size={sizeConfig.iconSize + 4}
          color={theme.colors.text.tertiary}
          style={{ marginBottom: spacing[2] }}
        />
        <Text size={sizeConfig.fontSize} color={theme.colors.text.secondary}>
          {emptyMessage}
        </Text>
      </View>
    );
  }, [canCreate, emptyMessage, inputValue.length, loading, minChars, sizeConfig, theme]);

  const renderCreateOption = useCallback(() => {
    if (!canCreate) {
      return null;
    }

    return (
      <TouchableOpacity
        onPress={handleCreate}
        style={[
          styles.createOption,
          {
            paddingHorizontal: sizeConfig.paddingHorizontal,
            paddingVertical: sizeConfig.itemPadding,
            backgroundColor: theme.colors.surface.secondary,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${createLabel} ${inputValue}`}
      >
        <Icon
          name="plus-circle"
          size={sizeConfig.iconSize}
          color={theme.colors.interactive.primary}
          style={{ marginRight: spacing[3] }}
        />
        <Text size={sizeConfig.fontSize} color={theme.colors.interactive.primary}>
          {createLabel} "{inputValue}"
        </Text>
      </TouchableOpacity>
    );
  }, [canCreate, createLabel, handleCreate, inputValue, sizeConfig, theme]);

  // Variant styles
  const getVariantStyles = () => {
    switch (variant) {
      case 'filled':
        return {
          backgroundColor: theme.colors.surface.secondary,
          borderWidth: 0,
          borderColor: 'transparent',
        };
      case 'underlined':
        return {
          backgroundColor: 'transparent',
          borderWidth: 0,
          borderBottomWidth: 2,
          borderColor: hasError
            ? theme.colors.semantic.error
            : isFocused
              ? theme.colors.interactive.primary
              : theme.colors.border.primary,
          borderRadius: 0,
        };
      case 'glass':
        return {
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'outlined':
      default:
        return {
          backgroundColor: theme.colors.surface.primary,
          borderWidth: 1,
          borderColor: hasError
            ? theme.colors.semantic.error
            : isFocused
              ? theme.colors.interactive.primary
              : theme.colors.border.primary,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const suggestionNodes = suggestions.map((item, index) => (
    <React.Fragment key={item.value}>{renderSuggestion({ item, index })}</React.Fragment>
  ));

  return (
    <View style={[styles.container, style]}>
      {/* Label */}
      {label && (
        <View style={styles.labelRow}>
          <Text
            size={sizeConfig.labelSize}
            weight="semibold"
            color={theme.colors.text.primary}
            style={{ marginBottom: spacing[2] }}
          >
            {label}
            {required && (
              <Text size={sizeConfig.labelSize} color={theme.colors.semantic.error}>
                {' '}
                *
              </Text>
            )}
          </Text>
        </View>
      )}

      {/* Input Container */}
      <AnimatedPressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.inputContainer,
          {
            minHeight: sizeConfig.height,
            borderRadius: sizeConfig.borderRadius,
            opacity: disabled ? 0.5 : 1,
            ...variantStyles,
          },
          glow && isFocused && coloredShadows[glowColor]?.md,
          animatedPressStyle,
        ]}
        accessible={false}
      >
        {/* Gradient border overlay */}
        {gradient && isFocused && (
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: sizeConfig.borderRadius, overflow: 'hidden' },
              animatedBorderStyle,
            ]}
            pointerEvents="none"
          >
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { opacity: 0.3 }]}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  margin: 2,
                  borderRadius: sizeConfig.borderRadius - 2,
                  backgroundColor: theme.colors.surface.primary,
                },
              ]}
            />
          </Reanimated.View>
        )}

        {/* Glass effect */}
        {variant === 'glass' && !reduceTransparency && (
          <BlurView
            intensity={20}
            style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
          />
        )}

        {/* Search Icon */}
        <Icon
          name="search"
          size={sizeConfig.iconSize}
          color={theme.colors.text.tertiary}
          style={{ marginLeft: sizeConfig.paddingHorizontal }}
        />

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          value={inputValue}
          onChangeText={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.tertiary}
          editable={!disabled}
          style={[
            styles.input,
            {
              color: theme.colors.text.primary,
              fontSize: sizeConfig.fontSize,
              lineHeight: Math.round(sizeConfig.fontSize * 1.35),
              paddingVertical: Platform.OS === 'ios' ? spacing[2] : spacing[1],
              textAlignVertical: 'center',
              paddingHorizontal: spacing[3],
            },
          ]}
          accessibilityLabel={label || placeholder}
          accessibilityHint={typeof error === 'string' ? error : helperText}
        />

        {/* Loading or Clear */}
        {loading ? (
          <ActivityIndicator
            size="small"
            color={theme.colors.interactive.primary}
            style={{ marginRight: sizeConfig.paddingHorizontal }}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading autocomplete suggestions"
          />
        ) : clearable && inputValue ? (
          <TouchableOpacity
            onPress={handleClear}
            style={{ marginRight: sizeConfig.paddingHorizontal }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Clear autocomplete input"
          >
            <Icon name="x-circle" size={sizeConfig.iconSize} color={theme.colors.text.tertiary} />
          </TouchableOpacity>
        ) : null}
      </AnimatedPressable>

      {/* Error/Helper Text */}
      {(hasError || helperText) && (
        <Text
          size={sizeConfig.labelSize - 1}
          color={hasError ? theme.colors.semantic.error : theme.colors.text.secondary}
          style={{ marginTop: spacing[1] }}
          accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
        >
          {typeof error === 'string' ? error : helperText}
        </Text>
      )}

      {/* Dropdown */}
      {showDropdown && (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: theme.colors.surface.primary,
              borderRadius: sizeConfig.borderRadius,
              borderWidth: 1,
              borderColor: theme.colors.border.primary,
              marginTop: spacing[1],
              maxHeight: 250,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
            },
            dropdownStyle,
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled
          >
            {suggestions.length > 0 ? suggestionNodes : renderEmptyState()}
            {renderCreateOption()}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * AutoComplete with glass dropdown
 */
export const GlassAutoComplete: React.FC<Omit<AutoCompleteProps, 'variant'>> = (props) => (
  <AutoComplete {...props} variant="glass" />
);

/**
 * AutoComplete with gradient focus
 */
export const GradientAutoComplete: React.FC<
  Omit<AutoCompleteProps, 'gradient' | 'glow'> & {
    gradient?: GradientName;
  }
> = ({ gradient = 'primary', ...props }) => (
  <AutoComplete {...props} gradient={gradient} glow glowColor="primary" />
);

/**
 * AutoComplete that allows creating new items
 */
export const CreatableAutoComplete: React.FC<Omit<AutoCompleteProps, 'allowCreate'>> = (props) => (
  <AutoComplete {...props} allowCreate />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing[4],
    zIndex: 100,
    position: 'relative',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  input: {
    flex: 1,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  createOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default AutoComplete;
