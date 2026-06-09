/**
 * Feature Summary Card
 *
 * Rich widget card showing feature icon, title, stats, and favorite toggle.
 */

import React, { useCallback } from 'react';
import { Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation } from '../../localization';
import { Card } from '../../design-system-v2/components/Card';
import { Text } from '../../design-system-v2/components/Text';
import { Icon } from '../../design-system-v2/components/Icon';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { ProgressBar } from '../../design-system-v2/components/ProgressBar';
import { FadeIn } from '../../design-system-v2/animations/Fade';
import { useTheme } from '../../design-system-v2/theme';

import { useFeatureSummary } from '../hooks/useFeatureSummary';
import { useHomePreferencesStore } from '../stores/homePreferencesStore';
import { FEATURE_REGISTRY, getFeatureColor, type FeatureId } from '../constants/featureRegistry';
import type { MainStackParamList } from '../navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

interface FeatureSummaryCardProps {
  featureId: FeatureId;
}

export function FeatureSummaryCard({ featureId }: FeatureSummaryCardProps) {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { stats } = useFeatureSummary(featureId);

  const feature = FEATURE_REGISTRY.find((f) => f.id === featureId);
  const favoriteFeatures = useHomePreferencesStore((s) => s.favoriteFeatures);
  const toggleFavoriteFeature = useHomePreferencesStore((s) => s.toggleFavoriteFeature);
  const isFavorite = favoriteFeatures.includes(featureId);

  const color = feature
    ? getFeatureColor(feature.colorKey, theme.colors)
    : theme.colors.interactive.primary;

  const handlePress = useCallback(() => {
    if (feature) {
      navigation.navigate(feature.route as any);
    }
  }, [feature, navigation]);

  const handleToggleFavorite = useCallback(() => {
    toggleFavoriteFeature(featureId);
  }, [featureId, toggleFavoriteFeature]);

  if (!feature) return null;

  const title = t(`${feature.translationKey}.title`, { defaultValue: feature.id });
  const subtitle = t(`${feature.translationKey}.description`, { defaultValue: '' });
  const total = stats[0]?.value ?? 0;
  const secondary = stats[1]?.value ?? 0;
  const progress = total > 0 && secondary > 0 ? Math.min(secondary / total, 1) : 0;

  return (
    <FadeIn>
      <Pressable
        testID={`${featureId}-feature-card`}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={subtitle || undefined}
      >
        <Card variant="surface" padding="md">
          <VStack spacing={3}>
            <HStack spacing={3} align="center" justify="space-between">
              <HStack spacing={3} align="center" style={{ flex: 1 }}>
                <Icon name={feature.icon} size={24} color={color} />
                <VStack spacing={0} style={{ flex: 1 }}>
                  <Text variant="body" weight="semibold" numberOfLines={1}>
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text variant="caption" color={theme.colors.text.secondary} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </VStack>
              </HStack>
              <IconButton
                icon={isFavorite ? 'star' : 'star'}
                size="sm"
                onPress={handleToggleFavorite}
                color={isFavorite ? theme.colors.accent.gold : theme.colors.text.tertiary}
              />
            </HStack>

            <HStack spacing={4}>
              {stats.map((stat, i) => (
                <VStack key={i} spacing={0}>
                  <Text variant="h4" weight="bold" color={color}>
                    {stat.value}
                  </Text>
                  <Text variant="caption" color={theme.colors.text.secondary}>
                    {t(`home.${stat.label}`, { defaultValue: stat.label.split('.').pop() })}
                  </Text>
                </VStack>
              ))}
            </HStack>

            {progress > 0 && <ProgressBar progress={progress} size="sm" color={color} />}
          </VStack>
        </Card>
      </Pressable>
    </FadeIn>
  );
}
