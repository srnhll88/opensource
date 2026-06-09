/**
 * Color Palette Picker Screen
 *
 * Allows users to preview and select different color palettes
 * for the app's primary theme colors.
 */

import React, { memo, useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '../../design-system-v2/components/screen';
import { Box } from '../../design-system-v2/components/Box';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { Text } from '../../design-system-v2/components/Text';
import { Card } from '../../design-system-v2/components/Card';
import { Icon } from '../../design-system-v2/components/Icon';
import { Button } from '../../design-system-v2/components/Button';
import { Pressable } from '../../design-system-v2/components/Pressable';
import { useTheme } from '../../design-system-v2/theme';
import {
  accessibleForeground,
  borderRadius,
  borderWidth,
  hexToOklch,
  oklchToHex,
  spacing,
} from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import { alert } from '../../design-system-v2/utils/alert';

interface ColorPalette {
  id: string;
  name: string;
  description: string;
  bestFor: string;
  icon: string;
  colors: {
    primary: string;
    primaryLight: string;
    accent: string;
    background: string;
  };
}

const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'discord-blurple',
    name: 'Discord Blurple',
    description: 'Modern, Fun',
    bestFor: 'Social, gaming, community apps',
    icon: 'message-circle',
    colors: {
      primary: '#5865F2',
      primaryLight: '#7289DA',
      accent: '#57F287',
      background: '#2B2D31',
    },
  },
  {
    id: 'duolingo-fresh',
    name: 'Duolingo Fresh',
    description: 'Playful, Energetic',
    bestFor: 'Education, interactive apps, logic',
    icon: 'zap',
    colors: {
      primary: '#58CC02',
      primaryLight: '#89E219',
      accent: '#FFC800',
      background: '#FFFFFF',
    },
  },
  {
    id: 'stripe-professional',
    name: 'Stripe Pro',
    description: 'Trust, Premium',
    bestFor: 'Finance, SaaS, enterprise apps',
    icon: 'credit-card',
    colors: {
      primary: '#635BFF',
      primaryLight: '#7A73FF',
      accent: '#00D4FF',
      background: '#F6F9FC',
    },
  },
  {
    id: 'revolut-fintech',
    name: 'Revolut Fintech',
    description: 'Bold, Modern',
    bestFor: 'Banking, fintech, crypto apps',
    icon: 'trending-up',
    colors: {
      primary: '#7F84F6',
      primaryLight: '#0B84F6',
      accent: '#F08389',
      background: '#191C1F',
    },
  },
  {
    id: 'slack-multicolor',
    name: 'Slack Vibes',
    description: 'Friendly, Collaborative',
    bestFor: 'Productivity, team, communication',
    icon: 'users',
    colors: {
      primary: '#4A154B',
      primaryLight: '#36C5F0',
      accent: '#2EB67D',
      background: '#FFFFFF',
    },
  },
  {
    id: 'spotify-green',
    name: 'Spotify Vibes',
    description: 'Bold, Recognizable',
    bestFor: 'Music, audio, entertainment',
    icon: 'music',
    colors: {
      primary: '#1DB954',
      primaryLight: '#1ED760',
      accent: '#535353',
      background: '#191414',
    },
  },
  {
    id: 'calm-serenity',
    name: 'Calm Serenity',
    description: 'Peaceful, Soft',
    bestFor: 'Meditation, relaxation, mindfulness',
    icon: 'moon',
    colors: {
      primary: '#1B2250',
      primaryLight: '#6282E3',
      accent: '#52B6DE',
      background: '#FFFFFF',
    },
  },
  {
    id: 'sunset-warm',
    name: 'Sunset Warm',
    description: 'Warm, Dynamic',
    bestFor: 'Social, lifestyle, creative apps',
    icon: 'sunrise',
    colors: {
      primary: '#FF6B6B',
      primaryLight: '#FEC89A',
      accent: '#FFD93D',
      background: '#FFF9F5',
    },
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    description: 'Clean, Fresh',
    bestFor: 'Weather, travel, utilities',
    icon: 'droplet',
    colors: {
      primary: '#0EA5E9',
      primaryLight: '#7DD3FC',
      accent: '#0369A1',
      background: '#F0F9FF',
    },
  },
  {
    id: 'robinhood-minimal',
    name: 'Robinhood Minimal',
    description: 'Clean, Finance',
    bestFor: 'Trading, investing, finance apps',
    icon: 'dollar-sign',
    colors: {
      primary: '#00C805',
      primaryLight: '#00E676',
      accent: '#FFD700',
      background: '#FFFFFF',
    },
  },
  {
    id: 'strava-energy',
    name: 'Strava Energy',
    description: 'Active, Sports',
    bestFor: 'Running, sports tracking, active lifestyles',
    icon: 'activity',
    colors: {
      primary: '#FC4C02',
      primaryLight: '#FF6B35',
      accent: '#1A1A1A',
      background: '#FFFFFF',
    },
  },
  {
    id: 'soundcloud-vibrant',
    name: 'SoundCloud Vibrant',
    description: 'Creative, Music',
    bestFor: 'Music, audio, creative apps',
    icon: 'headphones',
    colors: {
      primary: '#FF5500',
      primaryLight: '#FF8800',
      accent: '#333333',
      background: '#FFFFFF',
    },
  },
  {
    id: 'headspace-warm',
    name: 'Headspace Warm',
    description: 'Calm, Mindful',
    bestFor: 'Meditation, self-care, focus',
    icon: 'heart',
    colors: {
      primary: '#FF7E1D',
      primaryLight: '#FFB347',
      accent: '#3F3068',
      background: '#FDF5EB',
    },
  },
  {
    id: 'firefox-bold',
    name: 'Firefox Bold',
    description: 'Tech, Browser',
    bestFor: 'Tech, utilities, browsers',
    icon: 'globe',
    colors: {
      primary: '#FF9500',
      primaryLight: '#E66000',
      accent: '#0060DF',
      background: '#FFFFFF',
    },
  },
  {
    id: 'burnt-sunset',
    name: 'Burnt Sunset',
    description: 'Premium, Warm',
    bestFor: 'Premium apps, luxury, lifestyle',
    icon: 'sunset',
    colors: {
      primary: '#CC5500',
      primaryLight: '#FF8C00',
      accent: '#1B2838',
      background: '#FFF8F0',
    },
  },
  {
    id: 'amber-dark-mode',
    name: 'Amber Dark Mode',
    description: 'Modern, Dark',
    bestFor: 'Dark mode, gaming, tech apps',
    icon: 'moon',
    colors: {
      primary: '#FFBF00',
      primaryLight: '#FFD700',
      accent: '#FF6B35',
      background: '#1A1A1A',
    },
  },
];

