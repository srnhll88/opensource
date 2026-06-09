/**
 * Design System V2 - SearchBar Component
 *
 * Premium search input with enhanced visual effects and interactions.
 *
 * Features:
 * - Pre-configured search icon and clear button
 * - Debounced search callback for performance
 * - Multiple size variants (sm, md, lg)
 * - 4 variants: outlined, filled, pill, glass
 * - Gradient focus border animation
 * - Animated search icon on focus
 * - Voice search button placeholder
 * - Enhanced loading state with spinner
 * - Cancel button with slide animation
 * - Haptic feedback
 * - Full accessibility support
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  ColorValue,
  View,
  ViewStyle,
  TextStyle,
  StyleProp,
  Pressable,
  StyleSheet,
  TextInput,
  Platform,
  UIManager,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  interpolate,
  cancelAnimation,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { gradients, GradientName } from '../tokens';
import { spacing } from '../tokens';
import { blurIntensity } from '../tokens';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Animated components
const AnimatedView = Reanimated.createAnimatedComponent(View);
type SearchBarGradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

// ============================================================================
// TYPES
// ============================================================================

export type SearchBarSize = 'sm' | 'md' | 'lg';
export type SearchBarVariant = 'outlined' | 'filled' | 'pill' | 'glass';

export interface SearchBarProps {
  /** Current value */
  value?: string;
  /** Test identifier */
  testID?: string;
  /** Accessibility label for the input */
  accessibilityLabel?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Text change handler */
  onChangeText?: (text: string) => void;
  /** Callback when search is triggered (on submit or debounced) */
  onSearch?: (text: string) => void;
  /** Debounce delay in ms (0 = no debounce, only on submit) */
  debounceMs?: number;
  /** Show loading indicator during search */
  searching?: boolean;
  /** Visual variant */
  variant?: SearchBarVariant;
  /** Size variant */
  size?: SearchBarSize;
  /** Show cancel button when focused */
  showCancelButton?: boolean;
  /** Cancel button label */
  cancelLabel?: string;
  /** Cancel button callback */
  onCancel?: () => void;
  /** Show voice search button */
  showVoiceButton?: boolean;
  /** Voice search callback */
  onVoiceSearch?: () => void;
  /** Custom container style */
  containerStyle?: StyleProp<ViewStyle>;
  /** Input container style */
  style?: StyleProp<ViewStyle>;
  /** Gradient for focus border */
  focusGradient?: GradientName;
  /** Glass intensity for glass variant */
  glassIntensity?: keyof typeof blurIntensity;
  /** Glass tint */
  glassTint?: 'light' | 'dark' | 'default';
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Auto focus on mount */
  autoFocus?: boolean;
  /** Focus handler */
  onFocus?: () => void;
  /** Blur handler */
  onBlur?: () => void;
  /** Submit handler */
  onSubmitEditing?: () => void;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

interface SizeConfig {
  height: number;
  fontSize: number;
  iconSize: number;
  paddingHorizontal: number;
  borderRadius: number;
}

