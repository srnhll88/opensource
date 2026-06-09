/**
 * Palette Recommendations Screen
 *
 * Visualizes suggested color palettes with role mappings and
 * quick contrast checks for key foreground/background pairs.
 */

import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../../design-system-v2/theme';
import { borderRadius, borderWidth, spacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import { Screen } from '../../design-system-v2/components/screen';
import { Card } from '../../design-system-v2/components/Card';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Badge } from '../../design-system-v2/components/Badge';
import { Input } from '../../design-system-v2/components/Input';
import { ProgressBar } from '../../design-system-v2/components/ProgressBar';
import { Switch } from '../../design-system-v2/components/Switch';
import { Pressable as DsPressable } from '../../design-system-v2/components/Pressable';

type PaletteToken = {
  role: string;
  hex: string;
  usage: string;
};

type ContrastPair = {
  label: string;
  foreground: string;
  background: string;
};

type PaletteComparison = {
  role: string;
  context: string;
  background: string;
  before: string;
  after: string;
};

type PaletteDefinition = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tokens: readonly PaletteToken[];
  contrastPairs: readonly ContrastPair[];
  darkPreview: PreviewTheme;
};

type PreviewTheme = {
  canvas: string;
  surface: string;
  text: string;
  textMuted: string;
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  border: string;
  inputBg: string;
};

const PALETTES: readonly PaletteDefinition[] = [
  {
    id: 'quiet-teal-2026',
    title: 'Quiet Teal 2026',
    subtitle: 'Trend-forward and product-safe',
    description:
      'Neutral foundation with a blue-green lead accent for a calm, premium, modern look.',
    tokens: [
      { role: 'Canvas', hex: '#F7F7F4', usage: 'App background' },
      { role: 'Ink', hex: '#111827', usage: 'Primary text' },
      { role: 'Primary', hex: '#0F766E', usage: 'Main CTA and links' },
      { role: 'Primary Pressed', hex: '#115E59', usage: 'Pressed state' },
      { role: 'Secondary', hex: '#7A4A2F', usage: 'Warm supporting actions' },
      { role: 'Accent', hex: '#7C3AED', usage: 'Highlights and tags' },
      { role: 'Highlight', hex: '#84CC16', usage: 'Positive highlights' },
      { role: 'Border', hex: '#E5E7EB', usage: 'Dividers and outlines' },
    ],
    contrastPairs: [
      { label: 'Body text', foreground: '#111827', background: '#F7F7F4' },
      { label: 'Primary button text', foreground: '#FFFFFF', background: '#0F766E' },
      { label: 'Secondary badge text', foreground: '#FFFFFF', background: '#7A4A2F' },
    ],
    darkPreview: {
      canvas: '#0D1415',
      surface: '#142022',
      text: '#E6F2F2',
      textMuted: '#A4BEC0',
      primary: '#14B8A6',
      secondary: '#A06B4A',
      accent: '#A78BFA',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      border: '#284044',
      inputBg: '#101A1C',
    },
  },
  {
    id: 'burnt-sunset-enhanced',
    title: 'Burnt Sunset Enhanced',
    subtitle: 'Your current brand direction, refined',
    description:
      'Keeps the warm orange/navy identity while tightening contrast for better readability.',
    tokens: [
      { role: 'Canvas', hex: '#FFF8F0', usage: 'Warm page background' },
      { role: 'Ink', hex: '#0F172A', usage: 'Primary text' },
      { role: 'Primary', hex: '#C2410C', usage: 'Main CTA and active states' },
      { role: 'Primary Pressed', hex: '#9A3412', usage: 'Pressed state' },
      { role: 'Secondary', hex: '#1B2838', usage: 'Secondary buttons/surfaces' },
      { role: 'Success', hex: '#047857', usage: 'Success actions and chips' },
      { role: 'Warning', hex: '#F59E0B', usage: 'Warning accents' },
      { role: 'Error', hex: '#DC2626', usage: 'Error actions and alerts' },
    ],
    contrastPairs: [
      { label: 'Primary button text', foreground: '#FFFFFF', background: '#C2410C' },
      { label: 'Success button text', foreground: '#FFFFFF', background: '#047857' },
      { label: 'Warning button text', foreground: '#0F172A', background: '#F59E0B' },
    ],
    darkPreview: {
      canvas: '#140E09',
      surface: '#211711',
      text: '#F9EEE6',
      textMuted: '#D2B8A5',
      primary: '#FB923C',
      secondary: '#9FB3C8',
      accent: '#F59E0B',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      border: '#3B2A1E',
      inputBg: '#1A120D',
    },
  },
  {
    id: 'indigo-coral-modern',
    title: 'Indigo Coral Modern',
    subtitle: 'High-energy product marketing palette',
    description:
      'A vivid alternative for growth/consumer surfaces where stronger personality is needed.',
    tokens: [
      { role: 'Canvas', hex: '#F8FAFC', usage: 'Background' },
      { role: 'Ink', hex: '#0F172A', usage: 'Primary text' },
      { role: 'Primary', hex: '#4F46E5', usage: 'Primary CTA' },
      { role: 'Secondary', hex: '#FF6B6B', usage: 'Secondary CTA' },
      { role: 'Accent', hex: '#06B6D4', usage: 'Charts and highlights' },
      { role: 'Success', hex: '#10B981', usage: 'Positive states' },
      { role: 'Warning', hex: '#D97706', usage: 'Warning states' },
      { role: 'Border', hex: '#CBD5E1', usage: 'Dividers and borders' },
    ],
    contrastPairs: [
      { label: 'Primary button text', foreground: '#FFFFFF', background: '#4F46E5' },
      { label: 'Secondary button text', foreground: '#111827', background: '#FF6B6B' },
      { label: 'Body text', foreground: '#0F172A', background: '#F8FAFC' },
    ],
    darkPreview: {
      canvas: '#101225',
      surface: '#181B34',
      text: '#EEF2FF',
      textMuted: '#BDC7EC',
      primary: '#818CF8',
      secondary: '#FF8787',
      accent: '#22D3EE',
      success: '#34D399',
      warning: '#FDBA74',
      error: '#FB7185',
      border: '#313862',
      inputBg: '#13172D',
    },
  },
] as const;

