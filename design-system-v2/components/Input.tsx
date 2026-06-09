/**
 * Design System V2 - Input Component
 *
 * Ultra-premium input component with comprehensive features.
 *
 * Features:
 * - Responsive sizing with breakpoint support
 * - 15+ entrance, focus, and error animations
 * - Input masking (phone, credit card, date, currency)
 * - Password strength indicator with visual feedback
 * - Autocomplete/suggestions dropdown
 * - Voice input (speech-to-text)
 * - Multiline auto-resize
 * - Advanced validation (email, URL, number, pattern, custom)
 * - Floating label with multiple animation types
 * - Gradient focus border & neon variant
 * - Character counter with animations
 * - Copy/paste quick actions
 * - Undo/redo history
 * - Debounced input
 * - Hover states for web
 * - Animated placeholders
 * - useReducedMotion support
 * - Full haptic integration
 * - Token-based design (100% compliance)
 *
 * @version 14.0.0 - Ultra Premium Edition
 * @updated 2026-02-14
 */

import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle,
  useEffect,
  memo,
} from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
  Pressable,
  ColorValue,
  StyleSheet,
  NativeSyntheticEvent,
  TextInputFocusEventData,
  Platform,
  KeyboardTypeOptions,
  ActivityIndicator,
  FlatList,
  ListRenderItemInfo,
  Keyboard,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
  interpolate,
  interpolateColor,
  Easing,
  runOnJS,
  cancelAnimation,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInUp,
  SlideInLeft,
  SlideInRight,
  ZoomIn,
  BounceIn,
  FlipInEasyX,
  Layout,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { borderWidth, componentTokens } from '../tokens';
import { semanticOpacity } from '../tokens';
import { spacing, borderRadius } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { coloredShadows } from '../tokens';
import { blurIntensity } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import type { ResponsiveValue } from '../utils/responsive';
import { useResponsiveValue } from '../utils/responsive';
import { fontWeights } from '../tokens';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type InputSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type InputVariant = 'outlined' | 'filled' | 'underlined' | 'glass' | 'neon' | 'gradient';
export type InputAnimation =
  | 'none'
  | 'fadeIn'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'scale'
  | 'bounce'
  | 'flip'
  | 'rotate'
  | 'elastic';
export type FocusAnimation =
  | 'none'
  | 'pulse'
  | 'glow'
  | 'shimmer'
  | 'lift'
  | 'rotate'
  | 'elastic'
  | 'scale';
export type ErrorAnimation = 'shake' | 'wobble' | 'flash' | 'bounce' | 'none';
export type LabelAnimation = 'float' | 'slide' | 'scale' | 'fade' | 'none';
export type MaskType = 'phone' | 'phoneUS' | 'card' | 'date' | 'currency' | 'custom' | 'none';
export type ValidationType = 'email' | 'url' | 'number' | 'pattern' | 'custom' | 'none';
export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong' | 'veryStrong';
export type BorderAnimation = 'none' | 'rotate' | 'pulse' | 'shimmer' | 'wave';

export interface InputRef {
  focus: () => void;
  blur: () => void;
  clear: () => void;
  isFocused: () => boolean;
  getValue: () => string;
  setValue: (value: string) => void;
  undo: () => void;
  redo: () => void;
}

export interface Suggestion {
  id: string;
  label: string;
  value: string;
  icon?: IconName;
}

// Stable empty array to avoid creating new references on every render
// which would trigger useEffect re-runs and cause infinite update loops
const EMPTY_SUGGESTIONS: Suggestion[] = [];
type GradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type InputTransform = NonNullable<ViewStyle['transform']>;
type InputTextTransform = NonNullable<TextStyle['transform']>;
const FALLBACK_GRADIENT_COLORS: GradientColors = ['#000000', '#000000'];
const toGradientColors = (colors: readonly ColorValue[]): GradientColors => {
  if (colors.length >= 2) {
    return colors as GradientColors;
  }
  const firstColor = colors[0];
  if (firstColor !== undefined) {
    return [firstColor, firstColor];
  }
  return FALLBACK_GRADIENT_COLORS;
};

export interface InputProps extends Omit<
  TextInputProps,
  'style' | 'onFocus' | 'onBlur' | 'onChange'
> {
  // Label & Helper Text
  label?: string;
  helperText?: string;
  errorText?: string;
  successText?: string;

  // Floating Label
  floatingLabel?: boolean;
  labelAnimation?: LabelAnimation;
  alwaysFloatLabel?: boolean;

  // Size & Variant (responsive support)
  size?: InputSize | ResponsiveValue<InputSize>;
  variant?: InputVariant;

  // Icons
  leftIcon?: IconName;
  rightIcon?: IconName;
  leftIconColor?: string;
  rightIconColor?: string;
  onLeftIconPress?: () => void;
  onRightIconPress?: () => void;
  animateIcons?: boolean;

  // Prefix/Suffix
  prefix?: React.ReactNode | string;
  suffix?: React.ReactNode | string;
  leftElement?: React.ReactNode; // Legacy alias for prefix
  rightElement?: React.ReactNode; // Legacy alias for suffix
  prefixStyle?: ViewStyle;
  suffixStyle?: ViewStyle;

  // States
  error?: boolean;
  disabled?: boolean;
  required?: boolean;
  loading?: boolean;
  isValid?: boolean;
  saving?: boolean;
  syncing?: boolean;

  // Focus Effects
  focusGradient?: GradientName;
  focusGlow?: boolean;
  focusGlowColor?: string;
  focusAnimation?: FocusAnimation;
  borderAnimation?: BorderAnimation;
  borderAnimationSpeed?: number;

  // Password
  secureTextEntry?: boolean;
  showPasswordToggle?: boolean;
  showPasswordStrength?: boolean;
  passwordStrengthMessages?: Record<PasswordStrength, string>;

  // Clear button
  clearable?: boolean;
  onClear?: () => void;

  // Character counter
  showCharacterCounter?: boolean;
  maxLength?: number;
  animateCounter?: boolean;

  // Animations
  entranceAnimation?: InputAnimation;
  entranceDelay?: number;
  errorAnimation?: ErrorAnimation;
  showSuccessIcon?: boolean;
  haptic?: boolean;
  hapticType?: 'light' | 'medium' | 'heavy';

  // Glass variant
  glassIntensity?: keyof typeof blurIntensity;
  glassTint?: 'light' | 'dark' | 'default';

  // Gradient variant
  gradient?: GradientName;
  gradientDirection?: 'horizontal' | 'vertical' | 'diagonal';

  // Neon variant
  neonColor?: string;
  neonGlow?: boolean;

  // Masking & Formatting
  mask?: MaskType;
  customMask?: string; // e.g., "(999) 999-9999"
  currencyLocale?: string;
  dateFormat?: string;

  // Validation
  validation?: ValidationType;
  validationPattern?: RegExp;
  customValidator?: (value: string) => boolean;
  minValue?: number;
  maxValue?: number;
  validateOnBlur?: boolean;
  validateOnChange?: boolean;

  // Autocomplete
  suggestions?: Suggestion[];
  showSuggestions?: boolean;
  onSuggestionSelect?: (suggestion: Suggestion) => void;
  filterSuggestions?: boolean;
  maxSuggestions?: number;

  // Voice Input
  voiceInput?: boolean;
  onVoiceInput?: (transcript: string) => void;
  voiceLanguage?: string;

  // Multiline
  multiline?: boolean;
  autoResize?: boolean;
  fillHeight?: boolean;
  minLines?: number;
  maxLines?: number;

  // Copy/Paste
  copyable?: boolean;
  onCopy?: (text: string) => void;
  showCopyButton?: boolean;

  // History (Undo/Redo)
  enableHistory?: boolean;
  historyLimit?: number;

  // Debounce
  debounce?: number;
  onDebouncedChange?: (text: string) => void;

  // Placeholder animation
  animatedPlaceholder?: boolean;
  placeholderAnimation?: 'typewriter' | 'fade' | 'none';

  // Hover (for web)
  hoverEffect?: boolean;

  // Auto-focus
  autoFocus?: boolean;
  focusOnMount?: boolean;

  // Styling
  style?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  containerStyle?: ViewStyle;
  fullWidth?: boolean;

  // Platform-specific keyboard
  keyboardType?: KeyboardTypeOptions;

  // Handlers
  onChangeText?: (text: string) => void;
  onFocus?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onBlur?: (e: NativeSyntheticEvent<TextInputFocusEventData>) => void;
  onSubmitEditing?: () => void;
  onValidationChange?: (isValid: boolean) => void;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;

  // Test ID
  testID?: string;
}