const SWATCH_SIZE_MAP = {
  sm: 32,
  md: 44,
  lg: 56,
} as const;

const PREVIEW_PROGRESS_WIDTH = '60%';

function getReadableForeground(backgroundColor: string, minContrast: 4.5 | 3 = 4.5) {
  return oklchToHex(accessibleForeground(hexToOklch(backgroundColor), minContrast));
}

interface ColorSwatchProps {
  color: string;
  label: string;
  size?: keyof typeof SWATCH_SIZE_MAP;
}

function ColorSwatch({ color, label, size = 'md' }: ColorSwatchProps) {
  const { theme } = useTheme();
  const dimension = SWATCH_SIZE_MAP[size];

  return (
    <VStack spacing={1} align="center">
      <View
        style={[
          styles.swatch,
          {
            width: dimension,
            height: dimension,
            backgroundColor: color,
            borderColor: theme.colors.border.primary,
          },
        ]}
      />
      <Text variant="caption" color={theme.colors.text.tertiary}>
        {label}
      </Text>
      <Text variant="code" size="sm" color={theme.colors.text.secondary}>
        {color}
      </Text>
    </VStack>
  );
}

interface PaletteCardProps {
  palette: ColorPalette;
  isSelected: boolean;
  onSelect: (paletteId: string) => void;
}

