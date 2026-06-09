/**
 * @fileoverview Visual Theme Builder Component
 * @module ThemeBuilder
 *
 * Interactive theme customization tool with live preview,
 * color harmony suggestions, and accessibility validation.
 *
 * @example
 * ```tsx
 * const presets = [
 *   {
 *     id: 'material-light',
 *     name: 'Material Light',
 *     description: 'Material Design 3 light preset',
 *     tokens: materialPreset,
 *     isDark: false,
 *   },
 * ];
 *
 * <ThemeBuilder
 *   initialTheme={currentTheme}
 *   onThemeChange={(theme) => setTheme(theme)}
 *   presets={presets}
 * />
 * ```
 */

import { logger } from '../../../shared/logger';

const log = logger.child('ThemeBuilder');

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  Animated,
} from 'react-native';
import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../ThemeProvider';
import {
  createThemeEditorTokens,
  type ThemeEditorTokens,
  type ThemePresetSeed,
  type ThemeToolingSource,
} from './themeTooling';
import { themeToolingPalette } from '../../tokens/palette';
import Icon from '../../components/Icon';
import Button from '../../components/Button';

const toolingDefaults = themeToolingPalette.defaults;
const toolingControls = themeToolingPalette.controls;

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ThemeBuilderTokens = ThemeEditorTokens;
export type ThemeToken = ThemeBuilderTokens;

export interface ThemeBuilderPreset {
  id: string;
  name: string;
  description: string;
  tokens: ThemePresetSeed;
  isDark: boolean;
}

export type ThemePreset = ThemeBuilderPreset;

export interface ColorHarmony {
  complementary: string;
  triadic: string[];
  tetradic: string[];
  analogous: string[];
  splitComplementary: string[];
}

export interface AccessibilityReport {
  contrast: {
    textOnBackground: number;
    textOnPrimary: number;
    textOnSecondary: number;
    passes: 'AA' | 'AAA' | 'FAIL';
  };
  colorBlindSafe: boolean;
  recommendations: string[];
}

export interface ThemeBuilderProps {
  initialTheme?: Partial<ThemeBuilderTokens>;
  presets?: ThemeBuilderPreset[];
  onThemeChange?: (theme: ThemeBuilderTokens) => void;
  onSave?: (theme: ThemeBuilderTokens, name: string) => Promise<void>;
  onExport?: (theme: ThemeBuilderTokens) => void;
  showPreview?: boolean;
  showAccessibility?: boolean;
  showColorHarmony?: boolean;
  allowCustomFonts?: boolean;
  maxSavedThemes?: number;
}

const THEME_BUILDER_STORAGE_KEY = 'design-system-v2:theme-builder:presets';
const THEME_SPACING_KEYS = [
  'spacingXS',
  'spacingS',
  'spacingM',
  'spacingL',
  'spacingXL',
  'spacingXXL',
] as const;
const THEME_RADIUS_KEYS = [
  'borderRadiusS',
  'borderRadiusM',
  'borderRadiusL',
  'borderRadiusXL',
] as const;

const toThemePresetSeed = (value: unknown): ThemePresetSeed => {
  if (!value || typeof value !== 'object') {
    return {};
  }

  return { ...(value as Record<string, unknown>) };
};

const toThemeToolingSource = (value: ThemeBuilderTokens): ThemeToolingSource => ({
  ...value,
});

const isThemePresetRecord = (value: unknown): value is ThemeBuilderPreset => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const source = value as Record<string, unknown>;

  return (
    typeof source.id === 'string' &&
    typeof source.name === 'string' &&
    typeof source.description === 'string' &&
    typeof source.isDark === 'boolean' &&
    !!source.tokens &&
    typeof source.tokens === 'object'
  );
};

const hydrateThemePreset = (
  value: unknown,
  _fallbackTheme: ThemeToolingSource
): ThemeBuilderPreset | null => {
  if (!isThemePresetRecord(value)) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    description: value.description,
    isDark: value.isDark,
    tokens: toThemePresetSeed(value.tokens),
  };
};

// ============================================================================
// Color Utilities
// ============================================================================