const sizeConfigs: Record<SearchBarSize, SizeConfig> = {
  sm: {
    height: spacing[9],
    fontSize: 14,
    iconSize: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  md: {
    height: spacing[11],
    fontSize: 16,
    iconSize: 18,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  lg: {
    height: 52,
    fontSize: 18,
    iconSize: 22,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
};

// ============================================================================
// COMPONENT
// ============================================================================

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  testID,
  accessibilityLabel,
  placeholder = 'Search...',
  onChangeText,
  onSearch,
  debounceMs = 300,
  searching = false,
  variant = 'filled',
  size = 'md',
  showCancelButton = false,
  cancelLabel = 'Cancel',
  onCancel,
  showVoiceButton = false,
  onVoiceSearch,
  containerStyle,
  style,
  focusGradient,
  glassIntensity = 'md',
  glassTint = 'light',
  haptic = true,
  disabled = false,
  autoFocus = false,
  onFocus,
  onBlur,
  onSubmitEditing,
}) => {
  const { theme } = useTheme();
  const { trigger: hapticTrigger } = useHaptic();
  const { reduceMotion, reduceTransparency, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [internalValue, setInternalValue] = useState(value || '');
  const [isFocused, setIsFocused] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Get size config
  const sizeConfig = sizeConfigs[size];

  // Get gradient colors
  const gradientColors = useMemo<SearchBarGradientColors>(() => {
    const resolved = focusGradient
      ? gradients[focusGradient] || gradients.primary
      : gradients.primary;

    return resolved.length >= 2
      ? ([
          resolved[0] ?? '#6366F1',
          resolved[1] ?? resolved[0] ?? '#818CF8',
          ...resolved.slice(2),
        ] as SearchBarGradientColors)
      : ['#6366F1', '#818CF8'];
  }, [focusGradient]);

  // Is glass variant
  const isGlass = variant === 'glass';
  const isPill = variant === 'pill';

  // Animation values
  const focusProgress = useSharedValue(0);
  const iconScale = useSharedValue(1);
  const cancelWidth = useSharedValue(0);
  const spinRotation = useSharedValue(0);

  // Cleanup animations on unmount
  useEffect(() => {
    return () => {
      cancelAnimation(focusProgress);
      cancelAnimation(iconScale);
      cancelAnimation(cancelWidth);
      cancelAnimation(spinRotation);
    };
  }, [focusProgress, iconScale, cancelWidth, spinRotation]);

  // Sync with external value
  useEffect(() => {
    if (value !== undefined) {
      setInternalValue(value);
    }
  }, [value]);

  // Handle focus animation
  useEffect(() => {
    if (!shouldAnimateVisuals) {
      focusProgress.value = isFocused ? 1 : 0;
      iconScale.value = isFocused ? 1.1 : 1;
      return;
    }

    focusProgress.value = withTiming(isFocused ? 1 : 0, { duration: 200 });
    iconScale.value = withSpring(isFocused ? 1.1 : 1, { damping: 10 });
  }, [isFocused, shouldAnimateVisuals, focusProgress, iconScale]);

  // Handle cancel button animation
  useEffect(() => {
    if (showCancelButton) {
      if (isFocused) {
        setShowCancel(true);
        cancelWidth.value = shouldAnimateVisuals ? withSpring(80, { damping: 15 }) : 80;
      } else {
        if (shouldAnimateVisuals) {
          cancelWidth.value = withTiming(0, { duration: 200 }, () => {
            runOnJS(setShowCancel)(false);
          });
        } else {
          cancelWidth.value = 0;
          setShowCancel(false);
        }
      }
    }
  }, [isFocused, showCancelButton, shouldAnimateVisuals, cancelWidth]);

  // Loading spinner animation
  useEffect(() => {
    if (searching && shouldAnimateVisuals) {
      spinRotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      cancelAnimation(spinRotation);
      spinRotation.value = 0;
    }
  }, [searching, shouldAnimateVisuals, spinRotation]);

  // Handle text change with optional debounce
  const handleChangeText = useCallback(
    (text: string) => {
      setInternalValue(text);
      onChangeText?.(text);

      // Clear existing debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // If debounce is enabled, trigger search after delay
      if (debounceMs > 0 && onSearch) {
        debounceTimerRef.current = setTimeout(() => {
          onSearch(text);
        }, debounceMs);
      }
    },
    [onChangeText, onSearch, debounceMs]
  );

  // Handle submit (immediate search)
  const handleSubmit = useCallback(() => {
    // Clear any pending debounce
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    onSearch?.(internalValue);
    onSubmitEditing?.();
    if (haptic) hapticTrigger('light');
  }, [onSearch, internalValue, onSubmitEditing, haptic, hapticTrigger]);

  // Handle clear
  const handleClear = useCallback(() => {
    setInternalValue('');
    onChangeText?.('');
    onSearch?.('');
    inputRef.current?.focus();
    if (haptic) hapticTrigger('light');
  }, [onChangeText, onSearch, haptic, hapticTrigger]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setInternalValue('');
    onChangeText?.('');
    setIsFocused(false);
    inputRef.current?.blur();
    onCancel?.();
    if (haptic) hapticTrigger('light');
  }, [onChangeText, onCancel, haptic, hapticTrigger]);

  // Handle voice search
  const handleVoiceSearch = useCallback(() => {
    onVoiceSearch?.();
    if (haptic) hapticTrigger('medium');
  }, [onVoiceSearch, haptic, hapticTrigger]);

  // Handle focus
  const handleFocus = useCallback(() => {
    if (disabled) return;
    setIsFocused(true);
    onFocus?.();
    if (haptic) hapticTrigger('light');
  }, [disabled, onFocus, haptic, hapticTrigger]);

  // Handle blur
  const handleBlur = useCallback(() => {
    setIsFocused(false);
    onBlur?.();
  }, [onBlur]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Animated styles
  const gradientBorderStyle = useAnimatedStyle(() => ({
    opacity: focusGradient ? focusProgress.value : 0,
  }));

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const cancelAnimatedStyle = useAnimatedStyle(() => ({
    width: cancelWidth.value,
    opacity: interpolate(cancelWidth.value, [0, 40, 80], [0, 0.5, 1]),
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinRotation.value}deg` }],
  }));

  // Container styles
  const containerStyles = useMemo((): ViewStyle => {
    const base: ViewStyle = {
      height: sizeConfig.height,
      borderRadius: isPill ? sizeConfig.height / 2 : sizeConfig.borderRadius,
      paddingHorizontal: sizeConfig.paddingHorizontal,
      flexDirection: 'row',
      alignItems: 'center',
      overflow: 'hidden',
    };

    switch (variant) {
      case 'outlined':
        return {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: isFocused ? 2 : 1,
          borderColor: isFocused ? theme.colors.primary.main : theme.colors.border.primary,
        };
      case 'filled':
        return {
          ...base,
          backgroundColor: theme.colors.surface.secondary,
          borderWidth: isFocused ? 2 : 0,
          borderColor: isFocused ? theme.colors.primary.main : 'transparent',
        };
      case 'pill':
        return {
          ...base,
          backgroundColor: theme.colors.surface.secondary,
          borderWidth: isFocused ? 2 : 0,
          borderColor: isFocused ? theme.colors.primary.main : 'transparent',
        };
      case 'glass':
        return {
          ...base,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.2)',
        };
      default:
        return base;
    }
  }, [variant, sizeConfig, isFocused, isPill, theme]);

  const inputStyle = useMemo(
    (): TextStyle => ({
      flex: 1,
      fontSize: sizeConfig.fontSize,
      color: isGlass ? '#FFFFFF' : theme.colors.text.primary,
      paddingVertical: 0,
    }),
    [isGlass, sizeConfig.fontSize, theme.colors.text.primary]
  );

  // Render search icon
  const renderSearchIcon = () => (
    <AnimatedView style={[iconAnimatedStyle, { marginRight: spacing[2] }]}>
      {searching ? (
        <AnimatedView style={spinnerStyle}>
          <Icon name="loader" size={sizeConfig.iconSize} color={theme.colors.primary.main} />
        </AnimatedView>
      ) : (
        <Icon
          name="search"
          size={sizeConfig.iconSize}
          color={isFocused ? theme.colors.primary.main : theme.colors.text.tertiary}
        />
      )}
    </AnimatedView>
  );

  // Render clear button
  const renderClearButton = () => {
    if (!internalValue || searching) return null;

    return (
      <Pressable
        onPress={handleClear}
        style={({ pressed }) => ({
          padding: spacing[1],
          opacity: pressed ? 0.6 : 1,
          marginLeft: spacing[1],
        })}
        hitSlop={8}
        accessibilityLabel="Clear search"
        accessibilityRole="button"
      >
        <Icon name="x-circle" size={sizeConfig.iconSize} color={theme.colors.text.tertiary} />
      </Pressable>
    );
  };

  // Render voice button
  const renderVoiceButton = () => {
    if (!showVoiceButton || internalValue) return null;

    return (
      <Pressable
        onPress={handleVoiceSearch}
        style={({ pressed }) => ({
          padding: spacing[1],
          opacity: pressed ? 0.6 : 1,
          marginLeft: spacing[1],
        })}
        hitSlop={8}
        accessibilityLabel="Voice search"
        accessibilityRole="button"
      >
        <Icon name="mic" size={sizeConfig.iconSize} color={theme.colors.text.tertiary} />
      </Pressable>
    );
  };

  // Render input content
  const renderInput = () => (
    <TextInput
      ref={inputRef}
      accessibilityLabel={accessibilityLabel || placeholder}
      accessibilityHint="Search input"
      value={internalValue}
      onChangeText={handleChangeText}
      onSubmitEditing={handleSubmit}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.text.tertiary}
      editable={!disabled}
      autoFocus={autoFocus}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      style={inputStyle}
      testID={testID}
    />
  );

  // Render cancel button
  const renderCancelButton = () => {
    if (!showCancelButton || !showCancel) return null;

    return (
      <AnimatedView style={[cancelAnimatedStyle, styles.cancelContainer]}>
        <Pressable
          onPress={handleCancel}
          style={({ pressed }) => ({
            paddingVertical: spacing[2],
            paddingLeft: spacing[3],
            opacity: pressed ? 0.6 : 1,
          })}
          accessibilityLabel={cancelLabel}
          accessibilityRole="button"
        >
          <Text size={sizeConfig.fontSize} color={theme.colors.primary.main} weight="medium">
            {cancelLabel}
          </Text>
        </Pressable>
      </AnimatedView>
    );
  };

  return (
    <View style={[styles.outerContainer, containerStyle]}>
      <View style={{ flex: 1, position: 'relative' }}>
        {/* Gradient focus border */}
        {focusGradient && isFocused && (
          <AnimatedView
            style={[
              styles.gradientBorder,
              { borderRadius: isPill ? sizeConfig.height / 2 + 2 : sizeConfig.borderRadius + 2 },
              gradientBorderStyle,
            ]}
            pointerEvents="none"
          >
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </AnimatedView>
        )}

        {/* Main container */}
        <View style={[containerStyles, style, disabled && styles.disabled]}>
          {/* Glass background */}
          {isGlass && !reduceTransparency && (
            <BlurView
              intensity={blurIntensity[glassIntensity] ?? blurIntensity.md}
              tint={glassTint}
              style={[StyleSheet.absoluteFill, { borderRadius: containerStyles.borderRadius }]}
            />
          )}

          {renderSearchIcon()}
          {renderInput()}
          {renderClearButton()}
          {renderVoiceButton()}
        </View>
      </View>

      {renderCancelButton()}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  outerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gradientBorder: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    overflow: 'hidden',
  },
  cancelContainer: {
    overflow: 'hidden',
  },
  disabled: {
    opacity: 0.5,
  },
});

// ============================================================================
// PRESETS
// ============================================================================

/**
 * Pill-shaped search bar (common in iOS)
 */
export const PillSearchBar: React.FC<Omit<SearchBarProps, 'variant'>> = (props) => (
  <SearchBar variant="pill" {...props} />
);

/**
 * Glass search bar (for gradient backgrounds)
 */
export const GlassSearchBar: React.FC<Omit<SearchBarProps, 'variant'>> = (props) => (
  <SearchBar variant="glass" {...props} />
);

/**
 * Minimal outlined search bar
 */
export const MinimalSearchBar: React.FC<Omit<SearchBarProps, 'variant'>> = (props) => (
  <SearchBar variant="outlined" {...props} />
);

export default SearchBar;