const PaletteCard = memo(function PaletteCard({ palette, isSelected, onSelect }: PaletteCardProps) {
  const { theme, isDark } = useTheme();
  const selectedIndicatorColor = getReadableForeground(palette.colors.primary, 3);
  const buttonTextColor = getReadableForeground(palette.colors.primary);
  const handlePress = useCallback(() => {
    onSelect(palette.id);
  }, [onSelect, palette.id]);

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`Choose ${palette.name} palette`}
      accessibilityHint={`Preview ${palette.name} for ${palette.bestFor}`}
      accessibilityState={{ selected: isSelected }}
      testID={`qa.screen.auth-screens-colorpalettepickerscreen.action.${palette.id}`}
    >
      <Card
        variant={isSelected ? 'elevated' : 'surface'}
        padding="md"
        radius={borderRadius.xl}
        bg={isDark ? theme.colors.surface.elevated : theme.colors.surface.primary}
        borderColor={isSelected ? palette.colors.primary : theme.colors.border.primary}
        borderWidth={isSelected ? borderWidth.medium : borderWidth.thin}
      >
        <HStack spacing={3} align="center" style={styles.sectionSpacing}>
          <View
            style={[
              styles.paletteIcon,
              { backgroundColor: withOpacity(palette.colors.primary, 0.12) },
            ]}
          >
            <Icon name={palette.icon as any} size={20} color={palette.colors.primary} />
          </View>
          <VStack spacing={0} flex={1}>
            <Text variant="body" weight="bold" color={theme.colors.text.primary}>
              {palette.name}
            </Text>
            <Text variant="caption" color={theme.colors.text.secondary}>
              {palette.description}
            </Text>
          </VStack>
          {isSelected ? (
            <View style={[styles.selectedBadge, { backgroundColor: palette.colors.primary }]}>
              <Icon name="check" size={12} color={selectedIndicatorColor} />
            </View>
          ) : null}
        </HStack>

        <HStack spacing={2} justify="space-around" style={styles.sectionSpacing}>
          <ColorSwatch color={palette.colors.primary} label="Primary" />
          <ColorSwatch color={palette.colors.primaryLight} label="Light" />
          <ColorSwatch color={palette.colors.accent} label="Accent" />
          <ColorSwatch color={palette.colors.background} label="BG" />
        </HStack>

        <View style={styles.previewContainer}>
          <View style={[styles.previewBar, { backgroundColor: palette.colors.background }]}>
            <View style={[styles.previewButton, { backgroundColor: palette.colors.primary }]}>
              <Text variant="labelSmall" weight="semibold" color={buttonTextColor}>
                Button
              </Text>
            </View>
            <View
              style={[
                styles.previewChip,
                { backgroundColor: withOpacity(palette.colors.accent, 0.22) },
              ]}
            >
              <Text variant="labelSmall" color={palette.colors.primary}>
                Tag
              </Text>
            </View>
            <View
              style={[styles.previewProgress, { backgroundColor: theme.colors.surface.secondary }]}
            >
              <View
                style={[
                  styles.previewProgressFill,
                  { backgroundColor: palette.colors.primary, width: PREVIEW_PROGRESS_WIDTH },
                ]}
              />
            </View>
          </View>
        </View>

        <Text variant="bodySmall" color={theme.colors.text.tertiary} style={styles.bestForText}>
          Best for: {palette.bestFor}
        </Text>
      </Card>
    </Pressable>
  );
});

