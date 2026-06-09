/**
 * FeatureNotificationSettings.tsx
 * Reusable component for per-feature notification settings.
 */

import { logger } from '../../shared/logger';

const log = logger.child('FeatureNotificationSettings');

import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from '../../localization';
import { Card } from '../../design-system-v2/components/Card';
import { Divider } from '../../design-system-v2/components/Divider';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { Switch } from '../../design-system-v2/components/Switch';
import { Text } from '../../design-system-v2/components/Text';
import { useTheme } from '../../design-system-v2/theme';
import { spacing } from '../../design-system-v2/tokens';
import { useSupabaseAuth } from '../../auth/SupabaseAuthContext';
import { supabase } from '../../config/supabase';
import type { NotificationQueueType } from '../../database/schemas/notifications.schema';

export interface NotificationCategory {
  type: NotificationQueueType;
  labelKey: string;
  descriptionKey?: string;
  icon: string;
  defaultEnabled?: boolean;
}

export interface FeatureNotificationSettingsProps {
  featureNamespace: string;
  categories: NotificationCategory[];
  headerTitleKey?: string;
  showSoundOptions?: boolean;
  onSettingsChange?: (settings: Record<string, boolean>) => void;
}

interface CategoryPreference {
  enabled: boolean;
  push: boolean;
  sound: boolean;
  vibrate: boolean;
}