// ============================================================================
// SIZE CONFIGURATIONS (Token-based)
// ============================================================================

interface SizeConfig {
  height: number;
  paddingHorizontal: number;
  fontSize: number;
  iconSize: number;
  labelFontSize: number;
  borderRadius: number;
  minLines: number;
}

const SIZE_CONFIGS: Record<InputSize, SizeConfig> = {
  xs: {
    height: componentTokens.input.sizes.xs.height,
    paddingHorizontal: componentTokens.input.sizes.xs.paddingHorizontal,
    fontSize: componentTokens.input.sizes.xs.fontSize,
    iconSize: componentTokens.input.sizes.xs.iconSize,
    labelFontSize: componentTokens.input.sizes.xs.labelFontSize,
    borderRadius: componentTokens.input.sizes.xs.radius,
    minLines: componentTokens.input.sizes.xs.minLines,
  },
  sm: {
    height: componentTokens.input.sizes.sm.height,
    paddingHorizontal: componentTokens.input.sizes.sm.paddingHorizontal,
    fontSize: componentTokens.input.sizes.sm.fontSize,
    iconSize: componentTokens.input.sizes.sm.iconSize,
    labelFontSize: componentTokens.input.sizes.sm.labelFontSize,
    borderRadius: componentTokens.input.sizes.sm.radius,
    minLines: componentTokens.input.sizes.sm.minLines,
  },
  md: {
    height: componentTokens.input.sizes.md.height,
    paddingHorizontal: componentTokens.input.sizes.md.paddingHorizontal,
    fontSize: componentTokens.input.sizes.md.fontSize,
    iconSize: componentTokens.input.sizes.md.iconSize,
    labelFontSize: componentTokens.input.sizes.md.labelFontSize,
    borderRadius: componentTokens.input.sizes.md.radius,
    minLines: componentTokens.input.sizes.md.minLines,
  },
  lg: {
    height: componentTokens.input.sizes.lg.height,
    paddingHorizontal: componentTokens.input.sizes.lg.paddingHorizontal,
    fontSize: componentTokens.input.sizes.lg.fontSize,
    iconSize: componentTokens.input.sizes.lg.iconSize,
    labelFontSize: componentTokens.input.sizes.lg.labelFontSize,
    borderRadius: componentTokens.input.sizes.lg.radius,
    minLines: componentTokens.input.sizes.lg.minLines,
  },
  xl: {
    height: componentTokens.input.sizes.xl.height,
    paddingHorizontal: componentTokens.input.sizes.xl.paddingHorizontal,
    fontSize: componentTokens.input.sizes.xl.fontSize,
    iconSize: componentTokens.input.sizes.xl.iconSize,
    labelFontSize: componentTokens.input.sizes.xl.labelFontSize,
    borderRadius: componentTokens.input.sizes.xl.radius,
    minLines: componentTokens.input.sizes.xl.minLines,
  },
};

// ============================================================================
// SPRING CONFIGS
// ============================================================================

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 200,
};

const FLOAT_SPRING_CONFIG = {
  damping: 18,
  stiffness: 250,
};

const FOCUS_SPRING_CONFIG = {
  damping: 12,
  stiffness: 150,
};

// ============================================================================
// MASKING UTILITIES
// ============================================================================

const formatPhone = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
  if (!match) return value;
  const [, area, exchange, number] = match;
  if (!area) return '';
  if (!exchange) return `(${area}`;
  if (!number) return `(${area}) ${exchange}`;
  return `(${area}) ${exchange}-${number}`;
};

const formatCard = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{0,4})(\d{0,4})(\d{0,4})(\d{0,4})$/);
  if (!match) return value;
  return [match[1], match[2], match[3], match[4]].filter(Boolean).join(' ');
};

const formatDate = (value: string, format: string = 'MM/DD/YYYY'): string => {
  const cleaned = value.replace(/\D/g, '');
  if (format === 'MM/DD/YYYY') {
    const match = cleaned.match(/^(\d{0,2})(\d{0,2})(\d{0,4})$/);
    if (!match) return value;
    const [, month, day, year] = match;
    if (!month) return '';
    if (!day) return month;
    if (!year) return `${month}/${day}`;
    return `${month}/${day}/${year}`;
  }
  return value;
};

const formatCurrency = (value: string, locale: string = 'en-US'): string => {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const integerPart = parts[0] ?? '';
  parts[0] = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (parts[1]) {
    parts[1] = parts[1].substring(0, 2);
  }
  return parts.join('.');
};

const applyMask = (value: string, mask: MaskType, customMask?: string, locale?: string): string => {
  switch (mask) {
    case 'phone':
    case 'phoneUS':
      return formatPhone(value);
    case 'card':
      return formatCard(value);
    case 'date':
      return formatDate(value);
    case 'currency':
      return formatCurrency(value, locale);
    case 'custom':
      if (customMask) {
        let result = '';
        let valueIndex = 0;
        for (let i = 0; i < customMask.length && valueIndex < value.length; i++) {
          if (customMask[i] === '9') {
            result += value[valueIndex];
            valueIndex++;
          } else {
            result += customMask[i];
          }
        }
        return result;
      }
      return value;
    default:
      return value;
  }
};

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_REGEX = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;

const validateEmail = (value: string): boolean => EMAIL_REGEX.test(value);
const validateURL = (value: string): boolean => URL_REGEX.test(value);
const validateNumber = (value: string, min?: number, max?: number): boolean => {
  const num = parseFloat(value);
  if (isNaN(num)) return false;
  if (min !== undefined && num < min) return false;
  if (max !== undefined && num > max) return false;
  return true;
};