export function ColorPalettePickerScreen() {
  const { theme } = useTheme();
  const [selectedPalette, setSelectedPalette] = useState<string | null>(null);

  const selectedPaletteData = useMemo(
    () => COLOR_PALETTES.find((palette) => palette.id === selectedPalette) ?? null,
    [selectedPalette]
  );

  const handleSelectPalette = useCallback((paletteId: string) => {
    setSelectedPalette(paletteId);
    const palette = COLOR_PALETTES.find((item) => item.id === paletteId);

    if (palette) {
      alert.success(`Selected: ${palette.name}`, `Primary: ${palette.colors.primary}`);
    }
  }, []);

  const handleApplyPalette = () => {
    if (!selectedPaletteData) {
      alert.warning('Please select a palette first');
      return;
    }

    alert.info(
      'Palette Selected',
      `You selected "${selectedPaletteData.name}". To apply this palette, update the theme configuration in design-system-v2/tokens/colors.ts with these values:\n\nPrimary: ${selectedPaletteData.colors.primary}\nPrimary Light: ${selectedPaletteData.colors.primaryLight}\nAccent: ${selectedPaletteData.colors.accent}`
    );
  };

  return (
    <Screen
      preset="form"
      navigationChrome="push"
      headerTitle="Color Palettes"
      testID="auth-color-palette-picker-screen"
    >
      <Box px={4} py={4}>
        <Card variant="elevated" padding="md" mb={spacing[4]}>
          <HStack spacing={3} align="center">
            <View
              style={[
                styles.introIcon,
                { backgroundColor: withOpacity(theme.colors.primary.main, 0.12) },
              ]}
            >
              <Icon name="sliders" size={24} color={theme.colors.primary.main} />
            </View>
            <VStack spacing={1} flex={1}>
              <Text variant="body" weight="semibold" color={theme.colors.text.primary}>
                Choose Your Theme
              </Text>
              <Text variant="bodySmall" color={theme.colors.text.secondary}>
                Tap a palette to preview it, then review the suggested token values before applying.
              </Text>
            </VStack>
          </HStack>
        </Card>

        <VStack spacing={3}>
          {COLOR_PALETTES.map((palette) => (
            <PaletteCard
              key={palette.id}
              palette={palette}
              isSelected={selectedPalette === palette.id}
              onSelect={handleSelectPalette}
            />
          ))}
        </VStack>

        <Card variant="outlined" padding="md" mt={spacing[4]}>
          <VStack spacing={3}>
            <Text variant="body" weight="semibold">
              {selectedPaletteData ? `${selectedPaletteData.name} is selected` : 'Select a palette'}
            </Text>
            <Text variant="bodySmall" color={theme.colors.text.secondary}>
              {selectedPaletteData
                ? `Primary ${selectedPaletteData.colors.primary}, light ${selectedPaletteData.colors.primaryLight}, accent ${selectedPaletteData.colors.accent}.`
                : 'Choose a palette to review its primary, light, accent, and background colors.'}
            </Text>
            <Button
              title={
                selectedPaletteData ? `Apply ${selectedPaletteData.name}` : 'Choose a palette first'
              }
              onPress={handleApplyPalette}
              disabled={!selectedPaletteData}
              testID="qa.screen.auth-screens-colorpalettepickerscreen.action.apply"
              accessibilityLabel={
                selectedPaletteData
                  ? `Apply ${selectedPaletteData.name} palette`
                  : 'Choose a palette before applying'
              }
              variant="glassPrimary"
            />
          </VStack>
        </Card>

        <Box style={styles.bottomSpacer} />
      </Box>
    </Screen>
  );
}

const styles = StyleSheet.create({
  paletteCard: {},
  sectionSpacing: {
    marginBottom: spacing[3],
  },
  paletteIcon: {
    width: spacing[11],
    height: spacing[11],
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadge: {
    width: spacing[6],
    height: spacing[6],
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swatch: {
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
  },
  previewContainer: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[2],
    gap: spacing[2],
    borderRadius: borderRadius.md,
  },
  previewButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  previewChip: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  previewProgress: {
    flex: 1,
    height: 6,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  previewProgressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  bestForText: {
    marginTop: spacing[2],
    fontStyle: 'italic',
  },
  introCard: {
    marginBottom: spacing[4],
  },
  introIcon: {
    width: spacing[12],
    height: spacing[12],
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyCard: {
    marginTop: spacing[4],
  },
  bottomSpacer: {
    height: spacing[10],
  },
});