const APPLIED_COMPARISON: readonly PaletteComparison[] = [
  {
    role: 'Primary CTA',
    context: 'Button text on primary',
    background: '#FFFFFF',
    before: '#CC5500',
    after: '#9A3412',
  },
  {
    role: 'Link',
    context: 'Link text on white',
    background: '#FFFFFF',
    before: '#CC5500',
    after: '#9A3412',
  },
  {
    role: 'Warning',
    context: 'Warning text on warning surface',
    background: '#FFFBEB',
    before: '#D97706',
    after: '#B45309',
  },
  {
    role: 'Error',
    context: 'Error text on error surface',
    background: '#FEF2F2',
    before: '#DC2626',
    after: '#B91C1C',
  },
  {
    role: 'Info',
    context: 'Info text on info surface',
    background: '#EFF6FF',
    before: '#3B82F6',
    after: '#1D4ED8',
  },
  {
    role: 'Chart Cool',
    context: 'Chart line on white',
    background: '#FFFFFF',
    before: '#06B6D4',
    after: '#0E7490',
  },
] as const;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : clean;
  const value = Number.parseInt(full, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => {
    const safe = Math.max(0, Math.min(255, Math.round(v)));
    return safe.toString(16).padStart(2, '0');
  };
  return `#${to(r)}${to(g)}${to(b)}`;
}

function mixHex(base: string, target: string, weight = 0.5): string {
  const a = hexToRgb(base);
  const b = hexToRgb(target);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(a.r + (b.r - a.r) * w, a.g + (b.g - a.g) * w, a.b + (b.b - a.b) * w);
}