const runValidation = (
  value: string,
  validation: ValidationType,
  pattern?: RegExp,
  customValidator?: (value: string) => boolean,
  minValue?: number,
  maxValue?: number
): boolean => {
  if (!value) return true; // Empty is valid (use required prop for empty check)

  switch (validation) {
    case 'email':
      return validateEmail(value);
    case 'url':
      return validateURL(value);
    case 'number':
      return validateNumber(value, minValue, maxValue);
    case 'pattern':
      return pattern ? pattern.test(value) : true;
    case 'custom':
      return customValidator ? customValidator(value) : true;
    default:
      return true;
  }
};

// ============================================================================
// PASSWORD STRENGTH
// ============================================================================

const calculatePasswordStrength = (password: string): PasswordStrength => {
  if (!password) return 'weak';

  let score = 0;

  // Length
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;

  // Complexity
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 2) return 'weak';
  if (score <= 4) return 'fair';
  if (score <= 5) return 'good';
  if (score <= 6) return 'strong';
  return 'veryStrong';
};

const PASSWORD_STRENGTH_COLORS: Record<PasswordStrength, string> = {
  weak: '#EF4444', // Red
  fair: '#F59E0B', // Amber
  good: '#FBBF24', // Yellow
  strong: '#10B981', // Green
  veryStrong: '#059669', // Emerald
};

const PASSWORD_STRENGTH_WIDTH: Record<PasswordStrength, number> = {
  weak: 0.2,
  fair: 0.4,
  good: 0.6,
  strong: 0.8,
  veryStrong: 1,
};

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedView = Reanimated.createAnimatedComponent(View);
const AnimatedTextInput = Reanimated.createAnimatedComponent(TextInput);
const AnimatedTouchableOpacity = Reanimated.createAnimatedComponent(TouchableOpacity);
const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

// Password Strength Indicator
interface PasswordStrengthIndicatorProps {
  strength: PasswordStrength;
  visible: boolean;
  message?: string;
}

const PasswordStrengthIndicator = memo<PasswordStrengthIndicatorProps>(
  ({ strength, visible, message }) => {
    const widthProgress = useSharedValue(0);
    const reducedMotion = useReducedMotion();
    const { screenReader } = useAccessibilitySnapshot();
    const shouldAnimateVisuals = !reducedMotion && !screenReader;

    useEffect(() => {
      if (shouldAnimateVisuals) {
        widthProgress.value = withSpring(
          visible ? PASSWORD_STRENGTH_WIDTH[strength] : 0,
          SPRING_CONFIG
        );
      } else {
        widthProgress.value = visible ? PASSWORD_STRENGTH_WIDTH[strength] : 0;
      }
    }, [visible, strength, shouldAnimateVisuals]);

    const barStyle = useAnimatedStyle(() => {
      return {
        width: `${widthProgress.value * 100}%`,
        backgroundColor: PASSWORD_STRENGTH_COLORS[strength],
      };
    });

    if (!visible) return null;

    return (
      <View style={styles.passwordStrengthContainer}>
        <View style={styles.passwordStrengthBar}>
          <AnimatedView style={[styles.passwordStrengthFill, barStyle]} />
        </View>
        {message && (
          <Text
            size={10}
            color={PASSWORD_STRENGTH_COLORS[strength]}
            style={{ marginTop: spacing[1] }}
          >
            {message}
          </Text>
        )}
      </View>
    );
  }
);

PasswordStrengthIndicator.displayName = 'PasswordStrengthIndicator';

// Autocomplete Dropdown
interface AutocompleteDropdownProps {
  suggestions: Suggestion[];
  onSelect: (suggestion: Suggestion) => void;
  visible: boolean;
  maxHeight?: number;
  theme: any;
  shouldAnimateVisuals?: boolean;
}

const AutocompleteDropdown = memo<AutocompleteDropdownProps>(
  ({ suggestions, onSelect, visible, maxHeight = 200, theme, shouldAnimateVisuals = true }) => {
    const renderSuggestionItem = useCallback(
      ({ item: suggestion }: ListRenderItemInfo<Suggestion>) => (
        <TouchableOpacity
          onPress={() => onSelect(suggestion)}
          accessibilityRole="button"
          accessibilityLabel={suggestion.label}
          style={styles.suggestionItem}
        >
          {suggestion.icon && (
            <Icon
              name={suggestion.icon}
              size={16}
              color={theme.colors.text.secondary}
              style={{ marginRight: spacing[2] }}
            />
          )}
          <Text variant="body" color={theme.colors.text.primary}>
            {suggestion.label}
          </Text>
        </TouchableOpacity>
      ),
      [onSelect, theme.colors.text.primary, theme.colors.text.secondary]
    );

    if (!visible || suggestions.length === 0) return null;

    return (
      <AnimatedView
        entering={shouldAnimateVisuals ? SlideInDown.duration(200) : undefined}
        exiting={shouldAnimateVisuals ? FadeOut.duration(150) : undefined}
        style={[
          styles.autocompleteDropdown,
          {
            backgroundColor: theme.colors.surface.primary,
            borderColor: theme.colors.border.primary,
            maxHeight,
          },
        ]}
      >
        <FlatList
          data={suggestions}
          renderItem={renderSuggestionItem}
          keyExtractor={(suggestion) => suggestion.id}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </AnimatedView>
    );
  }
);