export function FeatureNotificationSettings({
  featureNamespace,
  categories,
  headerTitleKey = 'notifications.settings.title',
  showSoundOptions = false,
  onSettingsChange,
}: FeatureNotificationSettingsProps) {
  const { t } = useTranslation({ ns: featureNamespace as any });
  const { t: tCommon } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const { user } = useSupabaseAuth();

  const [preferences, setPreferences] = useState<Record<string, CategoryPreference>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    const loadPreferences = async () => {
      try {
        const { data, error } = await supabase
          .from('user_notification_preferences')
          .select('category_preferences')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          log.error('[FeatureNotificationSettings] Load error:', error);
        }

        if (data?.category_preferences) {
          const parsed =
            typeof data.category_preferences === 'string'
              ? JSON.parse(data.category_preferences)
              : data.category_preferences;
          setPreferences(parsed);
        }
      } catch (error) {
        log.error('[FeatureNotificationSettings] Load exception:', error);
      } finally {
        setIsLoading(false);
      }
    };

    void loadPreferences();
  }, [user?.id]);

  const getPreference = useCallback(
    (type: string): CategoryPreference => {
      return (
        preferences[type] || {
          enabled: true,
          push: true,
          sound: true,
          vibrate: true,
        }
      );
    },
    [preferences]
  );

  const updateCategoryPreference = useCallback(
    async (type: string, field: keyof CategoryPreference, value: boolean) => {
      if (!user?.id) {
        return;
      }

      const currentPreference = getPreference(type);
      const nextPreference = { ...currentPreference, [field]: value };

      setPreferences((prev) => ({
        ...prev,
        [type]: nextPreference,
      }));
      setIsSaving(true);

      try {
        const { error } = await supabase.rpc('update_category_preference', {
          p_user_id: user.id,
          p_category: type,
          p_enabled: field === 'enabled' ? value : null,
          p_push: field === 'push' ? value : null,
          p_sound: field === 'sound' ? value : null,
          p_vibrate: field === 'vibrate' ? value : null,
        });

        if (error) {
          log.error('[FeatureNotificationSettings] Update error:', error);
          setPreferences((prev) => ({
            ...prev,
            [type]: currentPreference,
          }));
          return;
        }

        if (onSettingsChange) {
          const enabledSettings: Record<string, boolean> = {};
          categories.forEach((category) => {
            const preference =
              category.type === type ? nextPreference : getPreference(category.type);
            enabledSettings[category.type] = preference.enabled;
          });
          onSettingsChange(enabledSettings);
        }
      } catch (error) {
        log.error('[FeatureNotificationSettings] Update exception:', error);
        setPreferences((prev) => ({
          ...prev,
          [type]: currentPreference,
        }));
      } finally {
        setIsSaving(false);
      }
    },
    [categories, getPreference, onSettingsChange, user?.id]
  );

  const renderCategory = (category: NotificationCategory) => {
    const preference = getPreference(category.type);
    const isEnabled = preference.enabled;

    return (
      <VStack key={category.type} space={1}>
        <HStack align="center" justify="space-between" style={{ paddingVertical: spacing[3] }}>
          <HStack align="center" space={2} style={styles.labelContainer}>
            <Icon
              name={category.icon as any}
              size={20}
              color={isEnabled ? theme.colors.primary.main : theme.colors.text.tertiary}
            />
            <VStack space={0}>
              <Text
                variant="bodyMedium"
                weight="medium"
                color={isEnabled ? theme.colors.text.primary : theme.colors.text.tertiary}
              >
                {t(category.labelKey)}
              </Text>
              {category.descriptionKey && (
                <Text variant="caption" color={theme.colors.text.tertiary}>
                  {t(category.descriptionKey)}
                </Text>
              )}
            </VStack>
          </HStack>

          <Switch
            value={isEnabled}
            onValueChange={(value) =>
              void updateCategoryPreference(category.type, 'enabled', value)
            }
            disabled={isLoading || isSaving}
          />
        </HStack>

        {showSoundOptions && isEnabled && (
          <VStack space={1} style={{ paddingLeft: spacing[9], paddingBottom: spacing[2] }}>
            <HStack align="center" justify="space-between">
              <HStack align="center" space={1}>
                <Icon name="volume-2" size={16} color={theme.colors.text.secondary} />
                <Text variant="caption" color={theme.colors.text.secondary}>
                  {tCommon('notifications.sound', 'Sound')}
                </Text>
              </HStack>
              <Switch
                value={preference.sound}
                onValueChange={(value) =>
                  void updateCategoryPreference(category.type, 'sound', value)
                }
                disabled={isLoading || isSaving}
                size="sm"
              />
            </HStack>

            <HStack align="center" justify="space-between">
              <HStack align="center" space={1}>
                <Icon name="smartphone" size={16} color={theme.colors.text.secondary} />
                <Text variant="caption" color={theme.colors.text.secondary}>
                  {tCommon('notifications.vibration', 'Vibration')}
                </Text>
              </HStack>
              <Switch
                value={preference.vibrate}
                onValueChange={(value) =>
                  void updateCategoryPreference(category.type, 'vibrate', value)
                }
                disabled={isLoading || isSaving}
                size="sm"
              />
            </HStack>
          </VStack>
        )}
      </VStack>
    );
  };

  return (
    <Card variant="elevated">
      <VStack space={1} p={4}>
        <HStack align="center" space={1} style={{ paddingBottom: spacing[2] }}>
          <Icon name="bell" size={20} color={theme.colors.primary.main} />
          <Text variant="h2" weight="semibold" color={theme.colors.text.primary}>
            {t(headerTitleKey, tCommon('notifications.title', 'Notifications'))}
          </Text>
        </HStack>

        <Divider />

        <VStack space={0}>
          {categories.map((category, index) => (
            <React.Fragment key={category.type}>
              {renderCategory(category)}
              {index < categories.length - 1 && <Divider style={styles.categoryDivider} />}
            </React.Fragment>
          ))}
        </VStack>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  labelContainer: {
    flex: 1,
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    marginRight: 12,
  },
  categoryDivider: {
    // ds-audit-ignore-next-line design-system: Legacy/shared surface is under staged canonicalization; visual behavior preserved in this cleanup batch.
    marginVertical: 4,
  },
});

export const DEFAULT_NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  {
    type: 'system',
    labelKey: 'notifications.system.label',
    descriptionKey: 'notifications.system.description',
    icon: 'settings',
  },
  {
    type: 'task_deadline',
    labelKey: 'notifications.tasks.label',
    descriptionKey: 'notifications.tasks.description',
    icon: 'check-square',
  },
];

export default FeatureNotificationSettings;
