/**
 * Design System V2 - ColorPicker Component
 *
 * Premium color picker with visual effects and multiple variants.
 *
 * Features:
 * - 3 variants (swatches, spectrum, compact)
 * - 3 sizes (sm, md, lg)
 * - Gradient palettes support
 * - Animated selection with glow
 * - Recent colors history
 * - Shade generator
 * - Haptic feedback
 * - Copy to clipboard
 * - Preset color palettes
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  FlatList,
  ListRenderItemInfo,
  Pressable,
  TextInput,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { coloredShadows } from '../tokens';
import { spacing } from '../tokens';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ColorPickerSize = 'sm' | 'md' | 'lg';
export type ColorPickerVariant = 'swatches' | 'spectrum' | 'compact';
type GlowColor = keyof typeof coloredShadows;

export interface ColorPalette {
  name: string;
  colors: string[];
}

export interface ColorPickerProps {
  // Value
  value: string;
  onChange: (color: string) => void;

  // Display
  label?: string;
  helperText?: string;
  placeholder?: string;

  // Styling
  size?: ColorPickerSize;
  variant?: ColorPickerVariant;
  style?: ViewStyle;

  // Colors
  presetColors?: string[];
  palettes?: ColorPalette[];
  showShades?: boolean;
  showRecent?: boolean;
  maxRecent?: number;

  // Input
  showHexInput?: boolean;
  showCopyButton?: boolean;

  // Effects
  glow?: boolean;
  glowColor?: GlowColor;

  // States
  disabled?: boolean;
  error?: boolean | string;
  required?: boolean;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

const SIZE_CONFIG = {
  sm: {
    swatchSize: 32,
    shadeSize: 28,
    selectedHeight: 40,
    fontSize: 12,
    labelSize: 11,
    borderRadius: 6,
    gap: 6,
  },
  md: {
    swatchSize: 44,
    shadeSize: 36,
    selectedHeight: 56,
    fontSize: 14,
    labelSize: 13,
    borderRadius: 10,
    gap: 8,
  },
  lg: {
    swatchSize: 56,
    shadeSize: 44,
    selectedHeight: 72,
    fontSize: 16,
    labelSize: 15,
    borderRadius: 14,
    gap: 10,
  },
};

// ============================================================================
// DEFAULT COLORS
// ============================================================================

const DEFAULT_COLORS = [
  // Reds
  '#FF6B6B',
  '#E63946',
  '#DC2626',
  // Oranges
  '#F97316',
  '#FFA07A',
  '#F4A261',
  // Yellows
  '#F7DC6F',
  '#F8B739',
  '#FBBF24',
  // Greens
  '#52B788',
  '#2A9D8F',
  '#10B981',
  // Teals
  '#4ECDC4',
  '#98D8C8',
  '#14B8A6',
  // Blues
  '#45B7D1',
  '#85C1E2',
  '#3B82F6',
  // Purples
  '#BB8FCE',
  '#8B5CF6',
  '#7C3AED',
  // Pinks
  '#EC4899',
  '#F472B6',
  '#DB2777',
];

const DEFAULT_PALETTES: ColorPalette[] = [
  {
    name: 'Vibrant',
    colors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#F7DC6F', '#BB8FCE', '#52B788'],
  },
  {
    name: 'Pastel',
    colors: ['#FFB3BA', '#BAFFC9', '#BAE1FF', '#FFFFBA', '#E2BAFF', '#FFE4BA'],
  },
  {
    name: 'Dark',
    colors: ['#1A1A2E', '#16213E', '#0F3460', '#533483', '#E94560', '#1B1B2F'],
  },
  {
    name: 'Nature',
    colors: ['#2D5A27', '#4A7C59', '#8EB486', '#C1E1C1', '#52B788', '#1B4332'],
  },
];

type ColorListItem = {
  id: string;
  color: string;
};

// ============================================================================
// ANIMATED COMPONENTS
// ============================================================================

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

// ============================================================================
// COLOR SWATCH COMPONENT
// ============================================================================

interface SwatchProps {
  color: string;
  selected: boolean;
  size: number;
  borderRadius: number;
  onPress: () => void;
  glow?: boolean;
  disabled?: boolean;
  shouldAnimateVisuals: boolean;
}

const ColorSwatch: React.FC<SwatchProps> = ({
  color,
  selected,
  size,
  borderRadius,
  onPress,
  glow,
  disabled,
  shouldAnimateVisuals,
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  React.useEffect(() => {
    glowOpacity.value = shouldAnimateVisuals
      ? withTiming(selected ? 1 : 0, { duration: 200 })
      : selected
        ? 1
        : 0;
  }, [selected, glowOpacity, shouldAnimateVisuals]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const glowStyle = useAnimatedStyle(() => {
    return {
      opacity: glowOpacity.value,
    };
  });

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = shouldAnimateVisuals ? withSpring(0.9, { damping: 15 }) : 1;
      }}
      onPressOut={() => {
        scale.value = shouldAnimateVisuals ? withSpring(1, { damping: 15 }) : 1;
      }}
      style={[
        {
          width: size,
          height: size,
          borderRadius,
        },
        animatedStyle,
      ]}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Select color ${color.toUpperCase()}`}
      accessibilityState={{ selected, disabled }}
    >
      {/* Glow effect */}
      {glow && selected && (
        <Reanimated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius,
              backgroundColor: color,
              shadowColor: color,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6,
              shadowRadius: 12,
              elevation: 8,
            },
            glowStyle,
          ]}
        />
      )}

      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: color,
            borderRadius,
            borderWidth: selected ? 3 : 1,
            borderColor: selected ? theme.colors.text.inverse : theme.colors.border.primary,
            justifyContent: 'center',
            alignItems: 'center',
          },
        ]}
      >
        {selected && (
          <Icon
            name="check"
            size={size * 0.4}
            color={isLightColor(color) ? '#000000' : '#FFFFFF'}
          />
        )}
      </View>
    </AnimatedPressable>
  );
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const isLightColor = (color: string): boolean => {
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
};