class ColorUtils {
  /**
   * Convert hex to RGB
   */
  static hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) {
      return { r: 0, g: 0, b: 0 };
    }

    const [, red = '00', green = '00', blue = '00'] = result;

    return {
      r: parseInt(red, 16),
      g: parseInt(green, 16),
      b: parseInt(blue, 16),
    };
  }

  /**
   * Convert RGB to hex
   */
  static rgbToHex(r: number, g: number, b: number): string {
    return (
      '#' +
      [r, g, b]
        .map((x) => {
          const hex = x.toString(16);
          return hex.length === 1 ? '0' + hex : hex;
        })
        .join('')
    );
  }

  /**
   * Normalize hex colors for safe persistence and preview.
   */
  static normalizeHexColor(color: string): string | null {
    const candidate = color.trim().replace(/^#?/, '#');

    if (/^#([A-F\d]{3})$/i.test(candidate)) {
      const [, shortHex = ''] = candidate.match(/^#([A-F\d]{3})$/i) || [];
      return `#${shortHex
        .split('')
        .map((value) => `${value}${value}`)
        .join('')
        .toUpperCase()}`;
    }

    if (/^#([A-F\d]{6})$/i.test(candidate)) {
      return candidate.toUpperCase();
    }

    return null;
  }

  /**
   * Calculate color luminance
   */
  static getLuminance(color: string): number {
    const rgb = this.hexToRgb(color);
    const a = [rgb.r, rgb.g, rgb.b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const [red = 0, green = 0, blue = 0] = a;
    return red * 0.2126 + green * 0.7152 + blue * 0.0722;
  }

  /**
   * Calculate contrast ratio
   */
  static getContrastRatio(color1: string, color2: string): number {
    const lum1 = this.getLuminance(color1);
    const lum2 = this.getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  }

  /**
   * Pick the more readable text color for a surface.
   */
  static getReadableTextColor(
    backgroundColor: string,
    lightColor: string = toolingDefaults.background,
    darkColor: string = toolingDefaults.text
  ): string {
    const lightContrast = this.getContrastRatio(lightColor, backgroundColor);
    const darkContrast = this.getContrastRatio(darkColor, backgroundColor);

    return lightContrast >= darkContrast ? lightColor : darkColor;
  }

  /**
   * Check WCAG compliance
   */
  static checkWCAGCompliance(
    ratio: number,
    level: 'AA' | 'AAA' = 'AA',
    largeText = false
  ): boolean {
    if (level === 'AA') {
      return largeText ? ratio >= 3 : ratio >= 4.5;
    }
    return largeText ? ratio >= 4.5 : ratio >= 7;
  }

  /**
   * Generate color harmony
   */
  static generateColorHarmony(baseColor: string): ColorHarmony {
    const rgb = this.hexToRgb(baseColor);

    // Convert to HSL for easier manipulation
    const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);

    return {
      complementary: this.hslToHex((hsl.h + 180) % 360, hsl.s, hsl.l),
      triadic: [
        this.hslToHex((hsl.h + 120) % 360, hsl.s, hsl.l),
        this.hslToHex((hsl.h + 240) % 360, hsl.s, hsl.l),
      ],
      tetradic: [
        this.hslToHex((hsl.h + 90) % 360, hsl.s, hsl.l),
        this.hslToHex((hsl.h + 180) % 360, hsl.s, hsl.l),
        this.hslToHex((hsl.h + 270) % 360, hsl.s, hsl.l),
      ],
      analogous: [
        this.hslToHex((hsl.h + 30) % 360, hsl.s, hsl.l),
        this.hslToHex((hsl.h - 30 + 360) % 360, hsl.s, hsl.l),
      ],
      splitComplementary: [
        this.hslToHex((hsl.h + 150) % 360, hsl.s, hsl.l),
        this.hslToHex((hsl.h + 210) % 360, hsl.s, hsl.l),
      ],
    };
  }

  /**
   * Convert RGB to HSL
   */
  static rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        case b:
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  /**
   * Convert HSL to hex
   */
  static hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;

    if (h >= 0 && h < 60) {
      r = c;
      g = x;
      b = 0;
    } else if (h >= 60 && h < 120) {
      r = x;
      g = c;
      b = 0;
    } else if (h >= 120 && h < 180) {
      r = 0;
      g = c;
      b = x;
    } else if (h >= 180 && h < 240) {
      r = 0;
      g = x;
      b = c;
    } else if (h >= 240 && h < 300) {
      r = x;
      g = 0;
      b = c;
    } else if (h >= 300 && h < 360) {
      r = c;
      g = 0;
      b = x;
    }

    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return this.rgbToHex(r, g, b);
  }

  /**
   * Lighten or darken a color
   */
  static adjustBrightness(color: string, amount: number): string {
    const rgb = this.hexToRgb(color);
    const r = Math.max(0, Math.min(255, rgb.r + amount));
    const g = Math.max(0, Math.min(255, rgb.g + amount));
    const b = Math.max(0, Math.min(255, rgb.b + amount));
    return this.rgbToHex(r, g, b);
  }
}