function srgbToLinear(value: number): number {
  const channel = value / 255;
  if (channel <= 0.04045) return channel / 12.92;
  return ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(foreground: string, background: string): number {
  const fg = relativeLuminance(foreground);
  const bg = relativeLuminance(background);
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}

function bestTextColor(background: string): string {
  const whiteContrast = contrastRatio('#FFFFFF', background);
  const darkContrast = contrastRatio('#0F172A', background);
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
}

function wcagLabel(ratio: number): string {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

function tokenColor(
  palette: PaletteDefinition,
  roleCandidates: readonly string[],
  fallback: string
): string {
  for (const candidate of roleCandidates) {
    const token = palette.tokens.find(
      (item) => item.role.toLowerCase() === candidate.toLowerCase()
    );
    if (token) return token.hex;
  }
  return fallback;
}

const NOOP = () => {};

export const PaletteRecommendationsScreen: React.FC = () => {
  const { theme } = useTheme();

  return (
    <Screen
      headerTitle="Palette Recommendations"
      headerSubtitle="Trend + brand-safe options"
      preset="default"
      scroll
      style={styles.screen}
      testID="auth-palette-recommendations-screen"
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: spacing[10] }]}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="outlined" p={4} borderWidth={borderWidth.thin} radius={borderRadius.xl}>
          <Text variant="h4" color={theme.colors.text.primary}>
            Suggested Palettes
          </Text>
          <Text variant="body" color={theme.colors.text.secondary} style={styles.topSpacing}>
            Each palette includes role mapping and quick WCAG checks for key pairs so you can adopt
            one with minimal guesswork.
          </Text>
        </Card>

        <Card variant="outlined" p={4} borderWidth={borderWidth.thin} radius={borderRadius.xl}>
          <Text variant="h4" color={theme.colors.text.primary}>
            Before vs After (Applied)
          </Text>
          <Text variant="body" color={theme.colors.text.secondary} style={styles.topSpacing}>
            Live comparison of your previous palette values and the updated accessible set now
            applied in tokens.
          </Text>

          <View style={styles.beforeAfterHeader}>
            <Text
              variant="labelSmall"
              weight="semibold"
              color={theme.colors.text.tertiary}
              style={styles.headerRole}
            >
              Role
            </Text>
            <Text
              variant="labelSmall"
              weight="semibold"
              color={theme.colors.text.tertiary}
              style={styles.headerCol}
            >
              Before
            </Text>
            <Text
              variant="labelSmall"
              weight="semibold"
              color={theme.colors.text.tertiary}
              style={styles.headerCol}
            >
              After
            </Text>
          </View>

          <View style={styles.beforeAfterRows}>
            {APPLIED_COMPARISON.map((item) => {
              const beforeRatio = contrastRatio(item.before, item.background);
              const afterRatio = contrastRatio(item.after, item.background);
              const beforeLabel = wcagLabel(beforeRatio);
              const afterLabel = wcagLabel(afterRatio);
              const beforeStatusColor =
                beforeLabel === 'Fail'
                  ? theme.colors.semantic.error
                  : theme.colors.semantic.warning;
              const afterStatusColor =
                afterLabel === 'Fail' ? theme.colors.semantic.error : theme.colors.semantic.success;

              return (
                <View
                  key={`${item.role}-${item.before}-${item.after}`}
                  style={[
                    styles.beforeAfterRow,
                    { borderColor: withOpacity(theme.colors.border.primary, 0.35) },
                  ]}
                >
                  <View style={styles.roleCol}>
                    <Text variant="labelSmall" weight="semibold" color={theme.colors.text.primary}>
                      {item.role}
                    </Text>
                    <Text variant="tiny" color={theme.colors.text.secondary}>
                      {item.context}
                    </Text>
                  </View>

                  <View style={styles.colorCol}>
                    <View style={[styles.miniSwatch, { backgroundColor: item.before }]}>
                      <Text variant="tiny" weight="bold" color={bestTextColor(item.before)}>
                        {item.before}
                      </Text>
                    </View>
                    <Text variant="tiny" color={theme.colors.text.secondary}>
                      {beforeRatio.toFixed(2)}:1
                    </Text>
                    <View
                      style={[
                        styles.inlineStatusBadge,
                        { backgroundColor: withOpacity(beforeStatusColor, 0.16) },
                      ]}
                    >
                      <Text variant="tiny" weight="bold" color={beforeStatusColor}>
                        {beforeLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.colorCol}>
                    <View style={[styles.miniSwatch, { backgroundColor: item.after }]}>
                      <Text variant="tiny" weight="bold" color={bestTextColor(item.after)}>
                        {item.after}
                      </Text>
                    </View>
                    <Text variant="tiny" color={theme.colors.text.secondary}>
                      {afterRatio.toFixed(2)}:1
                    </Text>
                    <View
                      style={[
                        styles.inlineStatusBadge,
                        { backgroundColor: withOpacity(afterStatusColor, 0.16) },
                      ]}
                    >
                      <Text variant="tiny" weight="bold" color={afterStatusColor}>
                        {afterLabel}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>

        {PALETTES.map((palette) => {
          const canvas = tokenColor(palette, ['Canvas', 'Background'], '#FFFFFF');
          const ink = tokenColor(palette, ['Ink'], '#0F172A');
          const primary = tokenColor(palette, ['Primary'], '#0F766E');
          const secondary = tokenColor(palette, ['Secondary'], '#334155');
          const accent = tokenColor(palette, ['Accent'], '#6366F1');
          const border = tokenColor(palette, ['Border'], '#E2E8F0');
          const success = tokenColor(palette, ['Success', 'Highlight'], '#10B981');
          const warning = tokenColor(palette, ['Warning'], '#F59E0B');
          const error = tokenColor(palette, ['Error'], '#EF4444');
          const lightPreview: PreviewTheme = {
            canvas,
            surface: mixHex(canvas, '#FFFFFF', 0.55),
            text: ink,
            textMuted: mixHex(ink, canvas, 0.45),
            primary,
            secondary,
            accent,
            success,
            warning,
            error,
            border,
            inputBg: mixHex(canvas, '#FFFFFF', 0.35),
          };
          const darkPreview = palette.darkPreview;

          const renderModePreview = (modeLabel: string, modePalette: PreviewTheme) => (
            <Card
              variant="outlined"
              borderWidth={borderWidth.thin}
              radius={borderRadius.lg}
              p={3}
              gap={spacing[2]}
              bg={modePalette.canvas}
              borderColor={modePalette.border}
            >
              <View style={styles.modeHeaderRow}>
                <Text variant="labelSmall" weight="semibold" color={modePalette.text}>
                  {modeLabel}
                </Text>
                <Badge variant="solid" color={modePalette.accent} size="sm">
                  Palette
                </Badge>
              </View>

              <Card
                variant="surface"
                borderWidth={borderWidth.thin}
                radius={borderRadius.lg}
                p={2.5}
                gap={spacing[2]}
                bg={modePalette.surface}
                borderColor={modePalette.border}
              >
                <Text variant="h5" color={modePalette.text}>
                  Sample Product Card
                </Text>
                <Text variant="bodySmall" color={modePalette.textMuted}>
                  Cards, badges, buttons, inputs, and controls using this palette.
                </Text>
                <View style={styles.statusRow}>
                  <Badge variant="solid" color={modePalette.success} size="sm">
                    Success
                  </Badge>
                  <Badge variant="solid" color={modePalette.warning} size="sm">
                    Warning
                  </Badge>
                  <Badge variant="solid" color={modePalette.error} size="sm">
                    Error
                  </Badge>
                </View>
              </Card>

              <View style={styles.customButtonRow}>
                <DsPressable
                  onPress={NOOP}
                  animation="scale"
                  style={[styles.paletteButton, { backgroundColor: modePalette.primary }]}
                >
                  <Text
                    variant="buttonSmall"
                    weight="bold"
                    color={bestTextColor(modePalette.primary)}
                  >
                    Palette Primary
                  </Text>
                </DsPressable>
                <DsPressable
                  onPress={NOOP}
                  animation="scale"
                  style={[styles.paletteButton, { backgroundColor: modePalette.secondary }]}
                >
                  <Text
                    variant="buttonSmall"
                    weight="bold"
                    color={bestTextColor(modePalette.secondary)}
                  >
                    Palette Secondary
                  </Text>
                </DsPressable>
              </View>

              <View style={styles.dsButtonRow}>
                <Button title="DS Primary" variant="glassPrimary" size="sm" onPress={NOOP} />
                <Button title="DS Outline" variant="glassSecondary" size="sm" onPress={NOOP} />
              </View>

              <Input
                label="Search"
                value={modeLabel.includes('Dark') ? 'Dark mode sample' : 'Light mode sample'}
                onChangeText={NOOP}
                placeholder="Type here..."
                leftIcon="search"
                variant="outlined"
                fullWidth
                style={{
                  backgroundColor: modePalette.inputBg,
                  borderColor: modePalette.border,
                }}
                inputStyle={{ color: modePalette.text }}
                placeholderTextColor={modePalette.textMuted}
              />

              <ProgressBar
                progress={72}
                color={modePalette.primary}
                trackColor={withOpacity(modePalette.primary, 0.2)}
                showLabel
                label="72% progress"
              />

              <Switch
                value
                onValueChange={NOOP}
                size="sm"
                label="Live updates"
                trackColorOn={modePalette.primary}
                trackColorOff={withOpacity(modePalette.textMuted, 0.35)}
                thumbColor={bestTextColor(modePalette.primary)}
              />
            </Card>
          );

          return (
            <Card
              key={palette.id}
              variant="elevated"
              p={4}
              borderWidth={borderWidth.thin}
              radius={borderRadius.xl}
            >
              <Text variant="h4" color={theme.colors.text.primary}>
                {palette.title}
              </Text>
              <Text
                variant="caption"
                color={theme.colors.text.tertiary}
                style={styles.topSpacingSmall}
              >
                {palette.subtitle}
              </Text>
              <Text variant="body" color={theme.colors.text.secondary} style={styles.topSpacing}>
                {palette.description}
              </Text>

              <View style={styles.previewBar}>
                {palette.tokens.map((token) => (
                  <View
                    key={`${palette.id}-${token.role}`}
                    style={[styles.previewSlice, { backgroundColor: token.hex }]}
                  />
                ))}
              </View>

              <View style={styles.tokenGrid}>
                {palette.tokens.map((token) => (
                  <View
                    key={`${palette.id}-token-${token.role}`}
                    style={[
                      styles.tokenItem,
                      { borderColor: withOpacity(theme.colors.border.primary, 0.35) },
                    ]}
                  >
                    <View style={[styles.swatch, { backgroundColor: token.hex }]}>
                      <Text variant="tiny" weight="bold" color={bestTextColor(token.hex)}>
                        {token.hex}
                      </Text>
                    </View>
                    <Text
                      variant="labelSmall"
                      weight="semibold"
                      color={theme.colors.text.primary}
                      style={styles.topSpacingSmall}
                    >
                      {token.role}
                    </Text>
                    <Text variant="tiny" color={theme.colors.text.secondary}>
                      {token.usage}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.componentPreview}>
                <Text variant="labelMedium" weight="bold" color={theme.colors.text.primary}>
                  Component Previews
                </Text>
                <View style={styles.modePreviewStack}>
                  {renderModePreview('Light Preview', lightPreview)}
                  {renderModePreview('Dark Preview', darkPreview)}
                </View>
              </View>

              <View
                style={[
                  styles.contrastPanel,
                  { backgroundColor: withOpacity(theme.colors.surface.secondary, 0.7) },
                ]}
              >
                <Text variant="labelMedium" weight="bold" color={theme.colors.text.primary}>
                  Contrast Quick Check
                </Text>
                {palette.contrastPairs.map((pair) => {
                  const ratio = contrastRatio(pair.foreground, pair.background);
                  const label = wcagLabel(ratio);
                  const statusColor =
                    label === 'Fail' ? theme.colors.semantic.error : theme.colors.semantic.success;
                  return (
                    <View key={`${palette.id}-${pair.label}`} style={styles.contrastRow}>
                      <Text
                        variant="small"
                        color={theme.colors.text.secondary}
                        style={styles.flexOne}
                      >
                        {pair.label}
                      </Text>
                      <Text
                        variant="small"
                        color={theme.colors.text.primary}
                        style={styles.ratioText}
                      >
                        {ratio.toFixed(2)}:1
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: withOpacity(statusColor, 0.16) },
                        ]}
                      >
                        <Text variant="tiny" weight="bold" color={statusColor}>
                          {label}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    gap: spacing[4],
  },
  introCard: {
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.xl,
  },
  beforeAfterCard: {
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.xl,
  },
  beforeAfterHeader: {
    marginTop: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing[1.5],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.35)',
  },
  beforeAfterRows: {
    marginTop: spacing[2],
    gap: spacing[2],
  },
  beforeAfterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[2],
    gap: spacing[2],
  },
  headerRole: {
    flex: 1.35,
  },
  headerCol: {
    flex: 1,
    textAlign: 'center',
  },
  roleCol: {
    flex: 1.35,
    gap: spacing[0.5],
  },
  colorCol: {
    flex: 1,
    alignItems: 'center',
    gap: spacing[0.5],
  },
  miniSwatch: {
    borderRadius: borderRadius.md,
    minHeight: 34,
    minWidth: 94,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[1.5],
  },
  inlineStatusBadge: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[1.5],
    paddingVertical: spacing[0.5],
    minWidth: 66,
    alignItems: 'center',
  },
  paletteCard: {
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.xl,
  },
  topSpacing: {
    marginTop: spacing[2],
  },
  topSpacingSmall: {
    marginTop: spacing[1],
  },
  previewBar: {
    flexDirection: 'row',
    marginTop: spacing[3],
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    minHeight: spacing[6],
  },
  previewSlice: {
    flex: 1,
  },
  tokenGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing[3],
    rowGap: spacing[2],
  },
  tokenItem: {
    width: '49%',
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[2],
  },
  swatch: {
    borderRadius: borderRadius.md,
    minHeight: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contrastPanel: {
    marginTop: spacing[3],
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    gap: spacing[2],
  },
  componentPreview: {
    marginTop: spacing[3],
    gap: spacing[2],
  },
  modePreviewStack: {
    gap: spacing[3],
  },
  modeCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    gap: spacing[2],
  },
  modeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  customButtonRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  paletteButton: {
    flex: 1,
    minHeight: spacing[10],
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[3],
  },
  dsButtonRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  contrastRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexOne: {
    flex: 1,
  },
  ratioText: {
    minWidth: 62,
    textAlign: 'right',
  },
  statusBadge: {
    marginLeft: spacing[2],
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    minWidth: 72,
    alignItems: 'center',
  },
});

export default PaletteRecommendationsScreen;