const generateShades = (color: string, count: number = 5): string[] => {
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  const shades: string[] = [];
  for (let i = 0; i < count; i++) {
    const factor = 0.3 + (i * 0.7) / (count - 1);
    const newR = Math.min(255, Math.round(r * factor + (255 - r) * (1 - factor) * 0.2));
    const newG = Math.min(255, Math.round(g * factor + (255 - g) * (1 - factor) * 0.2));
    const newB = Math.min(255, Math.round(b * factor + (255 - b) * (1 - factor) * 0.2));
    shades.push(
      `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`
    );
  }

  return shades;
};

const generateTints = (color: string, count: number = 5): string[] => {
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  const tints: string[] = [];
  for (let i = 0; i < count; i++) {
    const factor = i / (count - 1);
    const newR = Math.round(r + (255 - r) * factor);
    const newG = Math.round(g + (255 - g) * factor);
    const newB = Math.round(b + (255 - b) * factor);
    tints.push(
      `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`
    );
  }

  return tints;
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const ColorPicker: React.FC<ColorPickerProps> = ({
  // Value
  value,
  onChange,

  // Display
  label,
  helperText,
  placeholder,

  // Styling
  size = 'md',
  variant = 'swatches',
  style,

  // Colors
  presetColors = DEFAULT_COLORS,
  palettes = DEFAULT_PALETTES,
  showShades = true,
  showRecent = true,
  maxRecent = 6,

  // Input
  showHexInput = true,
  showCopyButton = true,

  // Effects
  glow = true,
  glowColor = 'primary',

  // States
  disabled = false,
  error,
  required = false,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const sizeConfig = SIZE_CONFIG[size];

  // State
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [hexInput, setHexInput] = useState(value);
  const [activePalette, setActivePalette] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Animation values
  const selectedScale = useSharedValue(1);

  // Update hex input when value changes
  React.useEffect(() => {
    setHexInput(value);
  }, [value]);

  // Handle color selection
  const handleColorSelect = useCallback(
    (color: string) => {
      if (disabled) return;

      trigger('selection');
      if (shouldAnimateVisuals) {
        selectedScale.value = withSpring(1.1, { damping: 10 }, () => {
          selectedScale.value = withSpring(1, { damping: 15 });
        });
      }

      onChange(color);

      // Add to recent colors
      if (showRecent) {
        setRecentColors((prev) => {
          const filtered = prev.filter((c) => c !== color);
          return [color, ...filtered].slice(0, maxRecent);
        });
      }
    },
    [disabled, onChange, trigger, showRecent, maxRecent, selectedScale, shouldAnimateVisuals]
  );

  // Handle hex input
  const handleHexSubmit = useCallback(() => {
    const cleanHex = hexInput.startsWith('#') ? hexInput : `#${hexInput}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(cleanHex)) {
      trigger('success');
      handleColorSelect(cleanHex.toUpperCase());
    } else {
      trigger('error');
    }
  }, [hexInput, handleColorSelect, trigger]);

  // Handle copy
  const handleCopy = useCallback(() => {
    void Clipboard.setStringAsync(value);
    trigger('success');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [value, trigger]);

  const handlePalettePress = useCallback(
    (paletteName: string) => {
      if (disabled) {
        return;
      }

      setActivePalette((current) => (current === paletteName ? null : paletteName));
    },
    [disabled]
  );

  // Generate shades for selected color
  const shades = useMemo(() => generateShades(value), [value]);
  const tints = useMemo(() => generateTints(value), [value]);
  const activeColors = useMemo(
    () =>
      activePalette
        ? palettes.find((palette) => palette.name === activePalette)?.colors || presetColors
        : presetColors,
    [activePalette, palettes, presetColors]
  );
  const colorListData = useMemo(
    () => activeColors.map((color, index) => ({ id: `${color}-${index}`, color })),
    [activeColors]
  );
  const paletteListContentStyle = useMemo(
    () => [styles.horizontalListContent, { gap: spacing[2] }],
    []
  );
  const colorListContentStyle = useMemo(
    () => [styles.horizontalListContent, { gap: sizeConfig.gap }],
    [sizeConfig.gap]
  );

  const renderPaletteItem = useCallback(
    ({ item: palette }: ListRenderItemInfo<ColorPalette>) => {
      const selected = activePalette === palette.name;

      return (
        <TouchableOpacity
          onPress={() => handlePalettePress(palette.name)}
          accessibilityRole="button"
          accessibilityLabel={`Select ${palette.name} palette`}
          accessibilityState={{ selected, disabled }}
          style={[
            styles.paletteChip,
            {
              backgroundColor: selected
                ? theme.colors.interactive.primary
                : theme.colors.surface.secondary,
              borderRadius: 20,
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[2],
            },
          ]}
        >
          <Text
            size={sizeConfig.labelSize}
            color={selected ? theme.colors.text.inverse : theme.colors.text.primary}
          >
            {palette.name}
          </Text>
        </TouchableOpacity>
      );
    },
    [
      activePalette,
      disabled,
      handlePalettePress,
      sizeConfig.labelSize,
      theme.colors.interactive.primary,
      theme.colors.surface.secondary,
      theme.colors.text.inverse,
      theme.colors.text.primary,
    ]
  );

  const renderColorItem = useCallback(
    ({ item }: ListRenderItemInfo<ColorListItem>) => (
      <ColorSwatch
        color={item.color}
        selected={value === item.color}
        size={sizeConfig.swatchSize}
        borderRadius={sizeConfig.borderRadius}
        onPress={() => handleColorSelect(item.color)}
        glow={glow}
        disabled={disabled}
        shouldAnimateVisuals={shouldAnimateVisuals}
      />
    ),
    [
      disabled,
      glow,
      handleColorSelect,
      shouldAnimateVisuals,
      sizeConfig.borderRadius,
      sizeConfig.swatchSize,
      value,
    ]
  );

  // Animated styles
  const selectedAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: selectedScale.value }],
    };
  });

  const hasError = Boolean(error);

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

      {/* Selected Color Display */}
      <Reanimated.View
        style={[
          styles.selectedColor,
          {
            height: sizeConfig.selectedHeight,
            borderRadius: sizeConfig.borderRadius,
            backgroundColor: value,
            borderWidth: 1,
            borderColor: theme.colors.border.primary,
            marginBottom: spacing[3],
          },
          glow && {
            shadowColor: value,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
            elevation: 8,
          },
          selectedAnimatedStyle,
        ]}
        accessible
        accessibilityLabel={`Selected color ${value.toUpperCase()}`}
      >
        <Text
          size={sizeConfig.fontSize}
          weight="bold"
          color={isLightColor(value) ? '#000000' : '#FFFFFF'}
          style={styles.colorText}
        >
          {value.toUpperCase()}
        </Text>

        {showCopyButton && (
          <TouchableOpacity
            onPress={handleCopy}
            style={[
              styles.copyButton,
              {
                backgroundColor: isLightColor(value) ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.2)',
                borderRadius: sizeConfig.borderRadius,
                padding: spacing[2],
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={copied ? 'Copied color value' : 'Copy color value'}
          >
            <Icon
              name={copied ? 'check' : 'copy'}
              size={sizeConfig.fontSize + 2}
              color={isLightColor(value) ? '#000000' : '#FFFFFF'}
            />
          </TouchableOpacity>
        )}
      </Reanimated.View>

      {/* Hex Input */}
      {showHexInput && (
        <View style={[styles.hexInputContainer, { marginBottom: spacing[3] }]}>
          <View
            style={[
              styles.hexInput,
              {
                backgroundColor: theme.colors.surface.secondary,
                borderRadius: sizeConfig.borderRadius,
                borderWidth: 1,
                borderColor: hasError ? theme.colors.semantic.error : theme.colors.border.primary,
                paddingHorizontal: spacing[3],
                height: sizeConfig.selectedHeight * 0.7,
              },
            ]}
          >
            <Text size={sizeConfig.fontSize} color={theme.colors.text.tertiary}>
              #
            </Text>
            <TextInput
              accessibilityLabel="Hex color value"
              accessibilityHint={typeof error === 'string' ? error : helperText}
              value={hexInput.replace('#', '')}
              onChangeText={(text) => setHexInput(`#${text.toUpperCase()}`)}
              onSubmitEditing={handleHexSubmit}
              placeholder="FFFFFF"
              placeholderTextColor={theme.colors.text.tertiary}
              maxLength={6}
              autoCapitalize="characters"
              style={[
                styles.hexTextInput,
                {
                  color: theme.colors.text.primary,
                  fontSize: sizeConfig.fontSize,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleHexSubmit}
              accessibilityRole="button"
              accessibilityLabel="Apply hex color"
            >
              <Icon
                name="check"
                size={sizeConfig.fontSize + 4}
                color={theme.colors.interactive.primary}
              />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Recent Colors */}
      {showRecent && recentColors.length > 0 && (
        <View style={{ marginBottom: spacing[3] }}>
          <Text
            size={sizeConfig.labelSize}
            color={theme.colors.text.secondary}
            style={{ marginBottom: spacing[2] }}
          >
            Recent
          </Text>
          <View style={[styles.colorsRow, { gap: sizeConfig.gap }]}>
            {recentColors.map((color, index) => (
              <ColorSwatch
                key={`recent-${index}`}
                color={color}
                selected={value === color}
                size={sizeConfig.swatchSize * 0.8}
                borderRadius={sizeConfig.borderRadius}
                onPress={() => handleColorSelect(color)}
                glow={glow}
                disabled={disabled}
                shouldAnimateVisuals={shouldAnimateVisuals}
              />
            ))}
          </View>
        </View>
      )}

      {/* Palettes */}
      {variant === 'swatches' && palettes.length > 0 && (
        <View style={{ marginBottom: spacing[3] }}>
          <FlatList
            horizontal
            data={palettes}
            renderItem={renderPaletteItem}
            keyExtractor={(palette) => palette.name}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={paletteListContentStyle}
          />
        </View>
      )}

      {/* Color Swatches */}
      <View style={{ marginBottom: spacing[3] }}>
        <Text
          size={sizeConfig.labelSize}
          color={theme.colors.text.secondary}
          style={{ marginBottom: spacing[2] }}
        >
          Colors
        </Text>
        <FlatList
          horizontal
          data={colorListData}
          renderItem={renderColorItem}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={colorListContentStyle}
        />
      </View>

      {/* Shades & Tints */}
      {showShades && (
        <>
          <View style={{ marginBottom: spacing[3] }}>
            <Text
              size={sizeConfig.labelSize}
              color={theme.colors.text.secondary}
              style={{ marginBottom: spacing[2] }}
            >
              Shades (Darker)
            </Text>
            <View style={[styles.colorsRow, { gap: sizeConfig.gap }]}>
              {shades.map((shade, index) => (
                <ColorSwatch
                  key={`shade-${index}`}
                  color={shade}
                  selected={value === shade}
                  size={sizeConfig.shadeSize}
                  borderRadius={sizeConfig.borderRadius}
                  onPress={() => handleColorSelect(shade)}
                  glow={glow}
                  disabled={disabled}
                  shouldAnimateVisuals={shouldAnimateVisuals}
                />
              ))}
            </View>
          </View>

          <View style={{ marginBottom: spacing[3] }}>
            <Text
              size={sizeConfig.labelSize}
              color={theme.colors.text.secondary}
              style={{ marginBottom: spacing[2] }}
            >
              Tints (Lighter)
            </Text>
            <View style={[styles.colorsRow, { gap: sizeConfig.gap }]}>
              {tints.map((tint, index) => (
                <ColorSwatch
                  key={`tint-${index}`}
                  color={tint}
                  selected={value === tint}
                  size={sizeConfig.shadeSize}
                  borderRadius={sizeConfig.borderRadius}
                  onPress={() => handleColorSelect(tint)}
                  glow={glow}
                  disabled={disabled}
                  shouldAnimateVisuals={shouldAnimateVisuals}
                />
              ))}
            </View>
          </View>
        </>
      )}

      {/* Error/Helper Text */}
      {(hasError || helperText) && (
        <Text
          size={sizeConfig.labelSize}
          color={hasError ? theme.colors.semantic.error : theme.colors.text.secondary}
          style={{ marginTop: spacing[1] }}
          accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
        >
          {typeof error === 'string' ? error : helperText}
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/**
 * Compact color picker with minimal UI
 */
export const CompactColorPicker: React.FC<
  Omit<ColorPickerProps, 'variant' | 'showShades' | 'showHexInput'>
> = (props) => (
  <ColorPicker
    {...props}
    variant="compact"
    showShades={false}
    showHexInput={false}
    showRecent={false}
  />
);

/**
 * Color picker with glow effects
 */
export const GlowColorPicker: React.FC<Omit<ColorPickerProps, 'glow'>> = (props) => (
  <ColorPicker {...props} glow />
);

/**
 * Mini color picker for inline use
 */
export const MiniColorPicker: React.FC<
  Omit<ColorPickerProps, 'size' | 'showShades' | 'showHexInput'>
> = (props) => (
  <ColorPicker {...props} size="sm" showShades={false} showHexInput={false} showRecent={false} />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing[4],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedColor: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
  },
  colorText: {
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    flex: 1,
    textAlign: 'center',
  },
  copyButton: {
    position: 'absolute',
    right: spacing[3],
  },
  hexInputContainer: {},
  hexInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  hexTextInput: {
    flex: 1,
    fontFamily: 'monospace',
  },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  horizontalListContent: {
    flexDirection: 'row',
  },
  paletteChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ColorPicker;