// ============================================================================
// Color Picker Component
// ============================================================================

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label: string;
  showHarmony?: boolean;
  theme: ThemeBuilderTokens;
  isDark: boolean;
}

const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  label,
  showHarmony,
  theme,
  isDark,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [tempColor, setTempColor] = useState(value);
  const [harmony, setHarmony] = useState<ColorHarmony | null>(null);
  const normalizedValue = ColorUtils.normalizeHexColor(value) || value;
  const previewColor = ColorUtils.normalizeHexColor(tempColor) || theme.surface;
  const swatchTextColor = ColorUtils.getReadableTextColor(
    normalizedValue,
    toolingDefaults.background,
    theme.text
  );

  useEffect(() => {
    if (showHarmony) {
      const normalizedColor = ColorUtils.normalizeHexColor(value);
      setHarmony(normalizedColor ? ColorUtils.generateColorHarmony(normalizedColor) : null);
    }
  }, [value, showHarmony]);

  const handleColorChange = (color: string) => {
    setTempColor(color);
    const normalizedColor = ColorUtils.normalizeHexColor(color);
    if (showHarmony && normalizedColor) {
      setHarmony(ColorUtils.generateColorHarmony(normalizedColor));
    } else if (showHarmony) {
      setHarmony(null);
    }
  };

  const handleConfirm = () => {
    const normalizedColor = ColorUtils.normalizeHexColor(tempColor);
    if (!normalizedColor) {
      Alert.alert('Invalid color', 'Use a 3-digit or 6-digit hex color such as #3366FF.');
      return;
    }

    setTempColor(normalizedColor);
    onChange(normalizedColor);
    setShowPicker(false);
  };

  return (
    <View style={styles.colorPickerContainer}>
      <Text style={[styles.colorPickerLabel, { color: theme.text }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.colorSwatch, { backgroundColor: value, borderColor: theme.border }]}
        onPress={() => setShowPicker(true)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${label} color picker`}
      >
        <Text style={[styles.colorValue, { color: swatchTextColor }]}>{normalizedValue}</Text>
      </TouchableOpacity>

      <Modal
        visible={showPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={styles.modalContainer}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDark
                  ? toolingControls.modalSurfaceDark
                  : toolingControls.modalSurfaceLight,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Pick Color: {label}</Text>
              <TouchableOpacity
                onPress={() => setShowPicker(false)}
                accessibilityRole="button"
                accessibilityLabel={`Close ${label} color picker`}
              >
                <Icon name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.pickerContent}>
              <TextInput
                style={[
                  styles.colorInput,
                  {
                    color: theme.text,
                    borderColor: theme.border,
                    backgroundColor: isDark
                      ? toolingControls.inputSurfaceDark
                      : toolingControls.inputSurfaceLight,
                  },
                ]}
                value={tempColor}
                onChangeText={handleColorChange}
                placeholder={toolingControls.shadow}
                placeholderTextColor={theme.disabled}
                maxLength={7}
              />

              <View
                style={[
                  styles.previewSwatch,
                  { backgroundColor: previewColor, borderColor: theme.border },
                ]}
              />

              {showHarmony && harmony && (
                <View style={styles.harmonyContainer}>
                  <Text style={[styles.harmonyTitle, { color: theme.text }]}>Color Harmony</Text>

                  <View style={styles.harmonyRow}>
                    <Text style={[styles.harmonyLabel, { color: theme.textSecondary }]}>
                      Complementary:
                    </Text>
                    <TouchableOpacity
                      style={[styles.harmonySwatch, { backgroundColor: harmony.complementary }]}
                      onPress={() => handleColorChange(harmony.complementary)}
                      accessibilityRole="button"
                      accessibilityLabel={`Use complementary color ${harmony.complementary}`}
                    />
                  </View>

                  <View style={styles.harmonyRow}>
                    <Text style={[styles.harmonyLabel, { color: theme.textSecondary }]}>
                      Triadic:
                    </Text>
                    {harmony.triadic.map((color) => (
                      <TouchableOpacity
                        key={color}
                        style={[styles.harmonySwatch, { backgroundColor: color }]}
                        onPress={() => handleColorChange(color)}
                        accessibilityRole="button"
                        accessibilityLabel={`Use triadic color ${color}`}
                      />
                    ))}
                  </View>

                  <View style={styles.harmonyRow}>
                    <Text style={[styles.harmonyLabel, { color: theme.textSecondary }]}>
                      Analogous:
                    </Text>
                    {harmony.analogous.map((color) => (
                      <TouchableOpacity
                        key={color}
                        style={[styles.harmonySwatch, { backgroundColor: color }]}
                        onPress={() => handleColorChange(color)}
                        accessibilityRole="button"
                        accessibilityLabel={`Use analogous color ${color}`}
                      />
                    ))}
                  </View>
                </View>
              )}
            </View>

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => setShowPicker(false)}
                variant="secondary"
                accessibilityRole="button"
                accessibilityLabel={`Cancel ${label} color selection`}
              />
              <Button
                title="Apply"
                onPress={handleConfirm}
                variant="primary"
                accessibilityRole="button"
                accessibilityLabel={`Apply ${label} color selection`}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ============================================================================
// Main ThemeBuilder Component
// ============================================================================

export const ThemeBuilder: React.FC<ThemeBuilderProps> = ({
  initialTheme,
  presets = [],
  onThemeChange,
  onSave,
  onExport,
  showPreview = true,
  showAccessibility = true,
  showColorHarmony = true,
  allowCustomFonts = false,
  maxSavedThemes = 10,
}) => {
  const { theme: currentTheme } = useTheme();
  const runtimeThemeTokens = React.useMemo(
    () => createThemeEditorTokens(currentTheme, initialTheme),
    [currentTheme, initialTheme]
  );
  const [theme, setTheme] = useState<ThemeBuilderTokens>(() => runtimeThemeTokens);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [savedThemes, setSavedThemes] = useState<ThemeBuilderPreset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'colors' | 'typography' | 'spacing' | 'presets'>(
    'colors'
  );
  const [accessibilityReport, setAccessibilityReport] = useState<AccessibilityReport | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [themeName, setThemeName] = useState('');

  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isDark = ColorUtils.getLuminance(theme.background) < 0.5;
  void showPreview;
  void allowCustomFonts;

  const persistSavedThemes = useCallback(async (nextThemes: ThemeBuilderPreset[]) => {
    setSavedThemes(nextThemes);
    await AsyncStorage.setItem(THEME_BUILDER_STORAGE_KEY, JSON.stringify(nextThemes));
  }, []);

  /**
   * Load saved themes
   */
  useEffect(() => {
    const loadSavedThemes = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_BUILDER_STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const hydratedThemes = parsed
              .map((item) => hydrateThemePreset(item, toThemeToolingSource(runtimeThemeTokens)))
              .filter((item): item is ThemeBuilderPreset => item !== null);
            setSavedThemes(hydratedThemes);
          }
        }
      } catch (error) {
        log.error('Failed to load saved themes:', error);
      }
    };
    loadSavedThemes();
  }, [runtimeThemeTokens]);

  /**
   * Update theme and notify parent
   */
  const updateTheme = useCallback(
    (updates: Partial<ThemeBuilderTokens>) => {
      const newTheme = createThemeEditorTokens(toThemeToolingSource(theme), updates);
      setTheme(newTheme);
      onThemeChange?.(newTheme);
    },
    [theme, onThemeChange]
  );

  /**
   * Apply preset theme
   */
  const applyPreset = useCallback(
    (preset: ThemeBuilderPreset) => {
      setSelectedPreset(preset.id);
      const newTheme = createThemeEditorTokens(
        toThemeToolingSource(runtimeThemeTokens),
        preset.tokens
      );
      setTheme(newTheme);
      onThemeChange?.(newTheme);

      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [runtimeThemeTokens, onThemeChange, fadeAnim]
  );

  /**
   * Generate accessibility report
   */
  const generateAccessibilityReport = useCallback(() => {
    const textBgContrast = ColorUtils.getContrastRatio(theme.text, theme.background);
    const primaryTextColor = ColorUtils.getReadableTextColor(
      theme.primary,
      toolingDefaults.background,
      theme.text
    );
    const secondaryTextColor = ColorUtils.getReadableTextColor(
      theme.secondary,
      toolingDefaults.background,
      theme.text
    );
    const textPrimaryContrast = ColorUtils.getContrastRatio(primaryTextColor, theme.primary);
    const textSecondaryContrast = ColorUtils.getContrastRatio(secondaryTextColor, theme.secondary);

    const passes = textBgContrast >= 7 ? 'AAA' : textBgContrast >= 4.5 ? 'AA' : 'FAIL';

    const recommendations: string[] = [];

    if (textBgContrast < 4.5) {
      recommendations.push('Increase contrast between text and background');
    }
    if (textPrimaryContrast < 4.5) {
      recommendations.push('Ensure text on primary color is readable');
    }
    if (textSecondaryContrast < 4.5) {
      recommendations.push('Ensure text on secondary color is readable');
    }

    setAccessibilityReport({
      contrast: {
        textOnBackground: textBgContrast,
        textOnPrimary: textPrimaryContrast,
        textOnSecondary: textSecondaryContrast,
        passes,
      },
      colorBlindSafe: true, // Simplified - would need proper simulation
      recommendations,
    });
  }, [theme]);

  /**
   * Save theme
   */
  const handleSaveTheme = useCallback(async () => {
    const trimmedThemeName = themeName.trim();

    if (!trimmedThemeName) {
      Alert.alert('Error', 'Please enter a theme name');
      return;
    }

    setIsLoading(true);
    try {
      const newPreset: ThemeBuilderPreset = {
        id: `custom_${Date.now()}`,
        name: trimmedThemeName,
        description: `Custom theme created on ${new Date().toLocaleDateString()}`,
        tokens: toThemePresetSeed(theme),
        isDark: ColorUtils.getLuminance(theme.background) < 0.5,
      };

      const updatedThemes = [
        ...savedThemes.filter(
          (preset) => preset.name.trim().toLowerCase() !== trimmedThemeName.toLowerCase()
        ),
        newPreset,
      ].slice(-maxSavedThemes);
      await persistSavedThemes(updatedThemes);

      if (onSave) {
        await onSave(theme, trimmedThemeName);
      }

      setShowSaveModal(false);
      setThemeName('');
      Alert.alert('Success', 'Theme saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save theme');
      log.error('Save theme error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [themeName, theme, savedThemes, maxSavedThemes, onSave, persistSavedThemes]);

  /**
   * Reset to default
   */
  const handleReset = useCallback(() => {
    Alert.alert('Reset Theme', 'Are you sure you want to reset to default theme?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          const resetTheme = runtimeThemeTokens;
          setTheme(resetTheme);
          onThemeChange?.(resetTheme);
          setSelectedPreset(null);
        },
      },
    ]);
  }, [runtimeThemeTokens, onThemeChange]);

  const handleDeleteSavedTheme = useCallback(
    (saved: ThemeBuilderPreset) => {
      Alert.alert('Delete Theme', `Delete "${saved.name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updated = savedThemes.filter((themePreset) => themePreset.id !== saved.id);
            await persistSavedThemes(updated);
          },
        },
      ]);
    },
    [persistSavedThemes, savedThemes]
  );

  /**
   * Render color section
   */
  const renderColorSection = () => (
    <Animated.View style={{ opacity: fadeAnim }}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Primary Colors</Text>
        <ColorPicker
          value={theme.primary}
          onChange={(color) => updateTheme({ primary: color })}
          label="Primary"
          showHarmony={showColorHarmony}
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.secondary}
          onChange={(color) => updateTheme({ secondary: color })}
          label="Secondary"
          showHarmony={showColorHarmony}
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.accent}
          onChange={(color) => updateTheme({ accent: color })}
          label="Accent"
          showHarmony={showColorHarmony}
          theme={theme}
          isDark={isDark}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Surface Colors</Text>
        <ColorPicker
          value={theme.background}
          onChange={(color) => updateTheme({ background: color })}
          label="Background"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.surface}
          onChange={(color) => updateTheme({ surface: color })}
          label="Surface"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.border}
          onChange={(color) => updateTheme({ border: color })}
          label="Border"
          theme={theme}
          isDark={isDark}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Text Colors</Text>
        <ColorPicker
          value={theme.text}
          onChange={(color) => updateTheme({ text: color })}
          label="Text"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.textSecondary}
          onChange={(color) => updateTheme({ textSecondary: color })}
          label="Secondary Text"
          theme={theme}
          isDark={isDark}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Status Colors</Text>
        <ColorPicker
          value={theme.error}
          onChange={(color) => updateTheme({ error: color })}
          label="Error"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.success}
          onChange={(color) => updateTheme({ success: color })}
          label="Success"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.warning}
          onChange={(color) => updateTheme({ warning: color })}
          label="Warning"
          theme={theme}
          isDark={isDark}
        />
        <ColorPicker
          value={theme.info}
          onChange={(color) => updateTheme({ info: color })}
          label="Info"
          theme={theme}
          isDark={isDark}
        />
      </View>
    </Animated.View>
  );

  /**
   * Render typography section
   */
  const renderTypographySection = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Typography</Text>

      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.text }]}>Font Size Base</Text>
        <Slider
          value={theme.fontSizeBase}
          onValueChange={(value) => updateTheme({ fontSizeBase: Math.round(value) })}
          minimumValue={12}
          maximumValue={20}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={theme.border}
          thumbTintColor={theme.primary}
        />
        <Text style={[styles.sliderValue, { color: theme.textSecondary }]}>
          {theme.fontSizeBase}px
        </Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.text }]}>Line Height Base</Text>
        <Slider
          value={theme.lineHeightBase}
          onValueChange={(value) => updateTheme({ lineHeightBase: value })}
          minimumValue={1}
          maximumValue={2}
          step={0.1}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={theme.border}
          thumbTintColor={theme.primary}
        />
        <Text style={[styles.sliderValue, { color: theme.textSecondary }]}>
          {theme.lineHeightBase.toFixed(1)}
        </Text>
      </View>
    </View>
  );

  /**
   * Render spacing section
   */
  const renderSpacingSection = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Spacing</Text>

      {THEME_SPACING_KEYS.map((key) => {
        const label = key.replace('spacing', '');
        const value = theme[key];

        return (
          <View key={key} style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>Spacing {label}</Text>
            <Slider
              value={value}
              onValueChange={(v) => updateTheme({ [key]: Math.round(v) })}
              minimumValue={0}
              maximumValue={key === 'spacingXXL' ? 64 : 48}
              minimumTrackTintColor={theme.primary}
              maximumTrackTintColor={theme.border}
              thumbTintColor={theme.primary}
            />
            <Text style={[styles.sliderValue, { color: theme.textSecondary }]}>{value}px</Text>
          </View>
        );
      })}

      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>Border Radius</Text>

      {THEME_RADIUS_KEYS.map((key) => {
        const label = key.replace('borderRadius', '');
        const value = theme[key];

        return (
          <View key={key} style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>Radius {label}</Text>
            <Slider
              value={value}
              onValueChange={(v) => updateTheme({ [key]: Math.round(v) })}
              minimumValue={0}
              maximumValue={32}
              minimumTrackTintColor={theme.primary}
              maximumTrackTintColor={theme.border}
              thumbTintColor={theme.primary}
            />
            <Text style={[styles.sliderValue, { color: theme.textSecondary }]}>{value}px</Text>
          </View>
        );
      })}
    </View>
  );

  /**
   * Render presets section
   */
  const renderPresetsSection = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Theme Presets</Text>

      {presets.map((preset) => {
        const presetTokens = createThemeEditorTokens(
          toThemeToolingSource(runtimeThemeTokens),
          preset.tokens
        );
        return (
          <TouchableOpacity
            key={preset.id}
            style={[
              styles.presetCard,
              {
                backgroundColor: isDark
                  ? toolingControls.modalSurfaceDark
                  : toolingControls.inputSurfaceLight,
                borderColor: selectedPreset === preset.id ? theme.primary : theme.border,
                borderWidth: selectedPreset === preset.id ? 2 : 1,
              },
            ]}
            onPress={() => applyPreset({ ...preset, tokens: toThemePresetSeed(presetTokens) })}
            accessibilityRole="button"
            accessibilityLabel={`Apply ${preset.name} theme preset`}
            accessibilityState={{ selected: selectedPreset === preset.id }}
          >
            <View style={styles.presetHeader}>
              <Text style={[styles.presetName, { color: theme.text }]}>{preset.name}</Text>
              {selectedPreset === preset.id && (
                <Icon name="check" size={20} color={theme.primary} />
              )}
            </View>
            <Text style={[styles.presetDescription, { color: theme.textSecondary }]}>
              {preset.description}
            </Text>
            <View style={styles.presetColors}>
              <View style={[styles.presetColorSwatch, { backgroundColor: presetTokens.primary }]} />
              <View
                style={[styles.presetColorSwatch, { backgroundColor: presetTokens.secondary }]}
              />
              <View style={[styles.presetColorSwatch, { backgroundColor: presetTokens.accent }]} />
            </View>
          </TouchableOpacity>
        );
      })}

      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>Saved Themes</Text>

      {savedThemes.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No saved themes yet</Text>
      ) : (
        savedThemes.map((saved) => (
          <TouchableOpacity
            key={saved.id}
            style={[
              styles.presetCard,
              {
                backgroundColor: isDark
                  ? toolingControls.modalSurfaceDark
                  : toolingControls.inputSurfaceLight,
                borderColor: theme.border,
              },
            ]}
            onPress={() => applyPreset(saved)}
            accessibilityRole="button"
            accessibilityLabel={`Apply saved theme ${saved.name}`}
          >
            <View style={styles.presetHeader}>
              <Text style={[styles.presetName, { color: theme.text }]}>{saved.name}</Text>
              <TouchableOpacity
                onPress={() => handleDeleteSavedTheme(saved)}
                accessibilityRole="button"
                accessibilityLabel={`Delete saved theme ${saved.name}`}
              >
                <Icon name="trash-2" size={18} color={theme.error} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.presetDescription, { color: theme.textSecondary }]}>
              {saved.description}
            </Text>
          </TouchableOpacity>
        ))
      )}
    </View>
  );

  /**
   * Render accessibility report
   */
  const renderAccessibilityReport = () => {
    if (!showAccessibility || !accessibilityReport) return null;

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Accessibility Report</Text>

        <View
          style={[
            styles.reportCard,
            {
              backgroundColor: isDark
                ? toolingControls.modalSurfaceDark
                : toolingControls.inputSurfaceLight,
              borderColor:
                accessibilityReport.contrast.passes === 'FAIL'
                  ? theme.error
                  : accessibilityReport.contrast.passes === 'AAA'
                    ? theme.success
                    : theme.warning,
            },
          ]}
        >
          <Text style={[styles.reportTitle, { color: theme.text }]}>Contrast Ratios</Text>

          <View style={styles.reportRow}>
            <Text style={[styles.reportLabel, { color: theme.textSecondary }]}>
              Text on Background:
            </Text>
            <Text
              style={[
                styles.reportValue,
                {
                  color:
                    accessibilityReport.contrast.textOnBackground >= 4.5
                      ? theme.success
                      : theme.error,
                },
              ]}
            >
              {accessibilityReport.contrast.textOnBackground.toFixed(2)}:1
            </Text>
          </View>

          <View style={styles.reportRow}>
            <Text style={[styles.reportLabel, { color: theme.textSecondary }]}>WCAG Level:</Text>
            <Text
              style={[
                styles.reportValue,
                {
                  color:
                    accessibilityReport.contrast.passes === 'FAIL'
                      ? theme.error
                      : accessibilityReport.contrast.passes === 'AAA'
                        ? theme.success
                        : theme.warning,
                },
              ]}
            >
              {accessibilityReport.contrast.passes}
            </Text>
          </View>

          {accessibilityReport.recommendations.length > 0 && (
            <View style={styles.recommendationsContainer}>
              <Text style={[styles.reportTitle, { color: theme.text }]}>Recommendations:</Text>
              {accessibilityReport.recommendations.map((rec) => (
                <Text key={rec} style={[styles.recommendation, { color: theme.textSecondary }]}>
                  - {rec}
                </Text>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (showAccessibility) {
      generateAccessibilityReport();
    }
  }, [theme, showAccessibility, generateAccessibilityReport]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Theme Builder</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleReset}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="Reset theme"
          >
            <Icon name="rotate-ccw" size={20} color={theme.text} />
          </TouchableOpacity>
          {onExport && (
            <TouchableOpacity
              onPress={() => onExport(theme)}
              style={styles.headerButton}
              accessibilityRole="button"
              accessibilityLabel="Export current theme"
            >
              <Icon name="download" size={20} color={theme.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => setShowSaveModal(true)}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="Save current theme"
          >
            <Icon name="save" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        {(['colors', 'typography', 'spacing', 'presets'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && styles.tabActive,
              activeTab === tab && { borderBottomColor: theme.primary },
            ]}
            onPress={() => setActiveTab(tab)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${tab} theme controls`}
            accessibilityState={{ selected: activeTab === tab }}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab ? theme.primary : theme.textSecondary },
              ]}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'colors' && renderColorSection()}
        {activeTab === 'typography' && renderTypographySection()}
        {activeTab === 'spacing' && renderSpacingSection()}
        {activeTab === 'presets' && renderPresetsSection()}
        {renderAccessibilityReport()}
      </ScrollView>

      <Modal
        visible={showSaveModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSaveModal(false)}
      >
        <View style={styles.modalContainer}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDark
                  ? toolingControls.modalSurfaceDark
                  : toolingControls.modalSurfaceLight,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Save Theme</Text>
              <TouchableOpacity
                onPress={() => setShowSaveModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Close save theme dialog"
              >
                <Icon name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.themeNameInput,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: isDark
                    ? toolingControls.inputSurfaceDark
                    : toolingControls.inputSurfaceLight,
                },
              ]}
              value={themeName}
              onChangeText={setThemeName}
              placeholder="Enter theme name"
              placeholderTextColor={theme.disabled}
            />

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => setShowSaveModal(false)}
                variant="secondary"
                accessibilityRole="button"
                accessibilityLabel="Cancel saving theme"
              />
              <Button
                title="Save"
                onPress={handleSaveTheme}
                variant="primary"
                loading={isLoading}
                disabled={!themeName.trim()}
                accessibilityRole="button"
                accessibilityLabel="Save theme"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: toolingControls.borderSubtle,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: toolingControls.borderSubtle,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  colorPickerContainer: {
    marginBottom: 16,
  },
  colorPickerLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  colorSwatch: {
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  sliderValue: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  presetCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  presetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  presetName: {
    fontSize: 16,
    fontWeight: '600',
  },
  presetDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  presetColors: {
    flexDirection: 'row',
  },
  presetColorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  reportCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  reportLabel: {
    fontSize: 14,
  },
  reportValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  recommendationsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: toolingControls.borderSubtle,
  },
  recommendation: {
    fontSize: 14,
    marginBottom: 4,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: toolingControls.scrim,
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 12,
    padding: 20,
    shadowColor: toolingControls.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
  },
  pickerContent: {
    marginVertical: 20,
  },
  colorInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  previewSwatch: {
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  harmonyContainer: {
    marginTop: 16,
  },
  harmonyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  harmonyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  harmonyLabel: {
    fontSize: 14,
    flex: 1,
  },
  harmonySwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: toolingControls.borderSubtle,
  },
  themeNameInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
});

export default ThemeBuilder;