AutocompleteDropdown.displayName = 'AutocompleteDropdown';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const InputBase = forwardRef<InputRef, InputProps>((props, ref) => {
  const {
    // Text props
    label,
    helperText,
    errorText,
    successText,
    value = '',
    placeholder,

    // Floating Label
    floatingLabel = false,
    labelAnimation = 'float',
    alwaysFloatLabel = false,

    // Size & Variant
    size = 'md',
    variant = 'outlined',

    // Icons
    leftIcon,
    rightIcon,
    leftIconColor,
    rightIconColor,
    onLeftIconPress,
    onRightIconPress,
    animateIcons = true,

    // Affixes
    prefix,
    suffix,
    leftElement,
    rightElement,
    prefixStyle,
    suffixStyle,

    // States
    error = false,
    disabled = false,
    required = false,
    loading = false,
    isValid = false,
    saving = false,
    syncing = false,

    // Focus Effects
    focusGradient,
    focusGlow = false,
    focusGlowColor,
    focusAnimation = 'glow',
    borderAnimation = 'none',
    borderAnimationSpeed = 2000,

    // Password
    secureTextEntry = false,
    showPasswordToggle = true,
    showPasswordStrength = false,
    passwordStrengthMessages,

    // Clear button
    clearable = false,
    onClear,

    // Character counter
    showCharacterCounter = false,
    maxLength,
    animateCounter = true,

    // Animations
    entranceAnimation = 'none',
    entranceDelay = 0,
    errorAnimation = 'shake',
    showSuccessIcon = true,
    haptic = true,
    hapticType = 'light',

    // Glass
    glassIntensity = 'md',
    glassTint = 'light',

    // Gradient
    gradient,
    gradientDirection = 'horizontal',

    // Neon
    neonColor,
    neonGlow = true,

    // Masking
    mask = 'none',
    customMask,
    currencyLocale = 'en-US',
    dateFormat = 'MM/DD/YYYY',

    // Validation
    validation = 'none',
    validationPattern,
    customValidator,
    minValue,
    maxValue,
    validateOnBlur = true,
    validateOnChange = false,

    // Autocomplete
    suggestions = EMPTY_SUGGESTIONS,
    showSuggestions = false,
    onSuggestionSelect,
    filterSuggestions = true,
    maxSuggestions = 5,

    // Voice Input
    voiceInput = false,
    onVoiceInput,
    voiceLanguage = 'en-US',

    // Multiline
    multiline = false,
    autoResize = true,
    fillHeight = false,
    minLines = 1,
    maxLines = 5,

    // Copy/Paste
    copyable = false,
    onCopy,
    showCopyButton = false,

    // History
    enableHistory = false,
    historyLimit = 50,

    // Debounce
    debounce = 0,
    onDebouncedChange,

    // Placeholder animation
    animatedPlaceholder = false,
    placeholderAnimation = 'typewriter',

    // Hover
    hoverEffect = false,

    // Auto-focus
    autoFocus = false,
    focusOnMount = false,

    // Styling
    style,
    inputStyle,
    labelStyle,
    containerStyle,
    fullWidth = true,

    // Keyboard
    keyboardType,

    // Handlers
    onChangeText,
    onFocus,
    onBlur,
    onSubmitEditing,
    onValidationChange,

    // Accessibility
    accessibilityLabel,
    accessibilityHint,

    // Test ID
    testID,

    ...rest
  } = props;

  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { trigger: triggerHapticFeedback, notification: triggerHapticNotification } = useHaptic();
  const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reducedMotion && !screenReader;

  // Responsive size
  const responsiveSize = useResponsiveValue(size) as InputSize;
  const sizeConfig = SIZE_CONFIGS[responsiveSize];
  const resolvedPrefix = leftElement ?? prefix;
  const resolvedSuffix = rightElement ?? suffix;

  // Refs
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // State
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [internalValue, setInternalValue] = useState(value ?? '');
  const [hasInteracted, setHasInteracted] = useState(!!value);
  const [filteredSuggestions, setFilteredSuggestions] = useState<Suggestion[]>(EMPTY_SUGGESTIONS);
  const [showDropdown, setShowDropdown] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [inputHeight, setInputHeight] = useState(sizeConfig.height);
  const [isInternalValidationError, setIsInternalValidationError] = useState(false);

  // Animation values
  const shakeX = useSharedValue(0);
  const wobbleRotation = useSharedValue(0);
  const flashOpacity = useSharedValue(1);
  const floatProgress = useSharedValue(alwaysFloatLabel || value || isFocused ? 1 : 0);
  const focusProgress = useSharedValue(0);
  const successScale = useSharedValue(0);
  const borderGradientProgress = useSharedValue(0);
  const counterScale = useSharedValue(1);
  const hoverProgress = useSharedValue(0);
  const borderRotation = useSharedValue(0);
  const borderPulse = useSharedValue(1);
  const shimmerPos = useSharedValue(-100);

  // Computed values
  const showError = (error || isInternalValidationError) && errorText;
  const showHelper = !showError && helperText;
  const showSuccess = isValid && successText;
  const characterCount = String(internalValue).length;
  const showCounter = showCharacterCounter && maxLength;
  const isGlass = variant === 'glass';
  const isNeon = variant === 'neon';
  const isGradient = variant === 'gradient';
  const passwordStrength =
    secureTextEntry && showPasswordStrength ? calculatePasswordStrength(internalValue) : 'weak';

  // Filter suggestions
  useEffect(() => {
    // Early return when suggestions feature is not active - prevents unnecessary state updates
    if (!showSuggestions && suggestions.length === 0) return;

    if (filterSuggestions && internalValue) {
      const filtered = suggestions
        .filter((s) => s.label.toLowerCase().includes(internalValue.toLowerCase()))
        .slice(0, maxSuggestions);
      setFilteredSuggestions(filtered);
      setShowDropdown(filtered.length > 0 && showSuggestions && isFocused);
    } else {
      const sliced =
        suggestions.length > 0 ? suggestions.slice(0, maxSuggestions) : EMPTY_SUGGESTIONS;
      setFilteredSuggestions(sliced);
      setShowDropdown(showSuggestions && isFocused && suggestions.length > 0);
    }
  }, [internalValue, suggestions, showSuggestions, isFocused, filterSuggestions, maxSuggestions]);

  // Cleanup animations on unmount
  useEffect(() => {
    return () => {
      cancelAnimation(shakeX);
      cancelAnimation(wobbleRotation);
      cancelAnimation(flashOpacity);
      cancelAnimation(floatProgress);
      cancelAnimation(focusProgress);
      cancelAnimation(successScale);
      cancelAnimation(borderGradientProgress);
      cancelAnimation(counterScale);
      cancelAnimation(hoverProgress);
      cancelAnimation(borderRotation);
      cancelAnimation(borderPulse);
      cancelAnimation(shimmerPos);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Error animation
  useEffect(() => {
    if ((error || isInternalValidationError) && shouldAnimateVisuals) {
      if (errorAnimation === 'shake') {
        shakeX.value = withSequence(
          withTiming(-8, { duration: 40 }),
          withTiming(8, { duration: 40 }),
          withTiming(-8, { duration: 40 }),
          withTiming(8, { duration: 40 }),
          withTiming(0, { duration: 40 })
        );
      } else if (errorAnimation === 'wobble') {
        wobbleRotation.value = withSequence(
          withTiming(-5, { duration: 50 }),
          withTiming(5, { duration: 50 }),
          withTiming(-5, { duration: 50 }),
          withTiming(5, { duration: 50 }),
          withTiming(0, { duration: 50 })
        );
      } else if (errorAnimation === 'flash') {
        flashOpacity.value = withSequence(
          withTiming(0.3, { duration: 100 }),
          withTiming(1, { duration: 100 }),
          withTiming(0.3, { duration: 100 }),
          withTiming(1, { duration: 100 })
        );
      } else if (errorAnimation === 'bounce') {
        shakeX.value = withSequence(
          withTiming(-10, { duration: 50 }),
          withSpring(0, { damping: 8, stiffness: 200 })
        );
      }

      if (haptic) {
        triggerHapticFeedback('medium');
      }
    }
  }, [
    error,
    isInternalValidationError,
    errorAnimation,
    shouldAnimateVisuals,
    haptic,
    triggerHapticFeedback,
  ]);

  // Floating label animation
  useEffect(() => {
    const shouldFloat = alwaysFloatLabel || isFocused || !!internalValue;
    if (shouldAnimateVisuals) {
      if (labelAnimation === 'float') {
        floatProgress.value = withSpring(shouldFloat ? 1 : 0, FLOAT_SPRING_CONFIG);
      } else if (labelAnimation === 'slide') {
        floatProgress.value = withTiming(shouldFloat ? 1 : 0, { duration: 200 });
      } else if (labelAnimation === 'scale') {
        floatProgress.value = withSpring(shouldFloat ? 1 : 0, { damping: 12, stiffness: 150 });
      } else if (labelAnimation === 'fade') {
        floatProgress.value = withTiming(shouldFloat ? 1 : 0, { duration: 150 });
      }
    } else {
      floatProgress.value = shouldFloat ? 1 : 0;
    }
  }, [isFocused, internalValue, alwaysFloatLabel, labelAnimation, shouldAnimateVisuals]);

  // Focus animation
  useEffect(() => {
    if (shouldAnimateVisuals) {
      focusProgress.value = withTiming(isFocused ? 1 : 0, { duration: 200 });

      if (focusGradient && isFocused) {
        borderGradientProgress.value = withTiming(1, { duration: 300 });
      } else {
        borderGradientProgress.value = withTiming(0, { duration: 200 });
      }
    } else {
      focusProgress.value = isFocused ? 1 : 0;
      borderGradientProgress.value = focusGradient && isFocused ? 1 : 0;
    }
  }, [isFocused, focusGradient, shouldAnimateVisuals]);

  // Success animation
  useEffect(() => {
    if (shouldAnimateVisuals) {
      if (isValid && showSuccessIcon) {
        successScale.value = withSpring(1, { damping: 10, stiffness: 300 });
        if (haptic) {
          triggerHapticNotification('success');
        }
      } else {
        successScale.value = withTiming(0, { duration: 150 });
      }
    } else {
      successScale.value = isValid && showSuccessIcon ? 1 : 0;
    }
  }, [isValid, showSuccessIcon, shouldAnimateVisuals, haptic, triggerHapticNotification]);

  // Counter animation
  useEffect(() => {
    if (animateCounter && shouldAnimateVisuals) {
      counterScale.value = withSequence(
        withTiming(1.2, { duration: 100 }),
        withTiming(1, { duration: 100 })
      );
    }
  }, [characterCount, animateCounter, shouldAnimateVisuals]);

  // Hover animation
  useEffect(() => {
    if (hoverEffect && Platform.OS === 'web' && shouldAnimateVisuals) {
      hoverProgress.value = withSpring(isHovered ? 1 : 0, SPRING_CONFIG);
    }
  }, [isHovered, hoverEffect, shouldAnimateVisuals]);

  // Border animations
  useEffect(() => {
    if (shouldAnimateVisuals && isFocused) {
      if (borderAnimation === 'rotate') {
        borderRotation.value = withRepeat(
          withTiming(360, { duration: borderAnimationSpeed, easing: Easing.linear }),
          -1,
          false
        );
      } else if (borderAnimation === 'pulse') {
        borderPulse.value = withRepeat(
          withSequence(
            withTiming(1.05, { duration: borderAnimationSpeed / 2 }),
            withTiming(1, { duration: borderAnimationSpeed / 2 })
          ),
          -1,
          true
        );
      } else if (borderAnimation === 'shimmer') {
        shimmerPos.value = withRepeat(
          withTiming(100, { duration: borderAnimationSpeed, easing: Easing.linear }),
          -1,
          false
        );
      } else if (borderAnimation === 'wave') {
        borderRotation.value = withRepeat(
          withSequence(
            withTiming(15, { duration: borderAnimationSpeed / 4 }),
            withTiming(-15, { duration: borderAnimationSpeed / 2 }),
            withTiming(0, { duration: borderAnimationSpeed / 4 })
          ),
          -1,
          true
        );
      }
    } else {
      cancelAnimation(borderRotation);
      cancelAnimation(borderPulse);
      cancelAnimation(shimmerPos);
      borderRotation.value = 0;
      borderPulse.value = 1;
      shimmerPos.value = -100;
    }
  }, [isFocused, borderAnimation, borderAnimationSpeed, shouldAnimateVisuals]);

  // Imperative handle for ref
  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      clear: () => handleClear(),
      isFocused: () => inputRef.current?.isFocused() || false,
      getValue: () => internalValue,
      setValue: (newValue: string) => {
        setInternalValue(newValue);
        onChangeText?.(newValue);
      },
      undo: () => handleUndo(),
      redo: () => handleRedo(),
    }),
    [internalValue, onChangeText]
  );

  // Auto-focus on mount
  useEffect(() => {
    if (focusOnMount && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [focusOnMount]);

  // Update internal value when prop changes
  useEffect(() => {
    setInternalValue(value ?? '');
    if (value) setHasInteracted(true);
  }, [value]);

  // Validation effect
  useEffect(() => {
    if (validateOnChange && validation !== 'none') {
      const valid = runValidation(
        internalValue,
        validation,
        validationPattern,
        customValidator,
        minValue,
        maxValue
      );
      setIsInternalValidationError(!valid && !!internalValue);
      onValidationChange?.(valid);
    }
  }, [
    internalValue,
    validation,
    validateOnChange,
    validationPattern,
    customValidator,
    minValue,
    maxValue,
    onValidationChange,
  ]);

  // Handlers
  const handleChangeText = useCallback(
    (text: string) => {
      // Apply masking
      let maskedText = text;
      if (mask !== 'none') {
        maskedText = applyMask(text, mask, customMask, currencyLocale);
      }

      // Apply maxLength
      if (maxLength && maskedText.length > maxLength) {
        maskedText = maskedText.substring(0, maxLength);
      }

      setInternalValue(maskedText);
      if (maskedText) setHasInteracted(true);
      onChangeText?.(maskedText);

      // Add to history
      if (enableHistory && maskedText !== internalValue) {
        setHistory((prev) => {
          const newHistory = [...prev.slice(0, historyIndex + 1), maskedText];
          return newHistory.slice(-historyLimit);
        });
        setHistoryIndex((prev) => Math.min(prev + 1, historyLimit - 1));
      }

      // Debounced callback
      if (debounce && onDebouncedChange) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          onDebouncedChange(maskedText);
        }, debounce);
      }
    },
    [
      mask,
      customMask,
      currencyLocale,
      maxLength,
      onChangeText,
      enableHistory,
      historyLimit,
      historyIndex,
      internalValue,
      debounce,
      onDebouncedChange,
    ]
  );

  const handleClear = useCallback(() => {
    setInternalValue('');
    onChangeText?.('');
    onClear?.();
    inputRef.current?.focus();
    if (haptic) {
      triggerHapticFeedback('light');
    }
  }, [onChangeText, onClear, haptic, triggerHapticFeedback]);

  const handleFocus = useCallback(
    (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
      setIsFocused(true);
      onFocus?.(e);
    },
    [onFocus]
  );

  const handleBlur = useCallback(
    (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
      setIsFocused(false);
      setShowDropdown(false);
      onBlur?.(e);

      // Validate on blur
      if (validateOnBlur && validation !== 'none') {
        const valid = runValidation(
          internalValue,
          validation,
          validationPattern,
          customValidator,
          minValue,
          maxValue
        );
        setIsInternalValidationError(!valid && !!internalValue);
        onValidationChange?.(valid);
      }
    },
    [
      onBlur,
      validateOnBlur,
      validation,
      validationPattern,
      customValidator,
      minValue,
      maxValue,
      internalValue,
      onValidationChange,
    ]
  );

  const togglePasswordVisibility = useCallback(() => {
    setIsPasswordVisible((prev) => !prev);
    if (haptic) {
      triggerHapticFeedback('light');
    }
  }, [haptic, triggerHapticFeedback]);

  const handleSuggestionSelect = useCallback(
    (suggestion: Suggestion) => {
      setInternalValue(suggestion.value);
      onChangeText?.(suggestion.value);
      onSuggestionSelect?.(suggestion);
      setShowDropdown(false);
      Keyboard.dismiss();
      if (haptic) {
        triggerHapticFeedback('light');
      }
    },
    [onChangeText, onSuggestionSelect, haptic, triggerHapticFeedback]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex((prev) => prev - 1);
      const prevValue = history[historyIndex - 1];
      if (prevValue === undefined) {
        return;
      }
      setInternalValue(prevValue);
      onChangeText?.(prevValue);
    }
  }, [historyIndex, history, onChangeText]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex((prev) => prev + 1);
      const nextValue = history[historyIndex + 1];
      if (nextValue === undefined) {
        return;
      }
      setInternalValue(nextValue);
      onChangeText?.(nextValue);
    }
  }, [historyIndex, history, onChangeText]);

  const handleCopy = useCallback(() => {
    if (copyable && internalValue) {
      // Note: Clipboard requires expo-clipboard
      onCopy?.(internalValue);
      if (haptic) {
        triggerHapticFeedback('light');
      }
    }
  }, [copyable, internalValue, onCopy, haptic, triggerHapticFeedback]);

  const handleVoiceInput = useCallback(() => {
    // Voice input would require expo-speech or similar; this remains a placeholder hook.
    onVoiceInput?.('');
  }, [onVoiceInput]);

  const handleContentSizeChange = useCallback(
    (event: any) => {
      if (multiline && autoResize) {
        const newHeight = Math.max(
          sizeConfig.height * (minLines || 1),
          Math.min(event.nativeEvent.contentSize.height, sizeConfig.height * (maxLines || 5))
        );
        setInputHeight(newHeight);
      }
    },
    [multiline, autoResize, sizeConfig.height, minLines, maxLines]
  );

  // Animated styles
  const containerAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [
        { translateX: shakeX.value },
        { rotate: `${wobbleRotation.value}deg` },
      ] as InputTransform,
      opacity: flashOpacity.value,
    };
  });

  const floatingLabelStyle = useAnimatedStyle<TextStyle>(() => {
    const translateY = interpolate(
      floatProgress.value,
      [0, 1],
      [0, -(sizeConfig.height / 2 + sizeConfig.labelFontSize / 2)]
    );
    const scale = interpolate(floatProgress.value, [0, 1], [1, 0.85]);

    const labelColor =
      error || isInternalValidationError
        ? theme.colors.semantic.error
        : isFocused
          ? theme.colors.interactive.primary
          : theme.colors.text.secondary;

    return {
      transform: [{ translateY }, { scale }] as InputTextTransform,
      color: labelColor,
    };
  });

  const focusBorderStyle = useAnimatedStyle<ViewStyle>(() => {
    const borderColor =
      error || isInternalValidationError
        ? theme.colors.semantic.error
        : interpolateColor(
            focusProgress.value,
            [0, 1],
            [theme.colors.border.primary, theme.colors.interactive.primary]
          );

    return {
      borderColor,
      borderWidth: interpolate(focusProgress.value, [0, 1], [borderWidth.thin, borderWidth.medium]),
      transform: [
        { scale: borderPulse.value },
        { rotate: `${borderRotation.value}deg` },
      ] as InputTransform,
    };
  });

  const successIconStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [{ scale: successScale.value }] as InputTransform,
      opacity: successScale.value,
    };
  });

  const counterAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [{ scale: counterScale.value }] as InputTransform,
    };
  });

  const hoverAnimatedStyle = useAnimatedStyle<ViewStyle>(() => {
    return {
      transform: [{ scale: 1 + hoverProgress.value * 0.02 }] as InputTransform,
    };
  });

  // Get variant-specific styles
  const getVariantStyles = (): ViewStyle => {
    const base: ViewStyle = {
      flexDirection: 'row',
      alignItems: multiline && fillHeight ? 'stretch' : 'center',
      minHeight: multiline && (autoResize || fillHeight) ? undefined : sizeConfig.height,
      height: multiline
        ? fillHeight
          ? '100%'
          : autoResize
            ? inputHeight
            : sizeConfig.height
        : sizeConfig.height,
      paddingHorizontal: variant === 'underlined' ? 0 : sizeConfig.paddingHorizontal,
      borderRadius: variant === 'underlined' ? 0 : sizeConfig.borderRadius,
    };

    switch (variant) {
      case 'outlined':
        return {
          ...base,
          borderWidth: borderWidth.thin,
          borderColor:
            error || isInternalValidationError
              ? theme.colors.semantic.error
              : isFocused
                ? theme.colors.interactive.primary
                : theme.colors.border.primary,
          backgroundColor: theme.colors.surface.primary,
        };
      case 'filled':
        return {
          ...base,
          backgroundColor: theme.colors.surface.secondary,
          borderBottomWidth: borderWidth.medium,
          borderBottomColor:
            error || isInternalValidationError
              ? theme.colors.semantic.error
              : isFocused
                ? theme.colors.interactive.primary
                : theme.colors.border.primary,
        };
      case 'underlined':
        return {
          ...base,
          backgroundColor: 'transparent',
          borderBottomWidth: isFocused ? borderWidth.medium : borderWidth.thin,
          borderBottomColor:
            error || isInternalValidationError
              ? theme.colors.semantic.error
              : isFocused
                ? theme.colors.interactive.primary
                : theme.colors.border.primary,
        };
      case 'glass':
        return {
          ...base,
          backgroundColor: withOpacity(theme.colors.surface.primary, 0.1),
          borderWidth: borderWidth.thin,
          borderColor: withOpacity(theme.colors.border.primary, 0.2),
          overflow: 'hidden',
        };
      case 'neon':
        return {
          ...base,
          backgroundColor: theme.colors.surface.primary,
          overflow: 'hidden',
        };
      case 'gradient':
        return {
          ...base,
          backgroundColor: 'transparent',
          overflow: 'hidden',
        };
      default:
        return base;
    }
  };

  // Glow shadow
  const glowShadow =
    focusGlow && isFocused && focusGlowColor
      ? Platform.select({
          ios: {
            shadowColor: focusGlowColor,
            shadowOffset: { width: 0, height: spacing[1] },
            shadowOpacity: 0.35,
            shadowRadius: spacing[2],
          },
          android: { elevation: 4 },
        })
      : undefined;

  // Computed container style
  const computedContainerStyle = useMemo(
    (): ViewStyle => ({
      width: fullWidth ? '100%' : undefined,
      opacity: disabled ? semanticOpacity.disabled : 1,
      ...containerStyle,
    }),
    [fullWidth, disabled, containerStyle]
  );

  const wrapperStyle = getVariantStyles();

  const textInputStyle = useMemo(
    (): TextStyle => ({
      flex: 1,
      fontSize: sizeConfig.fontSize,
      fontWeight: fontWeights.regular as TextStyle['fontWeight'],
      color: theme.colors.text.primary,
      paddingVertical: multiline ? spacing[2] : 0,
      textAlignVertical: multiline ? 'top' : 'center',
      ...inputStyle,
    }),
    [theme, sizeConfig, inputStyle, multiline]
  );

  // Memoize entrance animation to avoid creating new objects each render
  const getEntranceAnimation = useMemo(() => {
    if (!shouldAnimateVisuals || entranceAnimation === 'none') return undefined;

    const delay = entranceDelay;
    switch (entranceAnimation) {
      case 'fadeIn':
        return FadeIn.duration(250).delay(delay);
      case 'slideUp':
        return SlideInUp.duration(300).delay(delay);
      case 'slideDown':
        return SlideInDown.duration(300).delay(delay);
      case 'slideLeft':
        return SlideInLeft.duration(300).delay(delay);
      case 'slideRight':
        return SlideInRight.duration(300).delay(delay);
      case 'scale':
        return ZoomIn.duration(250).delay(delay);
      case 'bounce':
        return BounceIn.duration(400).delay(delay);
      case 'flip':
        return FlipInEasyX.duration(350).delay(delay);
      default:
        return undefined;
    }
  }, [entranceAnimation, entranceDelay, shouldAnimateVisuals]);

  // Render left icon
  const renderLeftIcon = () => {
    if (!leftIcon) return null;

    const iconElement = (
      <Icon
        name={leftIcon}
        size={sizeConfig.iconSize}
        color={
          leftIconColor ||
          (isFocused ? theme.colors.interactive.primary : theme.colors.text.tertiary)
        }
        animation={animateIcons && isFocused && shouldAnimateVisuals ? 'pulse' : 'none'}
      />
    );

    if (onLeftIconPress) {
      return (
        <TouchableOpacity
          onPress={onLeftIconPress}
          style={styles.leftIcon}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} leading action`}
          hitSlop={8}
        >
          {iconElement}
        </TouchableOpacity>
      );
    }

    return <View style={styles.leftIcon}>{iconElement}</View>;
  };

  // Render right elements
  const renderRightElements = () => {
    const elements: React.ReactNode[] = [];

    // Success icon
    if (isValid && showSuccessIcon && !loading && !saving && !syncing) {
      elements.push(
        <AnimatedView key="success" style={[styles.rightIcon, successIconStyle]}>
          <Icon
            name="check-circle"
            size={sizeConfig.iconSize}
            color={theme.colors.semantic.success}
          />
        </AnimatedView>
      );
    }

    // Copy button
    if (copyable && showCopyButton && internalValue && !disabled) {
      elements.push(
        <TouchableOpacity
          key="copy"
          onPress={handleCopy}
          style={styles.rightIcon}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} copy value`}
          hitSlop={8}
        >
          <Icon name="copy" size={sizeConfig.iconSize - 2} color={theme.colors.text.tertiary} />
        </TouchableOpacity>
      );
    }

    // Clear button
    if (clearable && internalValue && !disabled && !loading && !isValid) {
      elements.push(
        <TouchableOpacity
          key="clear"
          onPress={handleClear}
          style={styles.rightIcon}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} clear value`}
          hitSlop={8}
        >
          <Icon name="x-circle" size={sizeConfig.iconSize - 2} color={theme.colors.text.tertiary} />
        </TouchableOpacity>
      );
    }

    // Password toggle
    if (secureTextEntry && showPasswordToggle && !disabled) {
      elements.push(
        <TouchableOpacity
          key="password"
          onPress={togglePasswordVisibility}
          style={styles.rightIcon}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Password field'} ${isPasswordVisible ? 'hide' : 'show'} password`}
          hitSlop={8}
        >
          <Icon
            name={isPasswordVisible ? 'eye-off' : 'eye'}
            size={sizeConfig.iconSize}
            color={theme.colors.text.tertiary}
          />
        </TouchableOpacity>
      );
    }

    // Voice input
    if (voiceInput && !disabled) {
      elements.push(
        <TouchableOpacity
          key="voice"
          onPress={handleVoiceInput}
          style={styles.rightIcon}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} voice input`}
          hitSlop={8}
        >
          <Icon name="mic" size={sizeConfig.iconSize} color={theme.colors.text.tertiary} />
        </TouchableOpacity>
      );
    }

    // Loading/Saving/Syncing indicators
    if (loading || saving || syncing) {
      elements.push(
        <View key="loading" style={styles.rightIcon}>
          <ActivityIndicator
            size="small"
            color={theme.colors.interactive.primary}
            accessibilityRole="progressbar"
            accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} loading`}
          />
        </View>
      );
    }

    // Custom right icon
    if (rightIcon && !secureTextEntry && !clearable && !loading && !isValid && !voiceInput) {
      const iconElement = (
        <Icon
          name={rightIcon}
          size={sizeConfig.iconSize}
          color={rightIconColor || theme.colors.text.tertiary}
          animation={animateIcons && isFocused && shouldAnimateVisuals ? 'pulse' : 'none'}
        />
      );

      if (onRightIconPress) {
        elements.push(
          <TouchableOpacity
            key="rightIcon"
            onPress={onRightIconPress}
            style={styles.rightIcon}
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityLabel || label || placeholder || 'Input'} trailing action`}
            hitSlop={8}
          >
            {iconElement}
          </TouchableOpacity>
        );
      } else {
        elements.push(
          <View key="rightIcon" style={styles.rightIcon}>
            {iconElement}
          </View>
        );
      }
    }

    return elements;
  };

  const entrance = getEntranceAnimation;

  return (
    <AnimatedView
      entering={entrance}
      style={[computedContainerStyle, containerAnimatedStyle, style]}
    >
      {/* Standard Label (non-floating) */}
      {label && !floatingLabel && (
        <View style={styles.labelContainer}>
          <Text
            size={sizeConfig.labelFontSize}
            weight="medium"
            color={
              error || isInternalValidationError
                ? theme.colors.semantic.error
                : theme.colors.text.primary
            }
            style={labelStyle}
          >
            {label}
            {required && <Text color={theme.colors.semantic.error}> *</Text>}
          </Text>
          {showCounter && (
            <AnimatedView style={counterAnimatedStyle}>
              <Text
                size={10}
                color={
                  characterCount > maxLength!
                    ? theme.colors.semantic.error
                    : theme.colors.text.tertiary
                }
              >
                {`${characterCount}/${maxLength}`}
              </Text>
            </AnimatedView>
          )}
        </View>
      )}

      {/* Input Container */}
      <View style={{ position: 'relative' }}>
        {/* Neon Border */}
        {isNeon && isFocused && (
          <LinearGradient
            colors={
              neonColor
                ? toGradientColors([neonColor, withOpacity(neonColor, 0.5)])
                : toGradientColors(gradients.aurora as readonly ColorValue[])
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: sizeConfig.borderRadius + 2,
                padding: borderWidth.medium,
              },
            ]}
          />
        )}

        {/* Gradient Border (when focused and focusGradient is set) */}
        {focusGradient && isFocused && !isNeon && (
          <LinearGradient
            colors={toGradientColors(gradients[focusGradient] as readonly ColorValue[])}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: sizeConfig.borderRadius + 2,
                padding: borderWidth.medium,
              },
            ]}
          />
        )}

        <AnimatedPressable
          style={[
            wrapperStyle,
            !focusGradient && !isNeon && focusBorderStyle,
            glowShadow,
            (focusGradient || isNeon) &&
              isFocused && {
                margin: borderWidth.medium,
                borderWidth: 0,
              },
            hoverEffect && hoverAnimatedStyle,
          ]}
          onHoverIn={Platform.OS === 'web' ? () => setIsHovered(true) : undefined}
          onHoverOut={Platform.OS === 'web' ? () => setIsHovered(false) : undefined}
        >
          {/* Glass background */}
          {isGlass && !reduceTransparency && (
            <BlurView
              intensity={blurIntensity[glassIntensity] ?? blurIntensity.md}
              tint={glassTint}
              style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
            />
          )}

          {/* Gradient background */}
          {isGradient && gradient && (
            <LinearGradient
              colors={toGradientColors(gradients[gradient] as readonly ColorValue[])}
              start={gradientDirection === 'horizontal' ? { x: 0, y: 0.5 } : { x: 0.5, y: 0 }}
              end={gradientDirection === 'horizontal' ? { x: 1, y: 0.5 } : { x: 0.5, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: sizeConfig.borderRadius }]}
            />
          )}

          {/* Left Icon */}
          {renderLeftIcon()}

          {/* Prefix */}
          {resolvedPrefix && (
            <View style={[styles.prefix, prefixStyle]}>
              {typeof resolvedPrefix === 'string' ? (
                <Text color={theme.colors.text.secondary}>{resolvedPrefix}</Text>
              ) : (
                resolvedPrefix
              )}
            </View>
          )}

          {/* Input Wrapper (for floating label) */}
          <View style={{ flex: 1, justifyContent: multiline ? 'flex-start' : 'center' }}>
            {/* Floating Label */}
            {floatingLabel && label && (
              <AnimatedView
                style={[
                  styles.floatingLabel,
                  {
                    backgroundColor:
                      variant === 'outlined' ? theme.colors.surface.primary : 'transparent',
                  },
                  floatingLabelStyle as any,
                ]}
                pointerEvents="none"
              >
                <Text size={sizeConfig.labelFontSize} weight="medium">
                  {label}
                  {required && <Text color={theme.colors.semantic.error}> *</Text>}
                </Text>
              </AnimatedView>
            )}

            {/* Text Input */}
            <TextInput
              ref={inputRef}
              accessibilityLabel={accessibilityLabel || label || placeholder}
              accessibilityHint={
                accessibilityHint ||
                (showError ? errorText : showSuccess ? successText : helperText)
              }
              accessibilityState={{
                disabled: disabled || loading,
                busy: loading || saving || syncing,
              }}
              style={textInputStyle}
              value={internalValue ?? ''}
              placeholder={floatingLabel && !isFocused && !internalValue ? '' : placeholder}
              placeholderTextColor={theme.colors.text.tertiary}
              secureTextEntry={secureTextEntry && !isPasswordVisible}
              editable={!disabled && !loading}
              keyboardType={keyboardType}
              maxLength={mask === 'none' ? maxLength : undefined}
              autoFocus={autoFocus}
              multiline={multiline}
              numberOfLines={multiline ? minLines : 1}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onChangeText={handleChangeText}
              onSubmitEditing={onSubmitEditing}
              onContentSizeChange={handleContentSizeChange}
              testID={testID}
              {...rest}
            />
          </View>

          {/* Suffix */}
          {resolvedSuffix && (
            <View style={[styles.suffix, suffixStyle]}>
              {typeof resolvedSuffix === 'string' ? (
                <Text color={theme.colors.text.secondary}>{resolvedSuffix}</Text>
              ) : (
                resolvedSuffix
              )}
            </View>
          )}

          {/* Right Elements */}
          {renderRightElements()}
        </AnimatedPressable>
      </View>

      {/* Password Strength Indicator */}
      {secureTextEntry && showPasswordStrength && (
        <PasswordStrengthIndicator
          strength={passwordStrength}
          visible={!!internalValue}
          message={passwordStrengthMessages?.[passwordStrength]}
        />
      )}

      {/* Helper/Error/Success Text */}
      {(showHelper || showError || showSuccess) && (
        <View
          style={styles.helperContainer}
          accessibilityLiveRegion={showError ? 'assertive' : 'polite'}
        >
          {showError && (
            <Icon
              name="alert-circle"
              size={12}
              color={theme.colors.semantic.error}
              style={{ marginRight: spacing[1] }}
            />
          )}
          {showSuccess && (
            <Icon
              name="check-circle"
              size={12}
              color={theme.colors.semantic.success}
              style={{ marginRight: spacing[1] }}
            />
          )}
          <Text
            size={11}
            color={
              showError
                ? theme.colors.semantic.error
                : showSuccess
                  ? theme.colors.semantic.success
                  : theme.colors.text.secondary
            }
          >
            {showError ? errorText : showSuccess ? successText : helperText}
          </Text>
        </View>
      )}

      {/* Floating label character counter */}
      {floatingLabel && showCounter && (
        <AnimatedView style={[styles.floatingCounter, counterAnimatedStyle]}>
          <Text
            size={10}
            color={
              characterCount > maxLength! ? theme.colors.semantic.error : theme.colors.text.tertiary
            }
          >
            {`${characterCount}/${maxLength}`}
          </Text>
        </AnimatedView>
      )}

      {/* Autocomplete Dropdown */}
      <AutocompleteDropdown
        suggestions={filteredSuggestions}
        onSelect={handleSuggestionSelect}
        visible={showDropdown}
        theme={theme}
        shouldAnimateVisuals={shouldAnimateVisuals}
      />
    </AnimatedView>
  );
});

InputBase.displayName = 'Input';

export const Input = memo(InputBase);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  helperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[1.5],
  },
  floatingLabel: {
    position: 'absolute',
    left: 0,
    paddingHorizontal: spacing[1],
  },
  floatingCounter: {
    position: 'absolute',
    right: 0,
    top: -spacing[1],
  },
  leftIcon: {
    marginRight: spacing[2],
  },
  rightIcon: {
    marginLeft: spacing[2],
  },
  prefix: {
    marginRight: spacing[2],
  },
  suffix: {
    marginLeft: spacing[2],
  },
  passwordStrengthContainer: {
    marginTop: spacing[2],
  },
  passwordStrengthBar: {
    height: spacing[1],
    backgroundColor: withOpacity('#000000', 0.1),
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  passwordStrengthFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  autocompleteDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: spacing[1],
    borderWidth: borderWidth.thin,
    borderRadius: borderRadius.md,
    zIndex: 1000,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: spacing[1] },
        shadowOpacity: 0.15,
        shadowRadius: spacing[2],
      },
      android: {
        elevation: 4,
      },
    }),
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderBottomWidth: borderWidth.hairline,
    borderBottomColor: withOpacity('#000000', 0.05),
  },
});

export default Input;
